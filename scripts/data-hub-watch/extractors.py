"""Turn a fetched payload into comparable signals. Pure functions: no network, no state.

A signal is one line of text that carries its own context, for example
"[Standard pricing data] gpt-6.3-astra | $8.00 | $40.00". Comparing bare amounts is not
enough: when a price moves to an amount already printed elsewhere on the page, the set of
amounts does not change and the move goes unnoticed.
"""

from __future__ import annotations

import csv
import html
import io
import itertools
import json
import re
from collections.abc import Callable
from dataclasses import dataclass
from html.parser import HTMLParser
from typing import Any

SEPARATOR = " | "
MAX_LABEL_CHARS = 40
MAX_HEADING_CHARS = 60


@dataclass(frozen=True)
class Page:
    """What a source returned, whatever the way it was fetched."""

    url: str
    status: int
    content: bytes
    content_type: str = ""
    retry_after: str = ""

    @property
    def text(self) -> str:
        declared = re.search(r"charset=[\"']?([\w-]+)", self.content_type, re.I)
        for encoding in filter(None, (declared and declared.group(1), "utf-8")):
            try:
                return self.content.decode(encoding)
            except (LookupError, UnicodeDecodeError):
                continue
        return self.content.decode("utf-8", errors="replace")


@dataclass(frozen=True)
class Extraction:
    signals: list[str]
    text: str


class ExtractionError(Exception):
    """The payload does not have the expected shape."""


# --- Prices and currencies ------------------------------------------------------------

_MARK = r"(?:US\$|\$US|[$€£¥₹₩]|\b(?:USD|EUR|GBP|JPY|INR|CNY|CHF)\b)"
_NUMBER = r"\d(?:[\d., ]{0,14}\d)?"  # bounded: a page may hold thousands of digits in a row
# "$10M revenue" or "$18.7B raised" are not offers, "$0.30 / MTok" is one.
_NOT_AN_OFFER = r"(?![.,]?\d)(?!\s?(?:[KMB]|bn|million|billion|trillion|milliards?|millions)\b)"
PRICE_RE = re.compile(rf"{_MARK}\s?{_NUMBER}{_NOT_AN_OFFER}|{_NUMBER}\s?{_MARK}")

_CURRENCIES = {
    "USD": re.compile(r"US\$|\$US|(?<![A-Z])\$|\bUSD\b"),
    "EUR": re.compile(r"€|\bEUR\b"),
    "GBP": re.compile(r"£|\bGBP\b"),
    "JPY": re.compile(r"¥|円|\bJPY\b"),
    "INR": re.compile(r"₹|\bINR\b"),
    "CNY": re.compile(r"元|\b(?:CNY|RMB)\b"),
    "KRW": re.compile(r"₩|\bKRW\b"),
    "CHF": re.compile(r"\bCHF\b"),
    "other dollar": re.compile(r"\b(?:CA|A|AU|NZ|HK|S|SG|MX|R|NT)\$"),
}


def currencies(lines: list[str]) -> list[str]:
    joined = "\n".join(lines)
    return sorted(code for code, pattern in _CURRENCIES.items() if pattern.search(joined))


# --- Blocks: the common structure of HTML and Markdown pages --------------------------


@dataclass(frozen=True)
class Block:
    kind: str  # "heading", "row" or "text"
    text: str
    level: int = 0
    cells: tuple[str, ...] = ()
    in_main: bool = False
    is_header: bool = False  # a row made of <th> only


def squeeze(text: str) -> str:
    """One space between words, no control or invisible character, and plain hyphens: vendors
    write "GPT\u20116.3" (U+2011)."""
    text = re.sub(r"[\u2010\u2011]", "-", text)
    return re.sub(r"[\s\x00-\x1f\x7f-\xa0\u200b-\u200f\u202a-\u202f\u2060-\u206f\ufeff]+", " ", text).strip()


