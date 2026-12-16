#!/usr/bin/env node
// Build the page the cdh: namespace resolves to, from the term definitions in
// spec/encodings/rdf/cdh.jsonld. GitHub Pages cannot negotiate content, so a
// term IRI such as …/ns#axis opens this HTML page at the term's anchor, and the
// JSON-LD is published beside it for machines.
//
// Usage: node scripts/build-ns-page.js <out.html>
// `npm run check-jsonld` checks the definitions; the publish workflow runs it first.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const { "@graph": graph } = JSON.parse(
  readFileSync(resolve(ROOT, "spec/encodings/rdf/cdh.jsonld"), "utf-8"),
);
const ontology = graph.find((node) => node["@type"] === "owl:Ontology");
const terms = graph.filter((node) => node !== ontology);

const out = process.argv[2];
if (!out) {
  console.error("usage: build-ns-page.js <out.html>");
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
