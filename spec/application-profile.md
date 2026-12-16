# CDH Metadata Application Profile

Status: draft, v0.5.0.

This profile gives every field of a CDH record a web address (IRI) from an existing vocabulary, so a
record can be read as linked data without changing it. The mapping is one file, a JSON-LD context:
[`encodings/rdf/context.jsonld`](./encodings/rdf/context.jsonld). It is not a second metadata
format. Records stay the YAML or JSON that [`standard.md`](./standard.md) defines and the JSON
Schema validates.

The parts of the profile, and where each lives:

| Part                        | File                                                                 |
| --------------------------- | -------------------------------------------------------------------- |
| Field definitions, guidance | [`standard.md`](./standard.md)                                       |
| Rules (required, allowed)   | [`schemas/`](./schemas/), the JSON Schema                            |
| Field → term mapping        | [`encodings/rdf/context.jsonld`](./encodings/rdf/context.jsonld)     |
| CDH's own terms             | [`encodings/rdf/cdh.jsonld`](./encodings/rdf/cdh.jsonld) (section 3) |
| Why terms were chosen       | this document                                                        |

Where they disagree, `standard.md` and the JSON Schema win.

## 1. Using the context

The context is published with each release at:

```text
https://cgiar-climate-data-hub.github.io/cdh-metadata-standard/v0.5.0/encodings/rdf/context.jsonld
```

A record does not need to carry it. A tool that wants linked data adds it when reading the record,
by setting `"@context"` on the parsed record or with a JSON-LD processor's `expandContext` option.
[`scripts/check-jsonld.js`](../scripts/check-jsonld.js) does this in a few lines.

What the reading gives, and what it does not:

- **Every field becomes a statement with a known meaning.** `title` becomes `dcterms:title`, and
  `contact[].roles: [maintainer]` becomes `dcat:hadRole` the INSPIRE `custodian` role.
- **Coded values become IRIs** from public lists where one exists (section 2.2), and from the CDH
  vocabularies otherwise.
- **The record keeps its shape.** A context renames fields; it cannot move or restructure them. So
  `created` stays beside the data's own fields, and a field that names another part of the record
  (`data[].structures`) stays a name, not a link. Fields like these need CDH's own terms (section
  3).
- **The record has no IRI of its own.** `id` is read as `dcterms:identifier`, a text identifier. A
  catalog that publishes linked data assigns IRIs itself.
- **Text stays text.** `license` is the SPDX expression as written, dates are strings as written,
  and units are UDUNITS-2 text.

The profile does not claim conformance to DCAT-AP. That would need IRIs where CDH has text, such as
licenses and media types, and an access URL on every distribution, which a CDH entry with only a
`file_index` does not have.

## 2. How terms were chosen

Terms come from, in order of preference: DCAT 3 and Dublin Core Terms (what OGC API Records builds
on); schema.org and Croissant, with Croissant RAI (what dataset search and ML tools read); the W3C
RDF Data Cube and CSVW, the W3C vocabulary behind Frictionless (the data dictionary); PROV-O
(provenance); and CDH's own `cdh:` terms where none of these fits. STAC and Frictionless have no
linked-data vocabulary of their own; they shaped which terms were picked.

### 2.1 Choices that are not obvious

- **`created`, `updated`** describe the record, not the data. DCAT puts them on a separate catalog
  record, which a context cannot create, and `dcterms:issued` / `dcterms:modified` on the dataset
  would misdate it. They use `cdh:recordCreated` and `cdh:recordUpdated`.
- **`previous_version`, `parent`, `additional_links[].id`** hold a record `id`, not a link, so
  `dcat:previousVersion` and `dcterms:isPartOf` would be wrong. They use `cdh:` terms.
- **`processing[]`** is `prov:wasInfluencedBy`. The more specific `prov:wasGeneratedBy` would say
  each step generated the whole dataset, which PROV allows only once.
- **`citation.authors`** is an ordered list (`schema:author`), so author order survives.
- **`spatial.bbox`** is `geojson:bbox`, which allows 2D and 3D boxes as STAC does.
- **`checksum`** has no single-value term: `spdx:checksum` splits algorithm and value, and
  schema.org and Croissant have one property per algorithm.