class _BlockParser(HTMLParser):
    """HTML to blocks. <noscript> is read on purpose: some vendors only print prices there."""

    SKIPPED = {"script", "style", "svg", "template", "head"}
    BREAKS = {
        "p",
        "div",
        "li",
        "ul",
        "ol",
        "br",
        "pre",
        "section",
        "article",
        "header",
        "footer",
        "nav",
        "aside",
        "main",
        "button",
        "dt",
        "dd",
        "figure",
        "summary",
        "details",
        "caption",
    }
    STRIKES = {"del", "s", "strike"}

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.blocks: list[Block] = []
        self._skipping = 0
        self._main_depth = 0
        self._heading_level = 0
        self._text: list[str] = []
        self._row: list[tuple[str, int, int]] | None = None
        self._only_th = True
        self._cell: list[str] | None = None
        self._cell_span = (1, 1)
        self._carried: dict[int, tuple[int, str]] = {}  # column -> (rows left, text)
        self._outer_tables: list[tuple[Any, ...]] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag == "body":
            self._skipping = 0
        if tag in self.SKIPPED:
            self._skipping += 1
        if self._skipping:
            return
        attributes = dict(attrs)
        if tag in ("main", "article"):
            self._flush()
            self._main_depth += 1
        if tag == "table":
            self._open_table()
        elif tag == "tr":
            self._end_row()
            self._flush()
            self._row, self._only_th = [], True
        elif tag in ("td", "th") and self._row is not None:
            self._end_cell()
            self._cell = []
            self._only_th = self._only_th and tag == "th"
            self._cell_span = (_span(attributes.get("rowspan")), _span(attributes.get("colspan")))
        elif re.fullmatch(r"h[1-6]", tag) and self._cell is None:
            self._flush()
            self._heading_level = int(tag[1])
        elif tag in self.BREAKS:
            self._break()
        elif tag in self.STRIKES:
            self._append("~~")
        if attributes.get("data-prices"):  # Mistral prints both currencies only there
            self._append(f" {_flat_prices(attributes['data-prices'] or '')} ")

    def handle_endtag(self, tag: str) -> None:
        if tag in self.SKIPPED:
            self._skipping = max(0, self._skipping - 1)
            return
        if self._skipping:
            return
        if tag in ("td", "th"):
            self._end_cell()
        elif tag == "tr":
            self._end_row()
        elif tag == "table":
            self._close_table()
        elif re.fullmatch(r"h[1-6]", tag) and self._cell is None:
            self._flush()
        elif tag in self.BREAKS:
            self._break()
        elif tag in self.STRIKES:
            self._append("~~")
        if tag in ("main", "article"):
            self._flush()
            self._main_depth = max(0, self._main_depth - 1)

    def handle_data(self, data: str) -> None:
        if not self._skipping:
            self._append(data)

    def close(self) -> None:
        super().close()
        self._end_row()
        self._flush()

    def _append(self, text: str) -> None:
        (self._text if self._cell is None else self._cell).append(text)

    def _break(self) -> None:
        if self._cell is None:
            self._flush()
        else:
            self._cell.append(" ")

    def _flush(self) -> None:
        text, level = squeeze("".join(self._text)), self._heading_level
        self._text, self._heading_level = [], 0
        if text:
            kind = "heading" if level else "text"
            self.blocks.append(Block(kind, text, level, in_main=self._main_depth > 0))

    def _open_table(self) -> None:
        """A table inside a cell must not swallow the row around it."""
        self._outer_tables.append((self._row, self._cell, self._cell_span, self._carried))
        if self._cell is None:
            self._flush()
        self._row, self._cell, self._carried = None, None, {}

    def _close_table(self) -> None:
        self._end_row()
        self._flush()
        if self._outer_tables:
            self._row, self._cell, self._cell_span, self._carried = self._outer_tables.pop()

    def _end_cell(self) -> None:
        if self._row is not None and self._cell is not None:
            self._row.append((squeeze("".join(self._cell)), *self._cell_span))
        self._cell = None

    def _end_row(self) -> None:
        """Rebuild the visual row: a cell with rowspan belongs to the following rows too."""
        self._end_cell()
        if self._row is None:
            return
        own, self._row = list(self._row), None
        cells: list[str] = []
        column = 0
        while own or any(col >= column for col in self._carried):
            if column in self._carried:
                rows_left, text = self._carried.pop(column)
                if rows_left > 1:
                    self._carried[column] = (rows_left - 1, text)
                cells.append(text)
                column += 1
            elif own:
                text, rowspan, colspan = own.pop(0)
                for offset in range(colspan):
                    if rowspan > 1:
                        self._carried[column + offset] = (rowspan - 1, "" if offset else text)
                cells.append(text)
                column += colspan
            else:
                column += 1
        if any(cells):
            text, in_main = SEPARATOR.join(filter(None, cells)), self._main_depth > 0
            self.blocks.append(Block("row", text, 0, tuple(cells), in_main, self._only_th))


