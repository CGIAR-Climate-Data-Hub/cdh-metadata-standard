#!/usr/bin/env node
// Build the page the cdh: namespace resolves to, from the term definitions in
// spec/encodings/rdf/cdh.jsonld. GitHub Pages cannot negotiate content, so a
// term IRI such as …/ns#axis opens this HTML page at the term's anchor, and the
// JSON-LD is published beside it for machines.
//
// Usage:
//   node scripts/build-ns-page.js <out.html>   # write the page
//   node scripts/build-ns-page.js --check      # check the definitions only
//
// Both fail if a term lacks a label, a definition, or a status, if the JSON-LD
// context uses a term that is not defined or a defined term goes unused, or if
// the application profile cites an undefined term.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const RDF_DIR = resolve(ROOT, "spec/encodings/rdf");
const SOURCE = resolve(RDF_DIR, "cdh.jsonld");

const { "@graph": graph } = JSON.parse(readFileSync(SOURCE, "utf-8"));
const ontology = graph.find((node) => node["@type"] === "owl:Ontology");
const terms = graph.filter((node) => node !== ontology);

const problems = [];
for (const term of terms) {
  const id = term["@id"];
  if (!term.label) problems.push(`${id}: no label`);
  if (!term.comment) problems.push(`${id}: no definition`);
  if (!term.status) problems.push(`${id}: no status`);
}

// The context must use exactly the defined terms. It spells the prefix cdhns:,
// because `cdh` there is the name of the extension block in a record.
const defined = new Set(terms.map((term) => term["@id"]));
const context = readFileSync(resolve(RDF_DIR, "context.jsonld"), "utf-8");
const inContext = new Set(
  [...context.matchAll(/"cdhns:([A-Za-z][A-Za-z0-9]*)"/g)].map(([, name]) => `cdh:${name}`),
);
for (const term of inContext)
  if (!defined.has(term)) problems.push(`context.jsonld: ${term} is not defined`);
for (const term of defined)
  if (!inContext.has(term)) problems.push(`${term} is defined but the context does not use it`);

const profile = readFileSync(resolve(ROOT, "spec/application-profile.md"), "utf-8");
for (const [term] of profile.matchAll(/\bcdh:[A-Za-z][A-Za-z0-9]*/g))
  if (!defined.has(term)) problems.push(`application-profile.md: ${term} is not defined`);

if (problems.length) {
  console.error(`${SOURCE.replace(ROOT + "/", "")}:`);
  for (const problem of [...new Set(problems)]) console.error(`  ${problem}`);
  process.exit(1);
}

if (process.argv.includes("--check")) {
  console.log(`cdh.jsonld: ${terms.length} terms defined; each one used by the context.`);
  process.exit(0);
}

const out = process.argv[2];
if (!out) {
  console.error("usage: build-ns-page.js <out.html> | --check");
  process.exit(2);
}

const escape = (text) =>
  String(text).replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
const name = (id) => id.replace(/^cdh:/, "");

const rows = terms
  .map((term) => {
    const kind = term["@type"].replace(/^(rdf|rdfs):/, "");
    const range = term.range ? `<p>Range: <code>${escape(term.range)}</code></p>` : "";
    const parent = term.subPropertyOf
      ? `<p>Sub-property of: <code>${escape(term.subPropertyOf)}</code></p>`
      : "";
    return `<section id="${name(term["@id"])}">
  <h2><code>${escape(term["@id"])}</code> <small>${escape(kind)}, ${escape(term.status)}</small></h2>
  <p><strong>${escape(term.label)}</strong>: ${escape(term.comment)}</p>
  ${range}${parent}
</section>`;
  })
  .join("\n");

writeFileSync(
  out,
  `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${escape(ontology["dcterms:title"])}</title>
<link rel="alternate" type="application/ld+json" href="cdh.jsonld">
<style>body{font-family:system-ui,sans-serif;max-width:48rem;margin:2rem auto;padding:0 1rem;line-height:1.5}section{border-top:1px solid #ddd;padding-top:.5rem}small{font-weight:normal;color:#666}</style>
</head>
<body>
<h1>${escape(ontology["dcterms:title"])}</h1>
<p>${escape(ontology["dcterms:description"])}</p>
<p>Namespace: <code>https://cgiar-climate-data-hub.github.io/cdh-metadata-standard/ns#</code>.
Version ${escape(ontology["owl:versionInfo"])}. Machine-readable: <a href="cdh.jsonld">cdh.jsonld</a>.
Defined by the <a href="${escape(ontology.seeAlso)}">CDH Metadata Application Profile</a>.</p>
${rows}
</body>
</html>
`,
);
console.log(`wrote ${out} (${terms.length} terms)`);
