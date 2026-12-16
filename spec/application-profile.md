# CDH Metadata Application Profile

Status: draft, v0.5.0.

This profile gives every field of a CDH record a web address (IRI) from an existing vocabulary, so a
record can be read as linked data without changing it. It is one file, a JSON-LD context:
[`encodings/rdf/context.jsonld`](./encodings/rdf/context.jsonld). It is not a second metadata
format. Records stay the YAML or JSON that [`standard.md`](./standard.md) defines and the JSON
Schema validates. The context only says what each field means.

Field definitions and requirements live in `standard.md`. Where the two disagree, `standard.md` wins
and this document is wrong. The JSON Schema decides whether a record is valid. The SHACL shapes
(section 6) check that a record's linked-data reading still carries what the standard requires.

## 1. Using the context

The context is published with each release at:

```text
https://cgiar-climate-data-hub.github.io/cdh-metadata-standard/v0.5.0/encodings/rdf/context.jsonld
```

A record does not need to carry it. A tool that wants linked data adds it when reading the record,
as a JSON-LD processor's `expandContext` option or by setting `"@context"` on the parsed record.
`scripts/check_jsonld.py` (section 6) shows how in a few lines.

What the reading gives, and what it does not:

- **Every field becomes a statement with a known meaning.** `title` becomes `dcterms:title`,
  `contact[].roles: [maintainer]` becomes `dcat:hadRole` the INSPIRE `custodian` role, and so on.
- **Coded values become IRIs** where a public list exists: access rights, update frequency, contact
  roles, data types, CMIP era, and the CDH vocabularies (section 4).
- **The record keeps its shape.** A context renames fields; it cannot move or restructure them. So
  `created` stays on the dataset rather than on a separate catalog record, and a field that names
  another part of the record (`data[].structures`, `foreign_keys[].reference.asset`) stays a name,
  not a link. These need CDH's own terms (section 3).
- **The record has no IRI of its own.** `id` is read as `dcterms:identifier`, a text identifier. A
  catalog that publishes linked data assigns IRIs itself.
- **Text stays text.** `license` is the SPDX expression as written, dates are the strings as
  written, and units are UDUNITS-2 text.

It does not claim conformance to DCAT-AP. That would need IRIs where CDH has text, such as licenses
and media types, and an access URL on every distribution, which a CDH entry with a `file_index` does
not have.

## 2. Vocabularies

Terms are chosen in this order: DCAT 3 and Dublin Core Terms, the vocabularies OGC API Records
builds on; schema.org and Croissant (with Croissant RAI) for what dataset search and ML tools read;
the W3C RDF Data Cube and CSVW (the W3C vocabulary behind Frictionless) for the data dictionary;
PROV-O for provenance; and CDH's own `cdh:` terms where none of these fits (section 3). STAC and
Frictionless are JSON formats with no linked-data vocabulary of their own; they shape which terms
were picked, not the namespaces.

| Prefix    | Namespace                                                            |
| --------- | -------------------------------------------------------------------- |
| `cdh`     | `https://cgiar-climate-data-hub.github.io/cdh-metadata-standard/ns#` |
| `cr`      | `http://mlcommons.org/croissant/`                                    |
| `csvw`    | `http://www.w3.org/ns/csvw#`                                         |
| `dcat`    | `http://www.w3.org/ns/dcat#`                                         |
| `dcterms` | `http://purl.org/dc/terms/`                                          |
| `geojson` | `https://purl.org/geojson/vocab#`                                    |
| `iana`    | `http://www.iana.org/assignments/relation/`                          |
| `owl`     | `http://www.w3.org/2002/07/owl#`                                     |
| `prov`    | `http://www.w3.org/ns/prov#`                                         |
| `qb`      | `http://purl.org/linked-data/cube#`                                  |
| `rai`     | `http://mlcommons.org/croissant/RAI/`                                |
| `schema`  | `https://schema.org/`                                                |
| `skos`    | `http://www.w3.org/2004/02/skos/core#`                               |
| `vcard`   | `http://www.w3.org/2006/vcard/ns#`                                   |

Inside the context file itself the `cdh` namespace is spelled `cdhns:`, because `cdh` is already the
name of the CDH extension block in a record. The IRIs are the same.

## 3. Field mapping

Fields not listed under their parent (`description`, `id`, `title`, `version`) take the top-level
term. A `cdh:` term is marked with †.

### 3.1 Record and core

