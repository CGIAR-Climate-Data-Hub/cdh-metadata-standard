# CDH Metadata Application Profile

Status: draft, v0.5.0. Not yet published.

This document states the Climate Data Hub metadata model as an application profile: every field of a
CDH record mapped to a term from an existing RDF vocabulary, so a record can be read as linked data.
All field definitions and requirements live in [`standard.md`](./standard.md). A record is valid or
invalid against the schema, never against this profile. Where the two disagree, `standard.md` wins
and this document is wrong.

The profile is DCAT-based but does not claim conformance to DCAT-AP: CDH has no publisher field, and
DCAT-AP requires one.

## 1. Vocabularies

Terms are reused in this order of preference. A `cdh:` term is defined only when none of these has a
match.

1. **DCAT 3 and Dublin Core Terms** for the dataset, its distributions, and the catalog record - the
   vocabularies OGC API Records maps to.
2. **schema.org** alongside every dataset-level term, for landing pages and dataset search engines.
3. **Croissant** (and Croissant RAI) for the data dictionary and use guidance, with **CSVW** (the
   W3C vocabulary behind Frictionless), the **RDF Data Cube** vocabulary, and **QUDT** where
   Croissant has no term.
4. **PROV-O** for processing and provenance.
5. **CF conventions** for units (UDUNITS-2) and the meaning of axis roles. CF has no RDF vocabulary
   for its attributes; CF standard names have NERC Vocabulary Server (P07) IRIs.
6. **`cdh:`** where none of these has a term, or the nearest one would misstate the field.