def _span(value: str | None) -> int:
    return max(1, min(int(value), 100)) if value and value.strip().isdigit() else 1


def _flat_prices(attribute: str) -> str:
    """'{"priceEur":14.99,"priceUsd":14.99}' -> '14.99 EUR 14.99 USD'."""
    try:
        data = json.loads(attribute)
    except ValueError:
        return attribute
    if not isinstance(data, dict):
        return attribute
    return " ".join(f"{value} {key.removeprefix('price').upper()}" for key, value in data.items())


def html_blocks(source: str) -> list[Block]:
    parser = _BlockParser()
    parser.feed(source)
    parser.close()
    return parser.blocks


_TABLE_RE = re.compile(r"<table\b.*?(?:</table>|\Z)", re.S | re.I)
_TITLED_TAG_RE = re.compile(r"<(?:Tab|Accordion)\b[^>]*\btitle=\"([^\"]+)\"", re.I)
_TITLED_LEVEL = 5


def _plain(markdown: str) -> str:
    text = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", markdown)
    text = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", text)
    text = re.sub(r"</?[A-Za-z][^>]*>", " ", text)
    text = re.sub(r"\*\*|`|(?<!\\)\{#[^}]*\}", "", text)
    text = re.sub(r"\\([^\w\s])|\\(?=\s|$)", r"\1", text)
    return squeeze(html.unescape(text))


def markdown_blocks(source: str) -> list[Block]:
    """Vendor Markdown exports: pipe tables, HTML tables and tabs mixed with prose."""
    source = re.sub(r"\A---\n.*?\n---\n", "", source, flags=re.S)
    blocks: list[Block] = []
    position = 0
    for table in _TABLE_RE.finditer(source):
        blocks += _markdown_lines(source[position : table.start()])
        # "0<Token" and "0\<Token" are text, not tags.
        safe = re.sub(r"\\?<(?!/?[a-z][a-z0-9]*[\s/>])", "&lt;", table.group(0))
        for block in html_blocks(safe):
            cells = tuple(_plain(cell) for cell in block.cells)
            text = SEPARATOR.join(filter(None, cells)) if cells else _plain(block.text)
            blocks.append(Block(block.kind, text, block.level, cells))
        position = table.end()
    return blocks + _markdown_lines(source[position:])


def _markdown_lines(source: str) -> list[Block]:
    blocks: list[Block] = []
    for raw in source.splitlines():
        line = re.sub(r"^[\s>]+", "", raw).rstrip()
        titled = _TITLED_TAG_RE.search(line)
        heading = re.match(r"(#{1,6})\s+(.*)", line)
        if titled:
            blocks.append(Block("heading", titled.group(1), _TITLED_LEVEL))
        elif heading and _plain(heading.group(2)):
            blocks.append(Block("heading", _plain(heading.group(2)), len(heading.group(1))))
        elif line.startswith("|"):
            cells = tuple(_plain(c) for c in re.split(r"(?<!\\)\|", line.strip("|")))
            if any(cells) and not all(re.fullmatch(r":?-*:?", c) for c in cells):
                blocks.append(Block("row", SEPARATOR.join(filter(None, cells)), cells=cells))
        elif _plain(line):
            blocks.append(Block("text", _plain(line)))
    return blocks


def looks_like_html(source: str) -> bool:
    return bool(re.match(r"\s*(?:<!doctype html|<html)", source, re.I))


def page_blocks(page: Page) -> list[Block]:
    source = page.text
    if looks_like_html(source):
        return html_blocks(source)
    if "markdown" in page.content_type or page.url.partition("?")[0].endswith(".md"):
        return markdown_blocks(source)
    return [Block("text", squeeze(line)) for line in source.splitlines() if squeeze(line)]


