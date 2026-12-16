#!/usr/bin/env node
// Check the JSON-LD context (spec/encodings/rdf/context.jsonld) and the cdh:
// terms it uses (spec/encodings/rdf/cdh.jsonld):
//   - every field named in the core and extension schemas has a term;
//   - every field and coded value in the example records is mapped;
//   - every cdh: term has a label, a definition, and a status, and the context
//     uses exactly the defined terms.

import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import yaml from "js-yaml";
import jsonld from "jsonld";

import { rel, ROOT } from "./_ajv.js";

const readJson = (path) => JSON.parse(readFileSync(resolve(ROOT, path), "utf-8"));
const contextText = readFileSync(resolve(ROOT, "spec/encodings/rdf/context.jsonld"), "utf-8");
const { "@context": context } = JSON.parse(contextText);
const problems = [];

// Every key of every object nested in `node`, collected by `collect(key, value)`.
const walk = (node, collect) => {
  if (node && typeof node === "object")
    for (const [key, value] of Object.entries(node)) {
      collect(key, value);
      walk(value, collect);
    }
};

const mapped = new Set();
walk(context, (key) => mapped.add(key));
const schemas = [
  "spec/schemas/core.schema.json",
  ...readdirSync(resolve(ROOT, "spec/extensions"))
    .filter((name) => !name.startsWith("_"))
    .map((name) => `spec/extensions/${name}/schema.json`),
];
for (const schema of schemas)
  walk(readJson(schema), (key, value) => {
    if (key !== "properties" || Array.isArray(value)) return;
    for (const field of Object.keys(value))
      if (!mapped.has(field)) problems.push(`context.jsonld: no term for ${field} (${schema})`);
  });

// JSON-LD silently drops a key it has no term for. A catch-all vocabulary after
// the context catches unmapped keys, and coded values, so they can be reported.
const UNMAPPED = "urn:cdh-unmapped:";
const records = readdirSync(resolve(ROOT, "examples"), { recursive: true })
  .filter((path) => path.endsWith(".yaml"))
  .map((path) => resolve(ROOT, "examples", path));
for (const path of records) {
  const record = yaml.load(readFileSync(path, "utf-8"), { schema: yaml.CORE_SCHEMA });
  record["@context"] = [context, { "@vocab": UNMAPPED }];
  const missing = new Set(
    (await jsonld.toRDF(record))
      .flatMap((quad) => [quad.subject, quad.predicate, quad.object])
      .filter((term) => term.value.startsWith(UNMAPPED))
      .map((term) => term.value.slice(UNMAPPED.length)),
  );
  if (missing.size)
    problems.push(`${rel(path)}: not mapped by the context: ${[...missing].join(", ")}`);
}

const terms = readJson("spec/encodings/rdf/cdh.jsonld")["@graph"].filter(
  (node) => node["@type"] !== "owl:Ontology",
);
for (const term of terms)
  for (const field of ["label", "comment", "status"])
    if (!term[field]) problems.push(`cdh.jsonld: ${term["@id"]} has no ${field}`);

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

if (problems.length) {
  for (const problem of new Set(problems)) console.error(problem);
  process.exit(1);
}
console.log(
  `JSON-LD: all schema fields and ${records.length} examples mapped; ${terms.length} cdh: terms.`,
);