| CDH                    | Term                                                                                                                  |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `cdh_schema_version`   | `cdh:schemaVersion` †                                                                                                 |
| `extensions[]`         | `cdh:extension` † (the schema URL)                                                                                    |
| `id`                   | `dcterms:identifier`                                                                                                  |
| `title`                | `dcterms:title`                                                                                                       |
| `description`          | `dcterms:description`                                                                                                 |
| `note`                 | `rai:dataLimitations`                                                                                                 |
| `license`              | `dcterms:license` (the SPDX expression as text)                                                                       |
| `attribution`          | `schema:creditText`                                                                                                   |
| `access`               | `dcterms:accessRights`                                                                                                |
| `access_note`          | `schema:conditionsOfAccess`                                                                                           |
| `resource_type`        | the class: `dcat:Dataset`, `dcat:DataService`, `schema:SoftwareApplication`, or `schema:CreativeWork`                 |
| `keywords[]`           | `schema:keywords`; a linked keyword's `term` → `schema:name`, `scheme` → `schema:inDefinedTermSet`, `uri` its own IRI |
| `created`, `updated`   | `cdh:recordCreated` †, `cdh:recordUpdated` †                                                                          |
| `version`              | `dcat:version`                                                                                                        |
| `previous_version`     | `cdh:previousVersion` † (the predecessor's `id`)                                                                      |
| `deprecated`           | `owl:deprecated`                                                                                                      |
| `parent`               | `cdh:parent` † (the parent's `id`)                                                                                    |
| `series`               | `dcterms:isPartOf`; `name` → `schema:name`, `url` → `schema:url`                                                      |
| `contact[]`            | `prov:qualifiedAttribution`                                                                                           |
| ↳ `name`               | `vcard:fn`                                                                                                            |
| ↳ `organization`       | `vcard:organization-name`                                                                                             |
| ↳ `email`, `url`       | `schema:email`, `vcard:hasURL`                                                                                        |
| ↳ `orcid`, `ror`       | `dcterms:identifier` (as IRIs)                                                                                        |
| ↳ `roles[]`            | `dcat:hadRole`                                                                                                        |
| `citation`             | `iana:cite-as`; `title` → `schema:name`, `date` → `schema:datePublished`, `publisher` → `schema:publisher`            |
| ↳ `authors[]`          | `schema:author`, an ordered list; `family`, `given`, `organization` → `schema:familyName`, `givenName`, `name`        |
| `doi`                  | `schema:identifier`, as `https://doi.org/{doi}`                                                                       |
| `related_publications` | `dcterms:isReferencedBy`                                                                                              |
| `funding[]`            | `schema:funding`; `name` → `schema:name`, `url` → `schema:url`                                                        |

The CDH profile's `created` and `updated` describe the metadata, not the data. DCAT puts those on a
separate catalog record, which a context cannot create, so they have their own terms rather than
`dcterms:issued` and `dcterms:modified`, which would misdate the dataset. `previous_version` and
`parent` hold a record `id`, not a link, so `dcat:previousVersion` and `dcterms:isPartOf` would be
wrong for the same reason.

### 3.2 Spatial, temporal, and provenance

| CDH                        | Term                                                                                               |
| -------------------------- | -------------------------------------------------------------------------------------------------- |
| `spatial.bbox`             | `geojson:bbox`, an ordered list (2D or 3D, as in GeoJSON and STAC)                                 |
| `spatial.geography[]`      | `dcterms:spatial`, the CDH geography concept                                                       |
| `spatial.crs`              | `dcterms:conformsTo`, the OGC CRS IRI (`EPSG:4326` → `http://www.opengis.net/def/crs/EPSG/0/4326`) |
| `temporal`                 | `dcterms:temporal`                                                                                 |
| ↳ `date`                   | `dcterms:date`                                                                                     |
| ↳ `start_date`, `end_date` | `dcat:startDate`, `dcat:endDate`                                                                   |
| ↳ `update_frequency`       | `dcterms:accrualPeriodicity`                                                                       |
| `processing[]`             | `prov:wasInfluencedBy`; `date` → `dcterms:date`                                                    |
| ↳ `code`                   | `prov:used`; `url` → `schema:codeRepository`, `version` → `schema:version`                         |
| ↳ `derived_from[]`         | `prov:used`, the source's `url` as its IRI; `version` → `dcat:version`                             |

`prov:wasInfluencedBy` is PROV's general "this shaped the result" link. The more specific
`prov:wasGeneratedBy` would say every step generated the whole dataset, which PROV allows only once.

### 3.3 Data and links

| CDH                    | Term                                                                            |
| ---------------------- | ------------------------------------------------------------------------------- |
| `data[]`               | `dcat:distribution`                                                             |
| ↳ `name`               | `dcterms:identifier`                                                            |
| ↳ `locations[]`        | `dcat:accessURL`, the `url` as its IRI; `title` → `dcterms:title`               |
| ↳ `media_type`         | `schema:encodingFormat`                                                         |
| ↳ `file_size`          | `schema:contentSize`                                                            |
| ↳ `checksum`           | `cdh:checksum` †                                                                |
| ↳ `processing_steps[]` | `cdh:processingStep` † (a step `id`)                                            |
| ↳ `structures[]`       | `cdh:holdsStructure` † (a structure `name`)                                     |
| ↳ `href_template`      | `cdh:hrefTemplate` † (an RFC 6570 template)                                     |
| ↳ `file_index[]`       | `iana:index`; `format` → `dcterms:conformsTo` the format's specification        |
| `additional_assets[]`  | `dcterms:relation`, with the same fields as `data[]`; `roles` → `dcterms:type`  |
| `additional_links[]`   | `dcat:qualifiedRelation`                                                        |
| ↳ `rel`                | `dcat:hadRole`, the IANA link relation (`derived_from` → `prov:wasDerivedFrom`) |
| ↳ `url`, `id`          | `dcterms:relation`, `cdh:relatedRecord` † (a record `id`)                       |

`checksum` has no single-value term: `spdx:checksum` needs a separate algorithm and value, and
schema.org and Croissant have one property per algorithm.

### 3.4 Data dictionary

A structure is a W3C Data Cube structure: its dimensions are `qb:dimension`, its variables
`qb:measure`.

| CDH                              | Term                                                                                                                             |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `structures[]`                   | `qb:structure`; `name` → `schema:name`                                                                                           |
| ↳ `geometry_column`              | `cdh:geometryColumn` † (a column name)                                                                                           |
| ↳ `dimensions[]`, `variables[]`  | `qb:dimension`, `qb:measure`; `name` → `schema:name`                                                                             |
| ↳ `type`                         | `cdh:axis` †                                                                                                                     |
| ↳ `values`, `extent`             | `cdh:values` †, `cdh:extent` †, ordered lists                                                                                    |
| ↳ `step`                         | `cdh:step` †                                                                                                                     |
| ↳ `reference_system`             | `dcterms:conformsTo`                                                                                                             |
| ↳ `unit`                         | `schema:unitText`                                                                                                                |
| ↳ `data_type`                    | `cr:dataType`                                                                                                                    |
| ↳ `nodata`                       | `cdh:nodata` †                                                                                                                   |
| ↳ `note`                         | `skos:scopeNote`                                                                                                                 |
| ↳ `categories[]`                 | SKOS concepts in the variable's scheme: `value` → `skos:notation`, `label` → `skos:prefLabel`, `description` → `skos:definition` |
| ↳ `foreign_keys[]`               | `csvw:foreignKey`; `fields` → `csvw:columnReference`, `reference` → `csvw:reference`                                             |
| ↳↳ `reference.resource`, `asset` | `csvw:resource`, `cdh:asset` † (a `data[].name`)                                                                                 |

Existing terms were tried first. `csvw:null` matches text in a table cell, not a raster's stored
fill value. Data Cube and the QB4ST working note have no term for spacing or for the place-key role.
A SKOS code list loses the order of numeric levels such as soil depths.

### 3.5 Extensions

| CDH                               | Term                                                                                                               |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `cdh.domain[]`                    | `dcat:theme`, the CDH domain concept                                                                               |
| `cdh.usage.intended_uses[]`       | `rai:dataUseCases`                                                                                                 |
| `cdh.usage.not_recommended_for[]` | `rai:dataLimitations`; `use` → `schema:name`, `reason` → `dcterms:description`, `use_instead` → `cdh:useInstead` † |
| `commodities[]`                   | `dcat:theme`, the CDH commodity concept                                                                            |
| `climate.mip_era`                 | `dcat:theme`, the WCRP era (`https://esgvoc.ipsl.fr/resource/universe/mip_era/cmip6`)                              |
| `climate.scenarios[]`             | `dcat:theme`, the CDH climate scenario concept                                                                     |
| `climate.models[]`                | `dcat:theme`, the CDH climate model concept                                                                        |
| `climate.baseline`                | `cdh:baseline` †, with `dcat:startDate`, `dcat:endDate`                                                            |
| `climate.bias_adjustment`         | `cdh:biasAdjustment` †; `method` → `dcterms:type`, `reference_dataset` → `dcterms:source`                          |
| `climate.downscaling`             | `cdh:downscaling` †; `method` → `dcterms:type`, `resolution` → `cdh:resolution` †                                  |

No vocabulary has a reference-period property, and `dcterms:temporal` would claim the baseline as
the dataset's own coverage. `cdh:biasAdjustment` and `cdh:downscaling` are defined as kinds of
`prov:wasInfluencedBy`, so provenance tools still see them as processing.

## 4. Coded values

| Field                       | Values become                                                                                                                                                                                          |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `access`                    | EU access rights: `PUBLIC`, `RESTRICTED`, `NON_PUBLIC` (`http://publications.europa.eu/resource/authority/access-right/`)                                                                              |
| `temporal.update_frequency` | EU frequencies: `DAILY`, `WEEKLY`, `MONTHLY`, `QUARTERLY`, `ANNUAL_2` (semiannual), `ANNUAL`, `IRREG`                                                                                                  |
| `contact[].roles[]`         | INSPIRE responsible-party roles: licensor → `owner`, producer → `originator`, processor → `processor`, point-of-contact → `pointOfContact`, maintainer → `custodian`                                   |
| `data_type`                 | Croissant types (`cr:Int8`…`cr:UInt64`, `cr:Float16`, `cr:Float32`, `cr:Float64`); schema.org `Integer`, `Number`, `Boolean`, `Text`, `Date`, `Time`, `DateTime`; `xsd:decimal`; else a `cdh:` value † |
| `file_index[].format`       | The format's specification URL                                                                                                                                                                         |
| `additional_links[].rel`    | The IANA link relation                                                                                                                                                                                 |
| `climate.mip_era`           | The WCRP universe era                                                                                                                                                                                  |
| CDH vocabularies            | `https://cgiar-climate-data-hub.github.io/cdh-metadata-standard/vocab/{scheme}/{id}`                                                                                                                   |

The CDH vocabulary IRIs (domain, commodity, geography, climate scenario, climate model) do not yet
resolve. The vocabulary files already record the matching AGROVOC, UN M49, and WCRP sources;
publishing each concept as SKOS with those links is not done yet (section 7).

The `data_type` values with no outside equivalent are `binary`, `array`, `other`, and the complex
types `cint16`, `cint32`, `cfloat32`, `cfloat64`.

## 5. CDH's own terms

Thirty terms carry the † mark above: 23 properties and 7 `data_type` values. Most exist because a
context cannot reshape a record: a field that names another part of the record, or describes the
metadata rather than the data, has no honest outside term. The rest have no equivalent anywhere
(`step`, `nodata`, `baseline`).

They are defined in [`encodings/rdf/cdh.jsonld`](./encodings/rdf/cdh.jsonld), with a label, a
definition, and the CDH field each comes from. On every full release the file is published with a
page built from it at the namespace address, so a term such as `…/ns#axis` opens its definition.
`npm run check-ns` fails if a term lacks a label, definition, or status, or if a `cdh:` term used by
the context, the shapes, or this document is not defined.

The namespace carries no version number. Every term is marked `vs:term_status "unstable"` (the W3C
term-status vocabulary): it may change or be removed, and others should not build on it. A term that
settles is marked `"stable"`; from then on its meaning does not change, and a new meaning gets a new
term. The address depends on the GitHub organization and repository names, so renaming either breaks
every `cdh:` IRI; a w3id.org redirect can replace it if the terms settle.

## 6. Validation

[`encodings/rdf/shapes.ttl`](./encodings/rdf/shapes.ttl) holds SHACL shapes for the core's
requirement levels: a missing required field is a violation, a missing recommended one a warning.
[`encodings/rdf/cdh-profile.ttl`](./encodings/rdf/cdh-profile.ttl) adds the CDH profile's rules (a
version, a maintainer, a CDH domain), so another catalog adopting the core can leave it out.

`scripts/check_jsonld.py` reads each example record through the context, reports any field the
context does not map, and validates the result against both shape files:

```sh
uvx --with pyld --with pyshacl --with pyyaml python scripts/check_jsonld.py
```

Pass record paths to check other records. Every example record passes.

## 7. Not yet done

- Publish the CDH vocabularies as SKOS so `vocab/{scheme}/{id}` resolves, with `skos:exactMatch` to
  AGROVOC, UN M49, and the WCRP universe.
- Run `check_jsonld.py` in CI. It needs Python, which the Node-based checks do not.