def main_blocks(page: Page) -> list[Block]:
    """Without navigation and footers: they change for reasons unrelated to the content."""
    blocks = page_blocks(page)
    main = [block for block in blocks if block.in_main]
    return main if sum(len(block.text) for block in main) > 500 else blocks


def blocks_text(blocks: list[Block]) -> str:
    return "\n".join("#" * block.level + " " * bool(block.level) + block.text for block in blocks)


# --- Generic extractors ---------------------------------------------------------------


def extract_prices(page: Page, source: dict[str, Any], fetch: Callable[[str], Page]) -> Extraction:
    """Every line or table row with a price, prefixed by its headings and nearest label.

    The whole page is read: some vendors print a table of credits outside its main part."""
    blocks = page_blocks(page)
    headings: list[tuple[int, str]] = []
    label, distance = "", 0
    signals: list[str] = []
    for is_table, group in itertools.groupby(blocks, key=lambda block: block.kind == "row"):
        members = list(group)
        if is_table:
            signals += [_in_context(headings, label, row) for row in _price_rows(members)]
            label = ""
            continue
        for block in members:
            if PRICE_RE.search(block.text):
                signals.append(_in_context(headings, label, block.text))
            elif block.kind == "heading":
                headings = [h for h in headings if h[0] < block.level] + [(block.level, block.text)]
                label = ""
            elif len(block.text) <= MAX_LABEL_CHARS:
                label, distance = block.text, 0
            else:  # "Pro", then a sentence or two, then "$20": the label still holds
                distance += 1
                label = label if distance <= 2 else ""
    return Extraction(signals, blocks_text(blocks))


def _price_rows(rows: list[Block]) -> list[str]:
    """Rows with a price, plus the column names, plus every row of a real price list ("Free")."""
    priced = [bool(PRICE_RE.search(row.text)) for row in rows]
    whole = sum(priced) * 3 >= len(rows)
    header = any(priced)
    return [r.text for i, r in enumerate(rows) if priced[i] or whole or (header and i == 0)]


def _in_context(headings: list[tuple[int, str]], label: str, text: str) -> str:
    nearest = [title[:MAX_HEADING_CHARS] for level, title in headings if level > 1][-2:]
    context = f"[{' > '.join(nearest)}]" if nearest else ""  # h1 is the page title: no context
    return " ".join(filter(None, (context, f"{label} >" if label else "", text)))


# Stamps that move on their own ("Updated: 6 days ago") would raise an alert every day. Only the
# stamp is dropped, never a sentence: "Updated usage limits in ChatGPT Voice" is news.
_DAY = r"(?:[a-zéû]+\.? \d{1,2},? 20\d\d|\d{1,2} [a-zéû]+\.? 20\d\d|20\d\d-\d\d-\d\d)"
_AGE = r"(?:(?:over )?(?:an?|\d+)\s?(?:min|minute|hour|day|week|month|year)s?(?: read| ago)?|today|yesterday)"
_UPDATED = r"(?:(?:page )?(?:last )?(?:updated|modified)(?: on)?|derni[èe]re mise [àa] jour(?: le)?)"
_MOVING_LINE_RE = re.compile(rf"^(?:{_UPDATED}\s?:?\s?)?(?:{_DAY}|{_AGE})$|^©", re.I)


def extract_lines(page: Page, source: dict[str, Any], fetch: Callable[[str], Page]) -> Extraction:
    """Changelogs, news and study pages: every line of the main content."""
    blocks = main_blocks(page)
    lines = [b.text for b in blocks if len(b.text) >= 3 and not _MOVING_LINE_RE.search(b.text)]
    return Extraction(lines, blocks_text(blocks))


