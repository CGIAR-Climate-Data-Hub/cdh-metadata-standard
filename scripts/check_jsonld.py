# /// script
# requires-python = ">=3.11"
# dependencies = ["pyld==3.3.0", "pyshacl==0.40.2", "pyyaml==6.0.5", "rdflib==7.6.0"]
# ///
"""Read every example record as linked data and check it against the SHACL shapes.

Each YAML record is given the JSON-LD context (spec/encodings/rdf/context.jsonld),
turned into RDF, and validated against shapes.ttl and cdh-profile.ttl. The run fails
if a record does not conform, or if any field is not mapped by the context: JSON-LD
silently drops unmapped keys, so the check adds a catch-all vocabulary and reports
anything that lands in it.

Run with:
    uv run scripts/check_jsonld.py [record.yaml ...]
"""

import json
import sys
from pathlib import Path

import yaml
from pyld import jsonld
from pyshacl import validate
from rdflib import Graph

ROOT = Path(__file__).resolve().parent.parent
RDF_DIR = ROOT / "spec" / "encodings" / "rdf"
UNMAPPED = "urn:cdh-unmapped:"


def load_context():
    return json.loads((RDF_DIR / "context.jsonld").read_text())["@context"]


def to_graph(record_path, context):
    record = yaml.safe_load(record_path.read_text())
    # A catch-all vocabulary, for this check only: an unmapped key expands to it.
    record["@context"] = [context, {"@vocab": UNMAPPED}]
    nquads = jsonld.to_rdf(
        record,
        {"format": "application/n-quads", "base": record_path.as_uri()},
    )
    return Graph().parse(data=nquads, format="nquads")


def unmapped_terms(graph):
    return sorted(
        {
            str(term).removeprefix(UNMAPPED)
            for triple in graph
            for term in triple
            if str(term).startswith(UNMAPPED)
        }
    )


def main(paths):
    context = load_context()
    shapes = Graph()
    shapes.parse(RDF_DIR / "shapes.ttl")
    shapes.parse(RDF_DIR / "cdh-profile.ttl")

    records = [Path(p) for p in paths] or sorted((ROOT / "examples").rglob("*.yaml"))
    failed = False
    for record_path in records:
        name = (
            record_path.relative_to(ROOT)
            if record_path.is_relative_to(ROOT)
            else record_path
        )
        graph = to_graph(record_path.resolve(), context)
        missing = unmapped_terms(graph)
        conforms, _, report = validate(graph, shacl_graph=shapes, allow_warnings=True)
        if missing or not conforms:
            failed = True
            print(f"FAIL {name}")
            if missing:
                print(f"  not mapped by the context: {', '.join(missing)}")
            if not conforms:
                print("  " + report.replace("\n", "\n  "))
        else:
            print(f"ok   {name} ({len(graph)} triples)")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