- **Data dictionary.** A structure is a Data Cube structure: dimensions are `qb:dimension`,
  variables `qb:measure`, data types `cr:dataType`. `csvw:null` matches text in a table cell, not a
  stored fill value, so `nodata` is `cdh:nodata`. Nothing existing covers axis spacing (`cdh:step`)
  or the dimension type (`cdh:axis`). Categories are SKOS concepts.
- **`not_recommended_for`** is `rai:dataLimitations`, keeping `use`, `reason`, and `use_instead`
  apart.
- **Climate.** `climate.baseline` is `cdh:baseline`: no vocabulary has a reference-period property,
  and `dcterms:temporal` would claim the baseline as the data's own coverage. `cdh:biasAdjustment`
  and `cdh:downscaling` are defined as kinds of `prov:wasInfluencedBy`, so provenance tools still
  see them as processing.

### 2.2 Public lists for coded values

| Field                       | List                                                                                                         |
| --------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `access`                    | EU access rights; `non-public` → `NON_PUBLIC`                                                                |
| `temporal.update_frequency` | EU frequencies; `semiannual` → `ANNUAL_2`, `irregular` → `IRREG`                                             |
| `contact[].roles[]`         | INSPIRE responsible-party roles; `licensor` → `owner`, `producer` → `originator`, `maintainer` → `custodian` |
| `data_type`                 | Croissant and schema.org types; `cdh:` values for binary, array, other, and complex numbers                  |
| `resource_type`             | DCAT and schema.org classes                                                                                  |
| `additional_links[].rel`    | IANA link relations                                                                                          |
| `file_index[].format`       | each format's specification URL                                                                              |
| `climate.mip_era`           | WCRP universe (`https://esgvoc.ipsl.fr/resource/universe/mip_era/cmip6`)                                     |

Domain, commodity, geography, climate scenario, and climate model values become
`https://cgiar-climate-data-hub.github.io/cdh-metadata-standard/vocab/{scheme}#{id}`. Each
vocabulary is published on every full release as one page, with one section per value, and as SKOS
JSON-LD beside it (`…/vocab/{scheme}.jsonld`), built from `vocab/{scheme}.json` by
[`scripts/build-pages.js`](../scripts/build-pages.js). A value's SKOS concept carries its label,
definition, and code, its parent (`skos:broader`), and `skos:exactMatch` to the AGROVOC, FAO, or
schema.org concept the vocabulary file records.

## 3. CDH's own terms

There are 30: 23 properties and 7 `data_type` values. Most exist because a context cannot reshape a
record (section 2.1). They are defined in [`encodings/rdf/cdh.jsonld`](./encodings/rdf/cdh.jsonld),
each with a label, a definition, and the field it comes from. On every full release the file is
published with a page built from it, by the same script, at
`https://cgiar-climate-data-hub.github.io/cdh-metadata-standard/ns`, so a term such as `…/ns#axis`
opens its definition.

Inside the context file the namespace is spelled `cdhns:`, because `cdh` is already the name of the
extension block in a record. The IRIs are the same.

The namespace carries no version number. Every term is marked `vs:term_status "unstable"` (the W3C
term-status vocabulary): it may change or be removed, and others should not build on it. A term that
settles is marked `"stable"`; from then on its meaning does not change, and a new meaning gets a new
term. The address depends on the GitHub organization and repository names, so renaming either breaks
every `cdh:` IRI; a w3id.org redirect can replace it if the terms settle.

## 4. Changing a field

When a field or a coded value is added or renamed in the JSON Schema:

1. Add it to `context.jsonld`, reusing an existing term where one fits (section 2).
2. If it needs a `cdh:` term, define it in `cdh.jsonld`.
3. Add an example record that uses it, if none does.

`npm run check-jsonld`, part of `npm test` and CI, enforces this. It reads every example record
through the context and fails on any field or coded value the context does not map. It also fails if
a `cdh:` term lacks a label, definition, or status, if the context uses an undefined term, or if a
defined term is no longer used. Pass record paths to check other records:
`node scripts/check-jsonld.js record.yaml`.

## 5. Not yet done

- Link climate models and scenarios to the WCRP universe (`skos:exactMatch`). The WCRP IRIs cannot
  be derived from CMIP ids (they are lowercased, and some CMIP5 models carry an institution prefix),
  so the vocabulary build has to record each one.