def extract_table(page: Page, source: dict[str, Any], fetch: Callable[[str], Page]) -> Extraction:
    """Leaderboards printed as tables: only the chosen columns, latency or cost columns move daily.

    caption: true prefixes each row with the text above its table (one table per model)."""
    blocks = main_blocks(page)
    columns = source.get("columns")
    above = ""
    signals: list[str] = []
    for block in blocks:
        if block.kind != "row":
            above = block.text
            continue
        cells = [block.cells[i] for i in columns if i < len(block.cells)] if columns else block.cells
        if block.is_header or not cells or not cells[0]:
            continue
        line = SEPARATOR.join(cell or "-" for cell in cells)
        signals.append(f"{above[:MAX_HEADING_CHARS]} > {line}" if source.get("caption") else line)
    return Extraction(signals[: source.get("max_rows", 40)], blocks_text(blocks))


# --- Extractors for one publisher -----------------------------------------------------


def extract_kimi(page: Page, source: dict[str, Any], fetch: Callable[[str], Page]) -> Extraction:
    """Kimi renders its price table client-side; the rows are in the script payload."""
    signals = []
    for table in re.finditer(r"rows:\s*\[(\[.*?\])\]\s*\}", page.text, flags=re.S):
        for row in re.split(r"\]\s*,\s*\[", table.group(1)):
            cells = [c for c in re.findall(r"`([^`]*)`", row) if c and not c.startswith("/")]
            if any(PRICE_RE.search(cell) for cell in cells):
                signals.append(SEPARATOR.join(cells))
    return Extraction(signals, "\n".join(signals))


def extract_terminal_bench(page: Page, source: dict[str, Any], fetch: Callable[[str], Page]) -> Extraction:
    """The ranking is streamed as JSON strings; the visible HTML only has loading placeholders."""
    pushes = re.findall(r'self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)', page.text)
    stream = "".join(json.loads(push) for push in pushes)
    start = stream.find('{"leaderboard":{"id"')
    if start < 0:
        raise ExtractionError("leaderboard payload not found")
    data, _ = json.JSONDecoder().raw_decode(stream[start:])
    signals = [data["leaderboard"]["title"]]
    for row in sorted(data["rows"], key=lambda r: r["rank"])[: source.get("max_rows", 10)]:
        meta = row["metadata"]
        accuracy = squeeze(row["metrics"]["display_accuracy"].replace("**", ""))
        names = (meta["agent_display"]["label"], meta["model_display"]["label"])
        signals.append(SEPARATOR.join((str(row["rank"]), *names, accuracy)))
    if len(signals) == 1:
        raise ExtractionError("no ranked entry in the leaderboard payload")
    return Extraction(signals, "\n".join(signals))


def extract_swebench(page: Page, source: dict[str, Any], fetch: Callable[[str], Page]) -> Extraction:
    payload = re.search(r'<script[^>]*id="leaderboard-data"[^>]*>(.*?)</script>', page.text, re.S)
    if not payload:
        raise ExtractionError("leaderboard-data payload not found")
    signals = []
    for board in json.loads(payload.group(1)):
        best = sorted(board["results"], key=lambda r: -float(r.get("resolved") or 0))
        for entry in best[: source.get("max_rows", 5)]:
            signals.append(SEPARATOR.join((board["name"], entry["name"], str(entry["resolved"]))))
    return Extraction(signals, "\n".join(signals))


def extract_lmarena(page: Page, source: dict[str, Any], fetch: Callable[[str], Page]) -> Extraction:
    rows = [item["row"] for item in json.loads(page.text)["rows"]]
    signals = [f"{int(r['rank'])} | {r['model_name']} | {round(float(r['rating']))}" for r in rows]
    return Extraction(signals, "\n".join(signals))


def extract_livebench(page: Page, source: dict[str, Any], fetch: Callable[[str], Page]) -> Extraction:
    """The list of releases only exists in the JavaScript bundle; scores are in a public CSV."""
    bundle = re.search(r'src="\.?(/static/js/main\.[^"]+\.js)"', page.text)
    if not bundle:
        raise ExtractionError("JavaScript bundle not found")
    base = "https://livebench.ai"
    releases = re.findall(r'"(20\d{6})"', fetch(base + bundle.group(1)).text)
    if not releases:
        raise ExtractionError("no release date in the JavaScript bundle")
    table = fetch(f"{base}/data/{max(releases)}/table.csv").text
    models = sorted(row[0] for row in list(csv.reader(io.StringIO(table)))[1:] if row and row[0])
    if not models:
        raise ExtractionError(f"empty score table for release {max(releases)}")
    return Extraction([f"release {max(releases)}", *models], table)


