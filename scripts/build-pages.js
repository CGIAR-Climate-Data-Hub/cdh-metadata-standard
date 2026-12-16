#!/usr/bin/env node
// Build the pages that the profile's IRIs open on GitHub Pages:
//   ns/index.html, ns/cdh.jsonld         the cdh: terms, from spec/encodings/rdf/cdh.jsonld
//   vocab/<name>.html, vocab/<name>.jsonld  each vocabulary in vocab/, as SKOS
//
// IRIs use a hash (…/ns#axis, …/vocab/domain#adaptation), so one page holds a
// whole namespace or vocabulary and each term is an anchor on it. GitHub Pages
// serves vocab/domain.html for …/vocab/domain. The JSON-LD beside each page is
// for machines.
//
// Usage:
//   node scripts/build-pages.js <out-dir>   # write the pages
//   node scripts/build-pages.js             # build in memory only, as a check

import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://cgiar-climate-data-hub.github.io/cdh-metadata-standard";
const out = process.argv[2];
const readJson = (path) => JSON.parse(readFileSync(resolve(ROOT, path), "utf-8"));

const escape = (text) =>
  String(text).replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
const link = (url) => `<a href="${escape(url)}">${escape(url)}</a>`;

const page = ({ title, intro, jsonld, sections }) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${escape(title)}</title>
<link rel="alternate" type="application/ld+json" href="${jsonld}">
<style>body{font-family:system-ui,sans-serif;max-width:48rem;margin:2rem auto;padding:0 1rem;line-height:1.5}section{border-top:1px solid #ddd;padding-top:.5rem}small{font-weight:normal;color:#666}dt{float:left;clear:left;width:7rem;color:#666}dd{margin-left:8rem}</style>
</head>
<body>
<h1>${escape(title)}</h1>
${intro}
${sections.join("\n")}
</body>
</html>
`;

const files = {};

// --- cdh: namespace -----------------------------------------------------------

const { "@graph": graph } = readJson("spec/encodings/rdf/cdh.jsonld");
const ontology = graph.find((node) => node["@type"] === "owl:Ontology");
const terms = graph.filter((node) => node !== ontology);

files["ns/index.html"] = page({
  title: ontology["dcterms:title"],
  jsonld: "cdh.jsonld",
  intro: `<p>${escape(ontology["dcterms:description"])}</p>
<p>Namespace: <code>${SITE}/ns#</code>. Version ${escape(ontology["owl:versionInfo"])}.
Machine-readable: <a href="cdh.jsonld">cdh.jsonld</a>.
Defined by the <a href="${escape(ontology.seeAlso)}">CDH Metadata Application Profile</a>.</p>`,
  sections: terms.map((term) => {
    const kind = term["@type"].replace(/^(rdf|rdfs):/, "");
    const details = [
      term.range && `<p>Range: <code>${escape(term.range)}</code></p>`,
      term.subPropertyOf && `<p>Sub-property of: <code>${escape(term.subPropertyOf)}</code></p>`,
    ];
    return `<section id="${term["@id"].replace(/^cdh:/, "")}">
<h2><code>${escape(term["@id"])}</code> <small>${escape(kind)}, ${escape(term.status)}</small></h2>
<p><strong>${escape(term.label)}</strong>: ${escape(term.comment)}</p>
${details.filter(Boolean).join("\n")}
</section>`;
  }),
});

// --- vocabularies -------------------------------------------------------------

const SKOS_CONTEXT = {
  skos: "http://www.w3.org/2004/02/skos/core#",
  dcterms: "http://purl.org/dc/terms/",
  title: { "@id": "dcterms:title", "@language": "en" },
  description: { "@id": "dcterms:description", "@language": "en" },
  prefLabel: { "@id": "skos:prefLabel", "@language": "en" },
  definition: { "@id": "skos:definition", "@language": "en" },
  notation: "skos:notation",
  inScheme: { "@id": "skos:inScheme", "@type": "@id" },
  broader: { "@id": "skos:broader", "@type": "@id" },
  exactMatch: { "@id": "skos:exactMatch", "@type": "@id" },
};

for (const file of readdirSync(resolve(ROOT, "vocab")).filter((name) => name.endsWith(".json"))) {
  const name = basename(file, ".json");
  const { scheme, concepts } = readJson(`vocab/${file}`);
  const schemeIri = `${SITE}/vocab/${name}`;
  const ids = new Set(concepts.map((concept) => concept.id));

  // `parents` lists ancestors nearest first, so the first is the broader concept.
  for (const concept of concepts)
    for (const parent of concept.parents ?? [])
      if (!ids.has(parent))
        throw new Error(`vocab/${file}: ${concept.id} has unknown parent ${parent}`);

  files[`vocab/${name}.jsonld`] = JSON.stringify(
    {
      "@context": SKOS_CONTEXT,
      "@graph": [
        {
          "@id": schemeIri,
          "@type": "skos:ConceptScheme",
          title: scheme.title,
          description: scheme.description,
        },
        ...concepts.map((concept) => ({
          "@id": `${schemeIri}#${concept.id}`,
          "@type": "skos:Concept",
          inScheme: schemeIri,
          prefLabel: concept.label,
          definition: concept.description,
          notation: [concept.code, concept.iso3].filter(Boolean),
          broader: concept.parents?.[0] && `${schemeIri}#${concept.parents[0]}`,
          exactMatch: [concept.uri, concept.agrovoc].filter(Boolean),
        })),
      ],
    },
    null,
    2,
  );

  // The page shows every field a concept carries, so a new field needs no change here.
  const show = (key, value) => {
    if (key === "parents")
      return value.map((id) => `<a href="#${id}">${escape(id)}</a>`).join(", ");
    if (Array.isArray(value)) return value.map(escape).join(", ");
    return /^https?:\/\//.test(value) ? link(value) : escape(value);
  };
  files[`vocab/${name}.html`] = page({
    title: scheme.title,
    jsonld: `${name}.jsonld`,
    intro: `<p>${escape(scheme.description)}</p>
<p>Scheme: <code>${schemeIri}</code>; each concept is <code>${schemeIri}#{id}</code>.
Machine-readable: <a href="${name}.jsonld">${name}.jsonld</a> (SKOS), <a href="${name}.json">${name}.json</a> (source).
Sources: ${scheme.source_schemes.map((source) => `<a href="${escape(source.uri)}">${escape(source.title)}</a>`).join(", ")}.</p>`,
    sections: concepts.map(({ id, label, description, ...rest }) => {
      const details = Object.entries(rest)
        .map(([key, value]) => `<dt>${escape(key)}</dt><dd>${show(key, value)}</dd>`)
        .join("");
      return `<section id="${escape(id)}">
<h2>${escape(label)} <small><code>${escape(id)}</code></small></h2>
${description ? `<p>${escape(description)}</p>` : ""}${details ? `<dl>${details}</dl>` : ""}
</section>`;
    }),
  });
}

if (out) {
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(resolve(out, path)), { recursive: true });
    writeFileSync(resolve(out, path), content);
  }
  copyFileSync(resolve(ROOT, "spec/encodings/rdf/cdh.jsonld"), resolve(out, "ns/cdh.jsonld"));
}
console.log(`pages: ${Object.keys(files).length} built${out ? ` in ${out}` : ""}.`);
