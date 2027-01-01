# Data Hub fact-check log

The evidence behind the figures of the Data Hub. The full workflow is in [OPERATIONS.md](../OPERATIONS.md).

| File | Content |
|---|---|
| [studies.csv](studies.csv) | Figures verified at their source, one reading per line |
| [rejected.md](rejected.md) | Sources and figures rejected, restored or still waiting for a decision, with the date and the reason |

## The rule: primary source or rejected

A figure is published only when its primary source shows it: the vendor, the institution or the author of the study or benchmark. Otherwise it is rejected, and the reason goes to `rejected.md`. Aggregators and press articles are leads, never proof. No figure is estimated or invented. A figure computed from primary data, such as a delay between two official dates, says so.

For a historical figure whose page is gone, a dated archive of the primary source is valid if it shows the exact value.

## Columns of studies.csv

| Column | Meaning |
|---|---|
| `chapter` | Section of the Data Hub the figure belongs to. Usually the `id` of a chapter in `content/data/<slug>/fr.json`, sometimes a dataset slug or a working label |
| `number` | The figure as the source gives it, with its unit or currency. It can also be a release date |
| `what_it_measures` | What the figure covers: product, conditions, scope. Lines of a monthly review also name the page, the language and the row id |
| `who_measured_it` | Organisation that publishes or measured the figure |
| `date` | Day of reading (`consulté le`), sometimes preceded by the effective day (`effet`), the publication day (`publie le`) or the archive day (`capture du`) |
| `sample_size` | Sample or basis of the figure, such as the number of respondents or tasks. `sans objet` when none applies, as for a public price |
| `country` | Country or market covered, sometimes with the currency |
| `origin_url` | Exact address where the figure was read, which can be an archive |

Values are in French or English. The same figure can appear on several lines: one per language, page or reading.

## Where to log

The working log is outside this repository. The [watch README](../../../scripts/data-hub-watch/README.md#what-the-agent-does) gives its paths: `/workspace/seo/data-hub/studies.csv` and `/workspace/seo/data-hub/rejected.md`, plus one pair per page. Log there, not in this folder.

## Keep the files as they are

Both files are verbatim copies, added on 1 January 2027. To refresh one, replace the whole file. Do not reformat, translate or normalise them, including their line endings: `studies.csv` mixes LF and CRLF. The writing rules of the Data Hub do not apply to their content.

The earlier files in [docs/data-hub-watch](../../data-hub-watch/METHODOLOGY.md) are a separate log from the setup of the watch, dated 30 December 2026.