def extract_epoch(page: Page, source: dict[str, Any], fetch: Callable[[str], Page]) -> Extraction:
    """Latest entries of the notable models dataset: catches releases by vendors nobody tracks."""
    rows = list(csv.DictReader(io.StringIO(page.text)))
    if not rows or "Publication date" not in rows[0]:
        raise ExtractionError("not the expected CSV")
    rows.sort(key=lambda row: row["Publication date"], reverse=True)
    signals = [
        SEPARATOR.join((row["Model"], row["Organization"], row["Publication date"]))
        for row in rows[: source.get("max_rows", 40)]
    ]
    return Extraction(signals, "\n".join(signals))


def extract_eurostat(page: Page, source: dict[str, Any], fetch: Callable[[str], Page]) -> Extraction:
    """The API gives the date of the last data update: enough to know figures must be read again."""
    data = json.loads(page.text)
    values = data.get("value") or {}
    periods = sorted(data["dimension"]["time"]["category"]["index"])
    if not values or not periods:
        raise ExtractionError("dataset without values")
    return Extraction([f"updated {data['updated']}", f"last period {periods[-1]}"], data["label"])


def github_stars(body: bytes, repository: str) -> tuple[int, bytes]:
    """GitHub repeats the sidebar. All copies for this exact path must agree."""
    pattern = (rb'"stargazerCount":([0-9]+),"watcherCount":[0-9]+,"forksCount":[0-9]+,'
               rb'"stargazersPath":"/' + re.escape(repository.encode()) + rb'/stargazers"')
    matches = list(re.finditer(pattern, body))
    if len({m[1] for m in matches}) != 1:
        raise ExtractionError(f"missing or inconsistent star count for {repository}")
    return int(matches[0][1]), matches[0][0]


def extract_github_stars(page: Page, source: dict[str, Any], fetch: Callable[[str], Page]) -> Extraction:
    """Exact counts from the public pages: the anonymous GitHub API is limited to 60 calls an hour."""
    signals = []
    for repository in source["repositories"]:
        url = f"https://github.com/{repository}"
        response = page if source.get("url") == url else fetch(url)
        if response.url != url:
            raise ExtractionError(f"unexpected redirect for {repository}")
        count, _ = github_stars(response.content, repository)
        signals.append(f"{repository} | {count}")
    return Extraction(signals, "\n".join(signals))


def extract_pdf_date(page: Page, source: dict[str, Any], fetch: Callable[[str], Page]) -> Extraction:
    created = re.search(rb"/CreationDate\s*\(([^)]+)\)", page.content)
    if not page.content.startswith(b"%PDF") or not created:
        raise ExtractionError("not a PDF with a creation date")
    line = f"PDF created {created.group(1).decode('latin-1')}"
    return Extraction([line], line)


_EXTRACTORS: dict[str, Callable[..., Extraction]] = {
    "prices": extract_prices,
    "lines": extract_lines,
    "table": extract_table,
    "kimi": extract_kimi,
    "terminal_bench": extract_terminal_bench,
    "swebench": extract_swebench,
    "lmarena": extract_lmarena,
    "livebench": extract_livebench,
    "epoch": extract_epoch,
    "eurostat": extract_eurostat,
    "github_stars": extract_github_stars,
    "pdf_date": extract_pdf_date,
}
EXTRACTOR_NAMES = frozenset(_EXTRACTORS)


def extract(page: Page, source: dict[str, Any], fetch: Callable[[str], Page]) -> Extraction:
    """Run the extractor declared by the source, then its optional "keep" filter."""
    try:
        found = _EXTRACTORS[source["extractor"]](page, source, fetch)
    except (KeyError, IndexError, TypeError, ValueError, AttributeError) as exc:
        raise ExtractionError(f"unexpected payload ({type(exc).__name__}: {exc})") from exc
    if source.get("keep"):
        keep = re.compile(source["keep"])
        return Extraction([line for line in found.signals if keep.search(line)], found.text)
    return found
