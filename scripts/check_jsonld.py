# /// script
# requires-python = ">=3.11"
# dependencies = ["pyld==3.3.0", "pyyaml==6.0.5"]
# ///
"""Check that the JSON-LD context maps every field and coded value in the example records.

JSON-LD silently drops a key it has no term for, so each record is read with a
catch-all vocabulary added after the context: any key, or coded value, that the
context leaves unmapped lands in it and is reported.

Run with:
    uv run scripts/check_jsonld.py [record.yaml ...]
"""

import json
import sys
from pathlib import Path

import yaml
from pyld import jsonld

ROOT = Path(__file__).resolve().parent.parent
CONTEXT = ROOT / "spec" / "encodings" / "rdf" / "context.jsonld"
UNMAPPED = "urn:cdh-unmapped:"


def unmapped(record, context):
    record["@context"] = [context, {"@vocab": UNMAPPED}]
    dataset = jsonld.to_rdf(record)
    return sorted(
        {
            part["value"].removeprefix(UNMAPPED)
            for triples in dataset.values()
            for triple in triples
            for part in triple.values()
            if part["value"].startswith(UNMAPPED)
        }
    )


def main(paths):
    context = json.loads(CONTEXT.read_text())["@context"]
    records = [Path(p) for p in paths] or sorted((ROOT / "examples").rglob("*.yaml"))
    failed = False
    for path in records:
        name = (
            path.resolve().relative_to(ROOT)
            if path.resolve().is_relative_to(ROOT)
            else path
        )
        missing = unmapped(yaml.safe_load(path.read_text()), context)
        if missing:
            failed = True
            print(f"FAIL {name}: not mapped by the context: {', '.join(missing)}")
        else:
            print(f"ok   {name}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
