#!/usr/bin/env node
// Check the JSON-LD context (spec/encodings/rdf/context.jsonld) and the cdh:
// terms it uses (spec/encodings/rdf/cdh.jsonld):
//   - every field and coded value in the example records is mapped by the context;
//   - every cdh: term has a label, a definition, and a status;
//   - the context uses exactly the defined terms, and the application profile
//     cites only defined terms.
//
// Usage:
//   node scripts/check-jsonld.js                 # default: examples/
//   node scripts/check-jsonld.js record.yaml ... # check other records

import { readdirSync, readFileSync } from "node:fs";
import { relative, resolve } from "node:path";

import yaml from "js-yaml";
import jsonld from "jsonld";

import { ROOT } from "./_ajv.js";

const RDF_DIR = resolve(ROOT, "spec/encodings/rdf");
const contextText = readFileSync(resolve(RDF_DIR, "context.jsonld"), "utf-8");
const { "@context": context } = JSON.parse(contextText);
const problems = [];

// JSON-LD silently drops a key it has no term for. A catch-all vocabulary after
// the context catches unmapped keys, and coded values, so they can be reported.
const UNMAPPED = "urn:cdh-unmapped:";
const args = process.argv.slice(2);
const records = args.length
  ? args.map((path) => resolve(path))
  : readdirSync(resolve(ROOT, "examples"), { recursive: true })
      .filter((path) => path.endsWith(".yaml"))
      .map((path) => resolve(ROOT, "examples", path))
      .sort();
for (const path of records) {
  const record = yaml.load(readFileSync(path, "utf-8"), { schema: yaml.CORE_SCHEMA });
  record["@context"] = [context, { "@vocab": UNMAPPED }];
  const quads = await jsonld.toRDF(record);
  const missing = new Set(
    quads
      .flatMap((quad) => [quad.subject, quad.predicate, quad.object])
      .filter((term) => term.value.startsWith(UNMAPPED))
      .map((term) => term.value.slice(UNMAPPED.length)),
  );
  if (missing.size)
    problems.push(
      `${path.startsWith(ROOT) ? relative(ROOT, path) : path}: not mapped by the context: ${[...missing].join(", ")}`,
    );
}

const { "@graph": graph } = JSON.parse(readFileSync(resolve(RDF_DIR, "cdh.jsonld"), "utf-8"));
const terms = graph.filter((node) => node["@type"] !== "owl:Ontology");
for (const term of terms) {
  for (const field of ["label", "comment", "status"])
    if (!term[field]) problems.push(`cdh.jsonld: ${term["@id"]} has no ${field}`);
}

// The context spells the prefix cdhns:, because `cdh` there is the name of the
// extension block in a record.
const defined = new Set(terms.map((term) => term["@id"]));
const used = new Set(
  [...contextText.matchAll(/"cdhns:([A-Za-z][A-Za-z0-9]*)"/g)].map(([, name]) => `cdh:${name}`),
);
for (const term of used)
  if (!defined.has(term)) problems.push(`context.jsonld: ${term} is not defined in cdh.jsonld`);
for (const term of defined)
  if (!used.has(term)) problems.push(`cdh.jsonld: ${term} is not used by the context`);

const profile = readFileSync(resolve(ROOT, "spec/application-profile.md"), "utf-8");
for (const [term] of profile.matchAll(/\bcdh:[A-Za-z][A-Za-z0-9]*/g))
  if (!defined.has(term)) problems.push(`application-profile.md: ${term} is not defined`);

if (problems.length) {
  for (const problem of new Set(problems)) console.error(problem);
  process.exit(1);
}
console.log(`JSON-LD: ${records.length} records fully mapped; ${terms.length} cdh: terms defined.`);