| Prefix         | Namespace                                                            |
| -------------- | -------------------------------------------------------------------- |
| `adms`         | `http://www.w3.org/ns/adms#`                                         |
| `cdh`          | `https://cgiar-climate-data-hub.github.io/cdh-metadata-standard/ns#` |
| `cr`           | `http://mlcommons.org/croissant/`                                    |
| `dcat`         | `http://www.w3.org/ns/dcat#`                                         |
| `dcterms`      | `http://purl.org/dc/terms/`                                          |
| `dqv`          | `http://www.w3.org/ns/dqv#`                                          |
| `foaf`         | `http://xmlns.com/foaf/0.1/`                                         |
| `csvw`         | `http://www.w3.org/ns/csvw#`                                         |
| `geodcat`      | `http://data.europa.eu/930/`                                         |
| `geosparql`    | `http://www.opengis.net/ont/geosparql#`                              |
| `iana`         | `http://www.iana.org/assignments/relation/`                          |
| `hydra`        | `http://www.w3.org/ns/hydra/core#`                                   |
| `org`          | `http://www.w3.org/ns/org#`                                          |
| `prov`         | `http://www.w3.org/ns/prov#`                                         |
| `qb`           | `http://purl.org/linked-data/cube#`                                  |
| `qudt`         | `http://qudt.org/schema/qudt/`                                       |
| `rai`          | `http://mlcommons.org/croissant/RAI/`                                |
| `schema`, `sc` | `https://schema.org/` (`sc` is Croissant's spelling)                 |
| `sweet`        | `http://sweetontology.net/`                                          |
| `skos`         | `http://www.w3.org/2004/02/skos/core#`                               |
| `spdx`         | `http://spdx.org/rdf/terms#`                                         |
| `vs`           | `http://www.w3.org/2003/06/sw-vocab-status/ns#`                      |
| `vcard`        | `http://www.w3.org/2006/vcard/ns#`                                   |
| `eu-acc`       | `http://publications.europa.eu/resource/authority/access-right/`     |
| `eu-freq`      | `http://publications.europa.eu/resource/authority/frequency/`        |

STAC, OGC API Records, and Frictionless are JSON formats with no RDF vocabulary of their own. Their
influence shows in which RDF terms are chosen (OGC Records' DCAT mapping, Frictionless foreign keys
via Croissant `references`), not in a namespace.

### 1.1 The `cdh:` namespace

`cdh:` terms live at `https://cgiar-climate-data-hub.github.io/cdh-metadata-standard/ns#`, beside
the standard's versioned schemas. A `cdh:` term is used where an existing term is missing or would
misstate the field, not merely where one is approximate. There are five: four for the data
dictionary and one for file templates:

| Term               | Meaning                                                                          |
| ------------------ | -------------------------------------------------------------------------------- |
| `cdh:axis`         | A dimension's role: `cdh:X`, `cdh:Y`, `cdh:XY`, `cdh:Z`, `cdh:T`, `cdh:Location` |
| `cdh:step`         | Spacing between consecutive values of a regular axis                             |
| `cdh:values`       | Ordered numeric values along a dimension                                         |
| `cdh:nodata`       | A variable's fill value for missing data, as stored                              |
| `cdh:hrefTemplate` | Links a distribution to the `hydra:IriTemplate` its file paths follow            |

The terms are defined in [`encodings/rdf/cdh.jsonld`](./encodings/rdf/cdh.jsonld). On each full
release it is published, with a page generated from it, at the unversioned namespace address, so a
term IRI such as `…/ns#axis` opens its definition. `npm run check-ns` fails if a term lacks a label,
definition, or status, or if a `cdh:` term used here, in the shapes, or in an example is undefined.

The namespace carries no version number. Every term is marked `vs:term_status "unstable"` (the W3C
term-status vocabulary): it may change or be removed, and others should not build on it. A term that
settles is marked `"stable"`; from then on its meaning never changes, and a different meaning gets a
new term. The address depends on the GitHub organization and repository names, so renaming either
breaks every `cdh:` IRI; a w3id.org redirect can replace it if the terms settle.

What may change between releases is this profile - which terms are required, their allowed values
and cardinality - versioned with the rest of the standard.

### 1.2 Identifiers

A record's `id` maps to `dcterms:identifier`. The IRI of the resource is assigned by the catalog
that publishes it; this profile does not fix a pattern. Every release of a resource shares an `id`,
so a publishing catalog needs a separate IRI per release.

## 2. Classes

| CDH                           | RDF class                                                                 |
| ----------------------------- | ------------------------------------------------------------------------- |
| A record (the metadata)       | `dcat:CatalogRecord`, `foaf:primaryTopic` the resource                    |
| `resource_type: dataset`      | `dcat:Dataset`, `schema:Dataset`                                          |
| `resource_type: service`      | `dcat:DataService`, `schema:Service`                                      |
| `resource_type: software`     | `dcat:Resource`, `schema:SoftwareApplication`                             |
| `resource_type: document`     | `dcat:Resource`, `foaf:Document`, `schema:CreativeWork`                   |
| `data[]` entry                | `dcat:Distribution`, `schema:DataDownload` / `cr:FileObject`              |
| `structures[]` entry          | `cr:RecordSet`                                                            |
| `dimensions[]`, `variables[]` | `cr:Field`                                                                |
| `contact[]` entry             | `foaf:Person` or `foaf:Organization`; `vcard:Kind` for a point of contact |
| `processing[]` step           | `prov:Activity`                                                           |
| `series`                      | `schema:Project`, `foaf:Project`                                          |
| A vocabulary concept          | `skos:Concept` in a `skos:ConceptScheme`                                  |

`created`, `updated`, `cdh_schema_version`, and `extensions[]` describe the metadata, not the
resource, so they sit on the `dcat:CatalogRecord`.

## 3. Field mapping

Status: **Clean** - an existing term carries the field's meaning. **Close** - an existing term, with
some loss noted in the row. **cdh** - a `cdh:` term. **Open** - not yet decided.

### 3.1 Record and core

| CDH                  | DCAT / RDF                                                                                                                                | schema.org / Croissant                   | Status |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | ------ |
| `cdh_schema_version` | record `dcterms:conformsTo` the release IRI of this standard                                                                              | -                                        | Clean  |
| `extensions[]`       | record `dcterms:conformsTo` each extension schema URL                                                                                     | -                                        | Clean  |
| `id`                 | `dcterms:identifier`                                                                                                                      | `schema:identifier`                      | Clean  |
| `title`              | `dcterms:title`                                                                                                                           | `schema:name`                            | Clean  |
| `description`        | `dcterms:description`                                                                                                                     | `schema:description`                     | Clean  |
| `note`               | `rai:dataLimitations`                                                                                                                     | `rai:dataLimitations`                    | Clean  |
| `license`            | `dcterms:license` the SPDX license IRI (`https://spdx.org/licenses/CC-BY-4.0`), one per license in the expression                         | `schema:license`                         | Clean  |
| `attribution`        | -                                                                                                                                         | `schema:creditText`                      | Clean  |
| `access`             | `dcterms:accessRights` `eu-acc:PUBLIC` / `RESTRICTED` / `NON_PUBLIC`; omitted = `PUBLIC`                                                  | -                                        | Clean  |
| `access_note`        | -                                                                                                                                         | `schema:conditionsOfAccess`              | Clean  |
| `resource_type`      | `rdf:type` per section 2, and `dcterms:type` the schema.org class IRI from `vocab/resource_type.json`                                     | `@type`                                  | Clean  |
| `keywords[]` string  | `dcat:keyword`                                                                                                                            | `schema:keywords`                        | Clean  |
| `keywords[]` linked  | `dcat:theme` a `skos:Concept`: `uri` as its IRI, `term` → `skos:prefLabel`, `scheme` → `skos:inScheme`, `description` → `skos:definition` | `schema:keywords` a `schema:DefinedTerm` | Clean  |
| `created`            | record `dcterms:issued`                                                                                                                   | `schema:sdDatePublished`                 | Clean  |
| `updated`            | record `dcterms:modified`                                                                                                                 | -                                        | Clean  |
| `version`            | `dcat:version`                                                                                                                            | `schema:version`                         | Clean  |
| `previous_version`   | `dcat:previousVersion` the predecessor release                                                                                            | -                                        | Clean  |
| `deprecated: true`   | `adms:status` `http://purl.org/adms/status/Deprecated`                                                                                    | -                                        | Clean  |
| `parent`             | `dcterms:isPartOf` the parent resource                                                                                                    | `schema:isPartOf`                        | Clean  |
| `series`             | `dcterms:isPartOf` a `foaf:Project`: `name` → `foaf:name`, `url` → `foaf:homepage`                                                        | `schema:isPartOf` a `schema:Project`     | Clean  |

### 3.2 Contact and citation

Each contact becomes an agent: `foaf:Person` when `name` is given (with `org:memberOf` its
`organization`), else `foaf:Organization`. `orcid` or `ror` is the agent's IRI when present. `email`
→ `vcard:hasEmail` / `schema:email`, `url` → `foaf:homepage` / `schema:url`.

Roles use the GeoDCAT-AP role properties, which carry the ISO 19115 role codes:

| `roles[]`          | DCAT / RDF                            | schema.org               | Status |
| ------------------ | ------------------------------------- | ------------------------ | ------ |
| `licensor`         | `dcterms:rightsHolder`                | `schema:copyrightHolder` | Clean  |
| `producer`         | `geodcat:originator`                  | `schema:producer`        | Clean  |
| `processor`        | `geodcat:processor`                   | `schema:contributor`     | Clean  |
| `point-of-contact` | `dcat:contactPoint` (as `vcard:Kind`) | `schema:contactPoint`    | Clean  |
| `maintainer`       | `geodcat:custodian`                   | `schema:maintainer`      | Clean  |

| CDH                      | DCAT / RDF                                                                                  | schema.org                                                                      | Status |
| ------------------------ | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ------ |
| `citation.authors[]`     | `dcterms:creator`, one per author; order is kept only in `dcterms:bibliographicCitation`    | `schema:creator`                                                                | Clean  |
| `citation.date`          | `dcterms:issued` on the resource                                                            | `schema:datePublished`                                                          | Clean  |
| `citation.title`         | contributes to the generated `dcterms:bibliographicCitation`                                | -                                                                               | Clean  |
| `citation.publisher`     | `dcterms:publisher` a `foaf:Agent` with `foaf:name`                                         | `schema:publisher`                                                              | Clean  |
| `citation.url`           | `dcat:landingPage`                                                                          | `schema:url`                                                                    | Clean  |
| `citation` (whole)       | `dcterms:bibliographicCitation`, a citation string rendered from the fields                 | -                                                                               | Clean  |
| `doi`                    | `adms:identifier` with `skos:notation` the bare DOI; `iana:cite-as` `https://doi.org/<doi>` | `schema:identifier`                                                             | Clean  |
| `related_publications[]` | `dcterms:isReferencedBy` the publication (`https://doi.org/<doi>` when given)               | `schema:citation`                                                               | Clean  |
| `funding[]`              | -                                                                                           | `schema:funding` a `schema:Grant`: `name` → `schema:name`, `url` → `schema:url` | Clean  |

### 3.3 Spatial and temporal

| CDH                                | DCAT / RDF                                                                                                                                                                   | schema.org                                                                            | Status |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------ |
| `spatial.bbox`                     | `dcterms:spatial` a `dcterms:Location` with `dcat:bbox` a `geosparql:wktLiteral` polygon; one Location per box                                                               | `schema:spatialCoverage` a `schema:Place` with `schema:geo` a `schema:GeoShape` `box` | Clean  |
| `spatial.bbox` (3D)                | the 2D box only, as above. The vertical range is stated by the `z` dimension (3.6); CRS84h would hold it only for ellipsoidal heights, not soil depth or height above ground | -                                                                                     | Close  |
| `spatial.geography[]`              | `dcterms:spatial` the CDH geography concept IRI (UN M49), `skos:exactMatch` EU country authority where one exists                                                            | `schema:spatialCoverage` a `schema:Place`                                             | Clean  |
| `spatial.crs`                      | `dcterms:conformsTo` the OGC CRS IRI (`http://www.opengis.net/def/crs/EPSG/0/4326`)                                                                                          | -                                                                                     | Clean  |
| `temporal.date`                    | `dcterms:temporal` a `dcterms:PeriodOfTime` with `dcat:startDate` and `dcat:endDate` both the date                                                                           | `schema:temporalCoverage`                                                             | Clean  |
| `temporal.start_date` / `end_date` | the same, `dcat:startDate` / `dcat:endDate`; `end_date: null` omits `dcat:endDate`                                                                                           | `schema:temporalCoverage` (`2020/..` when open)                                       | Clean  |
| `temporal.update_frequency`        | `dcterms:accrualPeriodicity` `eu-freq:DAILY`, `WEEKLY`, `MONTHLY`, `QUARTERLY`, `BIANNUAL`, `ANNUAL`, `IRREG`                                                                | -                                                                                     | Clean  |

Dates keep their precision: a year is `xsd:gYear`, a month `xsd:gYearMonth`, a day `xsd:date`, an
instant `xsd:dateTime`. The EU frequency codes are from memory and need checking against the
authority list before publication.

### 3.4 Processing and provenance

| CDH                           | DCAT / RDF                                                                                                          | schema.org         | Status |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------ | ------ |
| `processing[]`                | `prov:wasGeneratedBy` a `prov:Activity` per step; each step after the first `prov:wasInformedBy` the step before it | -                  | Clean  |
| `processing[].id`             | `dcterms:identifier` on the activity                                                                                | -                  | Clean  |
| `processing[].description`    | `dcterms:description`                                                                                               | -                  | Clean  |
| `processing[].date`           | `prov:endedAtTime`                                                                                                  | -                  | Clean  |
| `processing[].code`           | `prov:used` a `schema:SoftwareSourceCode`: `url` → `schema:codeRepository`, `version` → `schema:version`            | -                  | Clean  |
| `processing[].derived_from[]` | `prov:used` on the activity and `prov:wasDerivedFrom` on the resource; `version` → `dcat:version` of the source     | `schema:isBasedOn` | Clean  |
| `data[].processing_steps[]`   | `prov:wasGeneratedBy` the named activities, on the distribution                                                     | -                  | Clean  |

### 3.5 Distributions and assets

| CDH                    | DCAT / RDF                                                                                                                                                                                                                                                                                                                | schema.org / Croissant      | Status |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | ------ |
| `data[]`               | `dcat:distribution`                                                                                                                                                                                                                                                                                                       | `schema:distribution`       | Clean  |
| `data[].name`          | `dcterms:identifier`                                                                                                                                                                                                                                                                                                      | `schema:name`               | Clean  |
| `data[].description`   | `dcterms:description`                                                                                                                                                                                                                                                                                                     | `schema:description`        | Clean  |
| `data[].locations[]`   | the first: `dcat:downloadURL` for a file, `dcat:accessURL` for a directory, store or service; each further location: also `dcat:downloadURL`/`dcat:accessURL`, and the first URL `iana:duplicate` it                                                                                                                      | `schema:contentUrl` (first) | Close  |
| `data[].media_type`    | `dcat:mediaType` the IANA IRI when registered, else `dcterms:format` as text                                                                                                                                                                                                                                              | `schema:encodingFormat`     | Clean  |
| `data[].file_size`     | `dcat:byteSize` in bytes                                                                                                                                                                                                                                                                                                  | `schema:contentSize`        | Clean  |
| `data[].checksum`      | `spdx:checksum` with `spdx:algorithm` and `spdx:checksumValue`                                                                                                                                                                                                                                                            | `cr:md5` / `sc:sha256`      | Clean  |
| `data[].structures[]`  | the record sets whose fields have `cr:source` this distribution                                                                                                                                                                                                                                                           | `cr:source`                 | Clean  |
| `data[].spatial`       | `dcterms:spatial` on the distribution, as 3.3                                                                                                                                                                                                                                                                             | -                           | Clean  |
| `data[].href_template` | `cdh:hrefTemplate` a `hydra:IriTemplate`, with `hydra:template` the template (RFC 6570), `hydra:resolveRelativeUsing` the location, and one `hydra:mapping` per dimension token to its field. Hydra describes the template but has no property linking a distribution to one (`hydra:search` is for querying collections) | -                           | cdh    |
| `data[].file_index[]`  | `iana:index` a `dcat:Distribution` with `dcterms:conformsTo` the index format's specification URL                                                                                                                                                                                                                         | -                           | Close  |
| `file_index[].format`  | `dcterms:conformsTo` the format's specification URL: stac-geoparquet, GTI, VRT, kerchunk, Icechunk, and for `cdh-inventory` its section of this standard (`https://github.com/CGIAR-Climate-Data-Hub/cdh-metadata-standard/blob/v0.5.0/spec/standard.md#file-indexes-file_index`)                                         | -                           | Clean  |
| `additional_assets[]`  | by role, below                                                                                                                                                                                                                                                                                                            |                             |        |

`additional_assets[]` map by role. An asset with several roles gets each mapping.

| `roles[]`                         | DCAT / RDF                                                                      | schema.org                                         | Status |
| --------------------------------- | ------------------------------------------------------------------------------- | -------------------------------------------------- | ------ |
| `describedby`                     | `foaf:page`                                                                     | `schema:subjectOf`                                 | Clean  |
| `metadata`                        | `iana:describedby`                                                              | `schema:subjectOf`                                 | Clean  |
| `validation`                      | `dqv:hasQualityMetadata`                                                        | -                                                  | Clean  |
| `thumbnail`, `overview`, `visual` | `foaf:depiction`                                                                | `schema:image`                                     | Clean  |
| `agents`                          | `foaf:page`, as `describedby`; the 'for agents' distinction stays in the record | `schema:subjectOf`                                 | Close  |
| `example`                         | `foaf:page`                                                                     | `schema:workExample` a `schema:SoftwareSourceCode` | Close  |
| any other                         | `dcterms:relation`                                                              | `schema:subjectOf`                                 | Clean  |

`additional_links[]` map each `rel` to its IANA link-relation IRI as the property (`iana:about`,
`iana:via`, …), with these DCAT equivalents also emitted: `license` → `dcterms:license`,
`derived_from` → `prov:wasDerivedFrom`, `related` → `dcterms:relation`, `service` →
`dcat:accessService`, `service-desc` → `dcat:endpointDescription`, `processing-expression` →
`prov:used` on the `source` activity. Catalog-navigation and version-chain relations are not
authored and come from `parent` and `previous_version`.

### 3.6 Data dictionary

Each structure is a `cr:RecordSet`; each dimension and variable a `cr:Field` in it (`cr:field`).

| CDH                                   | RDF                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Status |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| `structures[].name`                   | `schema:name` on the record set                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Clean  |
| `structures[].geometry_column`        | a `cr:Field` with `cr:dataType` `sc:GeoShape`                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Clean  |
| `structures[].foreign_keys[]`         | `cr:references` from each local field to the paired field of the referenced resource                                                                                                                                                                                                                                                                                                                                                                                                                               | Clean  |
| `foreign_keys[].reference.asset`      | the referenced field's `cr:source` distribution                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Clean  |
| `dimensions[]` / `variables[]` `name` | `schema:name`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Clean  |
| `description`                         | `schema:description`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Clean  |
| `data_type`                           | `cr:dataType` the exact Croissant type: `int8`…`uint64` → `cr:Int8`…`cr:UInt64`, `float16`/`float32`/`float64` → `cr:Float16`/`cr:Float32`/`cr:Float64`, table types → `sc:Integer`, `sc:Float`, `sc:Text`, `sc:Boolean`, `sc:Date`, `sc:DateTime`. Also `csvw:datatype` the XSD type where one exists (`int16` → `xsd:short`, `float32` → `xsd:float`, `float64` → `xsd:double`, …; none for `float16`). The complex types (`cint16`, `cint32`, `cfloat32`, `cfloat64`) have no linked-data type and are left out | Clean  |
| `unit`                                | `schema:unitText` the string as written; `qudt:hasUnit` the QUDT unit when one matches                                                                                                                                                                                                                                                                                                                                                                                                                             | Clean  |
| `variables[].nodata`                  | `cdh:nodata`, the fill value as stored (a number, or `NaN`). `csvw:null` is not used: it is a text match on a table cell, not a band's numeric fill value                                                                                                                                                                                                                                                                                                                                                          | cdh    |
| `variables[].note`                    | `skos:scopeNote`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Close  |
| `categories[]`                        | `qb:codeList` a `skos:ConceptScheme`; each entry a `skos:Concept`: `value` → `skos:notation`, `label` → `skos:prefLabel`, `description` → `skos:definition`                                                                                                                                                                                                                                                                                                                                                        | Clean  |
| `dimensions[].type`                   | every dimension is a `qb:DimensionProperty` and every variable a `qb:MeasureProperty`. The axis role is `cdh:axis`: `cdh:X`, `cdh:Y`, `cdh:XY`, `cdh:Z`, `cdh:T` (the CF `axis` roles) or `cdh:Location` (a place key); a domain axis has none                                                                                                                                                                                                                                                                     | cdh    |
| `dimensions[].values`                 | coded values: `qb:codeList` a `skos:ConceptScheme`, as for `categories`. Numeric values, such as soil-depth levels: `cdh:values`, an ordered list                                                                                                                                                                                                                                                                                                                                                                  | cdh    |
| `dimensions[].extent`                 | `schema:minValue`, `schema:maxValue`                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Close  |
| `dimensions[].step`                   | `cdh:step`: an `xsd:duration` on a temporal axis, a number in `unit` on a horizontal one. Also `dcat:temporalResolution` on the dataset when it has one temporal axis, and `dcat:spatialResolutionInMeters` for a grid in metres                                                                                                                                                                                                                                                                                   | cdh    |
| `dimensions[].reference_system`       | `dcterms:conformsTo`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Clean  |

Croissant has no unit or missing-value terms, and no notion of a dimension versus a measured
variable; those come from QUDT, CSVW (the W3C vocabulary behind Frictionless), and the W3C RDF Data
Cube vocabulary (`qb:`). Croissant's sized numeric types (`cr:Float16`, `cr:Int16`, …) are defined
in the `mlcroissant` library but not yet in the Croissant 1.1 spec text. A dimension is not a
`cr:key`: CDH says listing a column as a dimension does not make its values unique. `csvw:null` is a
text match on a cell value, so it states a raster band's fill value only approximately.

## 4. Extensions

CDH's own vocabularies (domain, commodity, geography, resource type) are published as SKOS concept
schemes under `https://cgiar-climate-data-hub.github.io/cdh-metadata-standard/vocab/<scheme>/<id>`,
each concept with `skos:exactMatch` to its source (AGROVOC, FAO ICC, UN M49) where one exists. The
vocabulary files already carry those source URIs.

| CDH                               | RDF                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Status |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| `cdh.domain[]`                    | `dcat:theme` each domain concept. Which domain is primary is not carried: it only places the record in the Hub's STAC catalog                                                                                                                                                                                                                                                                                                                                                                   | Close  |
| `cdh.usage.intended_uses[]`       | `rai:dataUseCases`, one per entry                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Clean  |
| `cdh.usage.not_recommended_for[]` | `rai:dataLimitations`, one per entry, rendered as `Not recommended for {use}: {reason}. Use instead: {use_instead}.` The three parts stay in the record                                                                                                                                                                                                                                                                                                                                         | Close  |
| `commodities[]`                   | `dcat:theme` each commodity concept                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Clean  |
| `climate.mip_era`                 | `dcat:theme` the WCRP universe era (`https://esgvoc.ipsl.fr/resource/universe/mip_era/cmip6`)                                                                                                                                                                                                                                                                                                                                                                                                   | Clean  |
| `climate.scenarios[]`             | `dcat:theme` the WCRP universe experiment (`…/universe/experiment/ssp245`)                                                                                                                                                                                                                                                                                                                                                                                                                      | Clean  |
| `climate.models[]`                | `dcat:theme` the WCRP universe source (`…/universe/source/mpi-esm1-2-hr`); `ensemble` has no WCRP term and stays a CDH concept                                                                                                                                                                                                                                                                                                                                                                  | Clean  |
| `climate.baseline`                | `prov:wasGeneratedBy` an anomaly-calculation `prov:Activity` with `prov:qualifiedUsage` a `prov:Usage`: `prov:entity` the baseline climatology (a `dcat:Dataset` with `dcterms:temporal` a `dcterms:PeriodOfTime`, `dcat:startDate` / `dcat:endDate`) and `prov:hadRole` SWEET Baseline (`http://sweetontology.net/stateRoleRepresentative/Baseline`). No vocabulary has a reference-period property, and `dcterms:temporal` on the dataset itself would claim the baseline as its own coverage | Close  |
| `climate.bias_adjustment`         | `prov:wasGeneratedBy` a `prov:Activity` with `dcterms:type` GCMD BIAS ADJUSTMENT (`https://gcmd.earthdata.nasa.gov/kms/concept/b17c679a-232e-44ee-bf8c-74bc2e932012`); `method` → `dcterms:description` (no vocabulary names methods such as quantile mapping); `reference_dataset` → `prov:used` a resource titled with it                                                                                                                                                                     | Close  |
| `climate.downscaling`             | `prov:wasGeneratedBy` a `prov:Activity` with `dcterms:type` GCMD STATISTICAL DOWNSCALING MODELS (`…/0817a26c-da58-4ede-8e68-52ed7e19e270`) or DYNAMICAL DOWNSCALING MODELS (`…/ab8f3b94-c988-4b3e-ada5-e30b7bba51fa`) when `method` names one, else `dcterms:description`; `resolution` → `dcat:spatialResolutionInMeters` when in metres                                                                                                                                                       | Close  |

Domain, commodities, MIP era, scenarios, and models all use `dcat:theme`; the concept scheme tells
them apart, so no extra property is needed.

CMIP terms use the WCRP universe IRIs that esgvoc serves
(`https://esgvoc.ipsl.fr/resource/universe/`) directly, rather than CDH copies. Their ids are
lowercase, and some CMIP5 models carry an institution prefix (`mpi-m-mpi-esm-lr`), so the vocabulary
build has to record each concept's IRI rather than derive it. The IRIs return HTML only; the RDF is
the JSON-LD in the `WCRP-CMIP/WCRP-universe` repository.

Bias adjustment and downscaling are processing, so they map to PROV activities typed with NASA GCMD
keywords, the same pattern as `processing[]`.

## 5. Decisions

- **Author order.** RDF does not keep the order of repeated values. Authors are unordered
  `dcterms:creator`; the rendered `dcterms:bibliographicCitation` keeps citation order.
- **Compound licenses.** `CC-BY-4.0 OR CC0-1.0` emits one `dcterms:license` per license. Whether the
  expression is OR or AND is not kept in RDF; the record holds it.
- **Mirrors.** All `locations[]` are DCAT access URLs on one distribution, so one distribution stays
  one content. The canonical first URL points to each mirror with `iana:duplicate` (byte-for-byte
  identical, RFC 6249).
- **Categories.** SKOS code lists (`qb:codeList`) rather than Croissant's enumeration record sets:
  the same form as the CDH vocabularies, and widely understood by catalog tools.
- **Series.** A program or brand (`schema:Project`), not `dcat:DatasetSeries`, whose members share
  characteristics that CDH series members need not.
- **No DCAT-AP claim.** CDH has no publisher field; `citation.publisher` maps to `dcterms:publisher`
  when given.
- **No CF standard-name field.** CF names stay in `variables[].description`; the profile maps axis
  roles and units to CF only.
- **3D boxes.** The linked-data bbox is 2D; the `z` dimension carries the vertical range, since CDH
  heights (soil depth, height above ground) have no standard 3D reference system.
- **Agent guides and use limitations** map to existing documentation and Croissant RAI terms, with
  the CDH distinctions kept only in the record.
- **Climate.** CMIP terms are WCRP universe IRIs; bias adjustment and downscaling are PROV
  activities typed with GCMD keywords. `baseline` is an anomaly-calculation activity that used a
  baseline climatology, in SWEET's Baseline role.
- **Five terms of our own** (section 1.1). Hydra describes a file template but cannot link one to a
  distribution. Existing options were tried first: `csvw:null` matches text in a table cell rather
  than a band's numeric fill value; the QB4ST working note's `crsaxis` and `resolution` are free
  strings with no place-key role, from an unmaintained note; and a SKOS code list loses the order of
  numeric levels.
- **Left out of the linked data:** the primary domain (it only places a record in the Hub's STAC
  catalog) and the complex number types, which no vocabulary defines.

## 6. Validation

[`encodings/rdf/shapes.ttl`](./encodings/rdf/shapes.ttl) holds SHACL shapes for the requirement
levels: required fields are violations, recommended ones warnings. They check the DCAT-side terms
only; the schema.org equivalents are not required. The CDH profile rules (version, a maintainer, a
CDH domain) are a separate shape, so another catalog adopting the core can leave it out. Checking
the domain needs the CDH domain vocabulary loaded beside the record.

[`encodings/rdf/examples/mapspam2020.ttl`](./encodings/rdf/examples/mapspam2020.ttl) is the MapSPAM
example record written by hand as linked data, and conforms to the shapes:

```sh
uvx pyshacl -s spec/encodings/rdf/shapes.ttl spec/encodings/rdf/examples/mapspam2020.ttl
```

## 7. Not yet done

- JSON-LD context (`encodings/rdf/context.jsonld`) to read CDH records directly as linked data.
- The CDH vocabularies as SKOS, plus a publish step so `vocab/<scheme>/<id>` resolves on GitHub
  Pages; it does not yet.
- A test that every schema field has a row here.
