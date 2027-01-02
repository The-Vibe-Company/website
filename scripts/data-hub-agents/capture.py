"""Explicit network step for Dave. Only primary Eurostat responses enter the source store."""
import argparse
import hashlib
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

import requests

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "data-hub-watch"))
from source_store import store  # noqa: E402

ROOT = "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/isoc_e_aits?"
QUERIES = ("format=JSON&lang=EN", "format=JSON&lang=FR&unit=PC_ENT")


def capture(query):
    url = ROOT + query
    response = requests.get(url, timeout=45, allow_redirects=False)
    if response.status_code != 200 or len(response.content) > 5_000_000:
        raise ValueError(f"{url}: unexpected response")
    data = response.json()
    if data["source"] != "ESTAT" or data["extension"]["id"] != "ISOC_E_AITS" or not data["value"]:
        raise ValueError(f"{url}: expected a populated Eurostat table")
    stamp = datetime.now(timezone.utc)
    return url, data["updated"], stamp, response.content


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--verify", nargs="+", type=Path, metavar="BATCH",
                        help="read both sources again without writing any files")
    args = parser.parse_args()
    readings = [capture(query) for query in QUERIES]
    if readings[0][1] != readings[1][1]:
        raise ValueError("Eurostat edition changed during collection. Retry both reads.")
    if args.verify:
        hashes = [hashlib.sha256(r[3]).hexdigest() for r in readings]
        for path in args.verify:
            batch = json.loads(path.read_bytes())
            if [batch["source"], batch["control"]] != hashes or batch["updated"] != readings[0][1]:
                raise ValueError(f"{path}: latest Eurostat responses differ, collect a fresh proposal")
        print(json.dumps({"verified": len(args.verify), "sha256": hashes}))
        sys.exit(0)
    for url, updated, stamp, body in readings:
        proof = store(url, body, stamp, url, 200, [])
        print(json.dumps({"url": url, "updated": updated, "sha256": proof["content_sha256"]}))
