# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

While the project is pre-1.0, the schema should be considered unstable and breaking changes may
occur between minor versions.

## [Unreleased]

### Added

- An application profile ([`spec/application-profile.md`](spec/application-profile.md)): a JSON-LD
  context (`spec/encodings/rdf/context.jsonld`) that reads any CDH record as linked data without
  changing it. Fields map to DCAT, Dublin Core, schema.org, Croissant, PROV, Data Cube, CSVW, and
  SKOS terms; coded values map to EU, INSPIRE, IANA, Croissant, and WCRP lists.
- A `cdh:` namespace (`https://cgiar-climate-data-hub.github.io/cdh-metadata-standard/ns#`) for the
  30 terms no existing vocabulary provides, all marked unstable, defined in
  `spec/encodings/rdf/cdh.jsonld` and published as a page on each full release.
- Each vocabulary is published on each full release as a page (`…/vocab/domain`, one section per
  value) and as SKOS JSON-LD (`…/vocab/domain.jsonld`), with `skos:broader` and `skos:exactMatch` to
  AGROVOC, FAO, WCRP, and schema.org where recorded.
- Climate models and scenarios carry a `uri`, their WCRP universe IRI
  (`https://esgvoc.ipsl.fr/resource/universe/…`), where the universe has the id: 459 of 606, nearly
  all CMIP6. The ids come from a pinned snapshot, `vocab/sources/wcrp-universe-ids.json`.
- `npm run check-jsonld` fails when a schema field or example value has no term in the context.

## [0.5.0] - 2026-10-14

### Changed

- **Breaking:** `climate.models` and `climate.scenarios` are closed vocabularies generated from the
  WCRP CMIP6 controlled vocabularies and the CMIP5 facets of the ESGF search index
  (`vocab/climate_model.json`, `vocab/climate_scenario.json`). Ids keep the CMIP spelling, so
  `MPI-ESM1-2-HR` and `ssp245` validate as before; made-up or misspelt ids no longer do. With
  `mip_era` set, both lists must come from that era's subset. `ensemble` stays for multi-model
  products.
- **Breaking:** the commodity vocabulary is now generated from the FAO Indicative Crop
  Classification 1.1 and the WCA 2030 Classification of livestock, with `crops` and `livestock` as
  roots and `parents` for roll-up, the same shape as the geography vocabulary. Ids follow the
  official labels, so some change: `potato` is `potatoes`, `pearl-millet` and `millets` are
  `millet`, `buffalo` is `buffaloes`, `swine` is `swine-pigs`, `common-bean` is `beans`;
  `arabica-coffee` and `robusta-coffee` fold into `coffee`. Records tag the level the dataset is
  about rather than every crop a dimension holds. A group tag is a coverage claim, as in
  `geography`: tag `cereals` only when the major members are covered, otherwise list the members.
- On an open-ended series, a dimension `extent` end is the latest value present as of `updated`. It
  may lag the data but must never run ahead of it, since every path an `href_template` renders must
  exist.
- An `href_template` renders once per structure the entry holds, over that structure's variables and
  dimension values; the entry's files are the union.
- A service with a URI scheme of its own, such as `ee://<asset id>` for Google Earth Engine, puts
  that URI first in `locations[]`; an HTTPS endpoint may follow. The STAC mapping emits it as the
  asset `href` with no `type`.
- `spatial.crs` prefers an authority code (`EPSG:4326`, `ESRI:54052`) or an OGC CRS URI. A PROJ or
  WKT string is for a CRS with no code, not an equal option.
- `unit` follows UDUNITS-2, with UCUM only for what UDUNITS-2 cannot express (`{head}/km2`, `[pH]`),
  instead of either grammar at the author's choice.

### Added

- `file_index[]` entries accept `href_template`, for producers that publish one index file per slice
  (one VRT per map, as SoilGrids does). The data entry keeps describing the tiles and their media
  type; the templated index is one entry instead of hundreds, and the index stays an index rather
  than a typeless data file.
- `additional_links[]` entries may carry `id` instead of `url` to link another Hub record, as
  `derived_from[]` already does. One of the two is required, not both.
- Added `array` to `data_type`, the Frictionless name for a column whose cells hold a list of
  values, such as a Parquet `list<string>`. The element type goes in `description`. `other` now
  means maps, structs, and nested lists.
- Added `land` to the domain vocabulary (AGROVOC "land resources") for soils, land cover and land
  use, terrain and elevation, and related biophysical surface layers.

## [0.4.1] - 2026-10-07

### Added

- Added `integer` and `number` to `data_type`, the Frictionless Table Schema names, for text formats
  such as CSV, fixed-width, and JSON where width and signedness are not stored. `decimal` now means
  fixed-point with a declared precision in a binary store.

### Changed

- A `cdh-inventory` `file_index[].locations[].url` may be a path relative to the record file, as
  `additional_assets[]` already allows, so a small inventory CSV can be committed beside the record.
  Validation checks the file exists. Other index formats still require absolute URLs, since their
  internal paths may resolve against the index's own location.
- `validate-yaml` accepts YAML merge keys (`<<: *anchor`), so a structure can reuse a variable from
  another and change one field, such as `nodata`. The authoring guide shows the pattern.

## [0.4.0] - 2026-10-07

### Added

- Added `structures[]`, the data dictionary, after Frictionless Data Package resource schemas. Each
  structure holds its own `dimensions`, `variables`, `foreign_keys`, and `geometry_column`. A record
  with one layout has one structure; a record whose assets hold different dimensions and variables,
  such as monthly and seasonal file sets of one product or tables with different columns, has one
  per layout. Names are unique within a structure and may repeat across structures, so two tables
  can each have a `value` column. With more than one structure, every asset names the structures it
  holds in `data[].structures`, and holds each variable in only one of them; with one, every asset
  holds it. Encoded as asset-level `cube:dimensions` and `cube:variables`.
- Added `categories` to `variables[]` and `dimensions[]`: coded values as
  `{ value, label, description? }`, after Frictionless `categories`. On a variable it lists the
  codes it can contain; on a dimension it labels the axis values, in place of `values`. Integer
  categories on raster variables encode as STAC `classification:classes`.
- `dimensions[]` take `data_type`, shared with `variables[]`: the stored type of a column or
  coordinate, so an unlisted key column such as an admin code stored as `"001"` is typed.
- Added `extent` to `type: temporal` dimensions: `[first, last]` plus `step` in place of listing
  every value on a regular axis, so a 45-year `href_template` token no longer needs 45 hand-written
  values. Requires `step`, excludes `values`. Both ends are calendar-valid ISO 8601 at the step's
  precision, start before end.
- `href_template` tokens on a `type: temporal` dimension may carry a strftime format,
  `{date:%Y.%m.%d}`, for file names that spell the date differently from the ISO value. Directives
  are limited to `%Y`, `%m`, and `%d`, with fixed padding; a token may repeat with different formats
  for hive-partitioned paths, and a format may not be finer than the axis. Domain-axis tokens stay
  verbatim.
- Added `data[].file_index`: a list of `{ format, locations, title, media_type }` indexes over an
  entry's files, for file sets a template cannot describe. An entry's `locations[]` are one index
  file at several addresses. `format` is one of `stac-geoparquet`, `gti`, `vrt`, `kerchunk`,
  `icechunk`, or `cdh-inventory`, a CSV of absolute file URLs defined in the standard with an
  optional `checksum` column. Any one index is enough. CDH does not open index files; each is
  trusted to its own specification. Indexes are emitted as STAC assets with role `file_index`.
- Added `data[].checksum` for single-file entries, `<algorithm>:<hex>` as in `cdh-inventory`,
  emitted as STAC `file:checksum`. Not allowed with `href_template` or `file_index`. The digest must
  have the length its algorithm produces.
- Added `data[].spatial`: coverage of one asset alone, for selecting files by area. Same shapes as
  the top-level `spatial`, and never copied down from it.
- Added `processing[].derived_from[].id`, naming a Hub record as a source in place of a storage URL
  (an entry has an `id` or a `url`, not both), and `derived_from[].version`, pinning the source
  release used even when `url` tracks the latest. Encoded as a `derived_from` link with
  `cgiar-cdh:source_version`.
- Added `parent`: the id of the record this one is a child representation of.
- Added `attribution`: a credit line reusers should reproduce, for sources that mandate wording
  (Copernicus, OpenStreetMap) or producers who ask to be credited. Keeps such text out of `note`.
  Maps to `cgiar-cdh:attribution` and schema.org `creditText`.
- Added `temporal.update_frequency` (`daily` … `annual`, `irregular`): how often this resource gains
  new data, as distinct from the source's cadence or the data's `step`. `end_date: null` now means
  the resource itself grows continuously; a scheduled mirror states its real end date. Maps to
  `cgiar-cdh:update_frequency` and DCAT `dct:accrualPeriodicity`.
- Added optional `orcid` (people) and `ror` (organizations) to `citation.authors[]` and `contact[]`,
  as full `https://orcid.org/` and `https://ror.org/` URLs, as DataCite, CFF, and schema.org carry
  them. Contacts encode as STAC `contacts[].identifier`.
- Added the `agents` asset role, for a Markdown guide written for AI agents.
- Added guidance for data served by an API: the endpoint is a `data[]` entry, `media_type` is the
  format it returns, and the API description and docs are linked with the RFC 8631 `service-desc`
  and `service-doc` relations.

### Changed

- **Breaking:** `data[].nodata` is removed. A fill value is how a variable is stored, so it lives on
  `variables[].nodata` in the structure, and a representation that stores a variable with another
  fill value or type is another structure. STAC already emitted nodata per band.
- **Breaking:** the datacube extension is folded into core as `structures[]`. Record-level
  `dimensions[]` and `variables[]` move inside a structure, and the extension URL leaves
  `extensions[]`. `variables[].dimensions` is removed: a variable has every dimension of its
  structure, and variables on different axes in one asset are two structures on that asset.
- **Breaking:** `joins[]` is renamed `foreign_keys[]` and takes the Frictionless Table Schema
  `foreignKeys` shape: `{ fields, reference: { resource, asset, fields } }` replaces
  `{ target, left_fields, right_fields }`. `reference.resource` accepts a catalog record id as well
  as an absolute URI; an id must resolve to exactly one catalog record. `reference.asset` names the
  target's file and is required when the target has more than one `data[]` entry. A key sits on the
  structure whose columns it names. In STAC, an asset-level `cgiar-cdh:foreign_keys` replaces the
  `cgiar-cdh:left_fields` and `cgiar-cdh:right_fields` link fields.
- **Breaking:** `spatial.geometry_column` moves to `structures[].geometry_column`. A geometry column
  belongs to one table, and a structure is that table; a record can hold a geometry table beside
  attribute tables. Still encoded as `table:primary_geometry`, now per asset.
- **Breaking:** `spatial.resolution` is removed, and so is `cgiar-cdh:spatial_resolution` in the
  STAC encoding. The horizontal axes are dimensions, as in STAC datacube and CF: `xy` (one spacing)
  or `x` and `y` (their own), with a numeric `step` in `unit` for a regular grid and no `step` for a
  table's coordinate columns. `step` is therefore a duration on `temporal` and a number on the
  horizontal axes, exactly as datacube has it. Spacing is per structure, so native variables on
  different grids are different structures in one record. A table's reporting unit is what one row
  is, which its `type: location` dimension states, with the boundary set or spatial index in
  `reference_system` and a `foreign_keys` entry to a catalogued boundary record. A record is spatial
  when it has a footprint; a structure is spatially indexed when it has a `geometry_column`,
  horizontal axes, or a `location` dimension.
- `extent` on a horizontal axis is an optional numeric `[min, max]` in `unit` and `spatial.crs`, for
  a grid whose edges the WGS84 bbox does not give exactly, as datacube carries it.
- **Breaking:** `variables[].data_type` is a closed list: the STAC `raster:data_type` names plus
  `decimal`, `boolean`, `string`, `binary`, `date`, `time`, `datetime`, and `other` for nested
  types.
- **Breaking:** `dimensions[].step` is only the spacing between values, as in the STAC datacube
  extension, and must have a nonzero component (`P0D` is rejected). It no longer gives the length of
  a window: 30-year windows every 10 years are `step: P10Y`, with the window length in the
  dimension's `description`. `step` is optional on an irregular axis.
- **Breaking:** temporal `values` and `extent` written as a date-time must be RFC 3339, with seconds
  and an offset (`2020-01-01T01:00:00Z`). Date-times are now checked as real calendar dates, so
  `2026-02-30T10:00:00Z` fails, and a missing offset no longer makes ordering depend on the
  machine's timezone.
- `dimensions[].values` must list at least one value when present; omit it rather than writing `[]`.
  Duplicates are rejected in `dimensions[].values`, `foreign_keys[].fields`,
  `foreign_keys[].reference.fields`, and `data[].processing_steps`.
- `variables[].unit` is optional. Omit it for unitless values such as class codes.
- Removed the rule that bands are variables. Bands are how a file stores its values, not part of the
  data model; when band descriptions do not say what each band holds, `data[].description` does.
- `data[].locations` may be omitted when a `file_index` carries the file locations.
- **Breaking:** `data[]` and `file_index[]` `locations[].url` must be an absolute URI; the schema
  previously accepted any string.
- **Breaking:** `file_size` is whole bytes or a number and unit (`31.1 MB`). Units are B, KB, MB,
  GB, TB, PB, in powers of 1000. Free text could not be converted to the byte counts STAC expects.
- **Breaking:** `additional_links[].name` is renamed `title`, matching `locations[].title`,
  `file_index[].title`, and the `title` on STAC and Atom links.
- `media_type` is the IANA type where one is registered, otherwise the type in common use
  (`text/x-python`, `text/x-r`). NetCDF examples use `application/x-netcdf` and notebooks the newly
  registered `application/vnd.jupyter`.
- **Breaking:** `version` is required by the CDH profile. Every release of a resource now shares one
  `id`; `version` tells releases apart and `id` + `version` is the citable identity. Superseded
  releases keep their `id` and get `deprecated: true` instead of a renamed snapshot copy.
  `previous_version` is now the predecessor's `version`, not its `id`. Catalog uniqueness is `id` +
  `version` with one current release per `id`. Encoders emit `<id>_<version>` for superseded
  releases so output ids stay unique; an underscore cannot collide with a hyphenated `id`. `version`
  and `previous_version` hold only letters, digits, dots, underscores, and hyphens, so the emitted
  id stays URL-safe.
- **Breaking:** `created` and `updated` are required.
- **Breaking:** catalog hierarchy comes from `parent`, not file position. Directories no longer
  create nodes or parent links, and there are no grouping nodes. A `parent` must resolve to one
  record, never itself, and never form a cycle.
- **Breaking:** contact role `custodian` is renamed `maintainer` (`schema:maintainer`), and the CDH
  profile requires at least one. ISO 19115's `custodian` cares for the resource, not the record, so
  it did not fit federated records; every Hub record needs someone accountable for it.
- **Breaking:** `citation.authors` entries are objects: a person is `{ family, given? }`, an
  organization is `{ organization }`, mixed in citation order. Plain strings gave citation exporters
  no way to tell FAO from a surname (BibTeX needs `{{...}}` for a corporate author). Same shape as
  CSL-JSON, CFF, and DataCite. Applies to `related_publications[].citation` too.
- **Breaking:** removed `$schema`. Nothing read it: the validating catalog picks the profile, and
  `cdh_schema_version` already names the release. Editors bind the profile through the
  `yaml-language-server` comment.
- **Breaking:** the reusable `validate-records` workflow checks each record with the release its
  `cdh_schema_version` names, so one catalog can hold records of mixed versions. `tooling-ref` no
  longer defaults to `main`; set, it validates every record at that ref instead. A new `versions`
  input lists the accepted release series, one per line (`v1` or `v0.3`).

### Fixed

- `variables` must list at least one variable. An empty list let a `{variable}` `href_template`
  validate while naming no files.
- Empty entries no longer pass: `contact[].roles` needs at least one role, every `processing[]` step
  needs `id` and `description`, `funding[]` entries need `name`, and `related_publications[]`
  entries need `doi` or `citation`.
- `citation.date` must be a year, month, date, or date-time. Any text used to pass.
- Every link URL (`additional_links`, `contact`, `citation`, `funding`, `series`, `code`,
  `derived_from`) must be a valid URI, as `locations[].url` already was.

### Removed

- **Breaking:** removed the classification extension. Class codes move onto their variable as
  `variables[].categories`, so nothing links codes to a variable by name.
- **Breaking:** removed `templates/` and draft validation (`--draft`, and the `draft` input of the
  reusable workflow). Start from a validated record in `examples/` instead, as STAC and Croissant
  do. Relaxing the schema for blank placeholders changed what its rules meant: draft mode rejected
  every `spatial.bbox` and any filled `data[]` entry. Records are always checked as complete. Refs:
  #33
- Removed `spec/crosswalk.md`. It repeated the mapping documents and had drifted from them.
- Removed the OGC API Records mapping (`spec/mapping-ogc-records.md`). It required a profile schema
  that does not exist and used `cgiar-cdh:*` fields nothing defined. It returns once it has a schema
  and an encoder; until then, non-spatial records may encode as STAC (`mapping-stac.md` section
  1.1).

## [0.3.0] - 2026-08-20

### Added

- Added the `example` asset role for `additional_assets[]` - a runnable usage example (notebook,
  script, or SQL file), which is the place for a query a consumer needs but the data itself cannot
  carry, such as a required join. `roles` stays an open list; the suggested values are now carried
  in the schema so editors offer them.
- Added section 4.8, catalog position: a record's place in the catalog comes from where its file
  sits. The record in a directory is that directory's node, records in subdirectories are its
  children, and a pure grouping directory (one holding no record of its own) becomes a navigation
  node named after the directory. Position adds parent and child links only - no value is ever
  inherited from a parent, child, or sibling - and a child is nested only when it has no standing
  outside its parent. Version snapshots sit beside their record and are never children.
- Added `variables[].nodata` to the datacube extension, for stores whose variables carry different
  fill values (a `float32` measure filled with `-9999` beside a `uint8` classification filled with
  `255`). `data[].nodata` remains the asset default and a variable's own value replaces it for that
  variable alone. A single GeoTIFF never needs it, since its bands share one data type and one fill
  value.
- Section 4.6 now states which fields are machine-derivable from the data and which are always
  authored, with three rules: an authored value always wins, machine-derivable fields are never
  required of the author, and a disagreement between an authored value and the data is a review
  finding rather than an automatic correction.
- Added editor hints across the schemas - `examples` on `id`, contact `email`, contact
  `organization` (the CGIAR centers, so the same centre is not spelled three ways), join `target`,
  asset `roles`, and dimension `type`, and `title` on each bbox coordinate - so editors bound to the
  profile suggest values and label positional array members.
- Added `cdh.usage.intended_uses`, a free-text list of the uses a resource was produced for, encoded
  as `cgiar-cdh:intended_uses`. The list is **illustrative and never exhaustive**: a use that is
  absent is not excluded, and a listed use is not an endorsement for a particular decision. It is
  optional, is not a filter facet (`cdh.domain` remains the field browse and filtering use), and
  limitations stay in `cdh.usage.not_recommended_for` with their reasons. Added on request from CDH
  management, over the objection recorded in `_decisions.md` - the same objection that removed
  `cdh.use_cases` in `7897ac6`.
- Added the CGIAR CDH **STAC extension** at `spec/encodings/stac/`, mirroring the layout of the
  official `stac-extensions` template: `schema.json` (draft-07, as STAC extensions are), a README
  with the field tables, and Collection and Item examples. It defines the fifteen `cgiar-cdh:*`
  fields a record carries into STAC that no native field or community extension covers, and closes
  the namespace with `additionalProperties: false` plus a negative-lookahead `patternProperties`, so
  an undefined `cgiar-cdh:*` field - or a defined one in the wrong place - fails validation. Scope
  is Collection, Item properties, assets, and links; a Catalog carries none, since a CDH grouping
  node has no description of its own. Published to `<base>/v<TAG>/encodings/stac/schema.json` with
  the rest of the release, and checked in CI by `npm run check-examples`, the `stac-node-validator`
  invocation the official extension template uses. This makes the "every `cgiar-cdh:*` field MUST be
  defined" rule in `mapping-stac.md` true rather than aspirational.
- Added `cgiar-cdh:partition`, which records where a file or Item sits on the axes its record
  declares. The shape is contextual: an asset states one scalar per axis (the file's exact
  position), an Item lists the values it spans. This gives the token values from an `href_template`
  expansion a named home, which `mapping-stac.md` section 5.2 previously described without naming.
- Published the cross-field checks as `spec/checks/cross-field.js`, mirrored to
  `<base>/v<TAG>/checks/cross-field.js` beside the schema and pinned to the same release. It is
  dependency-free ESM, so the same source runs in Node and in a browser; the SPDX expression
  validator is injected (`check(record, { isSpdx })`) because it is the only rule that needs a
  library. `scripts/validate-yaml.js` now imports this module instead of carrying its own copy, so a
  form or app validates against exactly the rules the pipeline applies.

### Changed

- **Breaking:** a templated (`href_template`) entry no longer always emits one STAC Item per token
  combination. When a token resolves to a `type: temporal` dimension it still does, with that
  token's value as the Item `datetime` - a time axis has to be Items for Open Data Cube and similar
  readers to see a series. With no temporal token, the expansion becomes one Item holding every file
  as an asset, spanning the record's extent via `start_datetime` / `end_datetime`, and its `id`
  names the representation rather than a position. Splitting on a domain axis scattered one dataset
  across Items that differ in no way a client can order, and left every Item with a single asset -
  which made `cgiar-cdh:partition`'s two shapes say the same thing twice.
- **Breaking:** `cdh.not_recommended_for` moved to `cdh.usage.not_recommended_for`. Use guidance now
  sits under one `cdh.usage` object alongside `intended_uses`, so the guidance fields stop competing
  with `domain` for space at the top of the `cdh` object and the next one has an obvious home. The
  encoding is unchanged: both members still emit flat as `cgiar-cdh:not_recommended_for` and
  `cgiar-cdh:intended_uses`, the same way `spatial.*` flattens, because STAC and OGC Records
  property namespaces cannot re-nest. An empty `usage` object is rejected; omit it when there is
  nothing to say.
- **Breaking:** `spatial.resolution` now allows exactly one spatial characterization per record: a
  single entry, or an `x` + `y` pair where grid spacing differs. A grid entry beside a `point` or
  `polygon` entry is rejected. A representation of the same data at a different resolution (polygon
  aggregates of a grid) is a separate record, and resolution is never stated per asset.
- **Breaking:** every `spatial.resolution[]` entry must state `type`.
- **Breaking:** removed `spatial.resolution[].note`. With one characterization allowed per record it
  was a record-level caveat living inside an array; use the record-level `note`.
- **Breaking:** a `type: temporal` dimension's `values` must be ISO 8601 dates or instants, written
  as strings. Bare numbers (`2030`) and range labels (`2020-2040`) are rejected, because the STAC
  datacube extension requires ISO 8601 strings there and neither form is one. A **binned** axis
  lists each bin's start and gives its length as the `step` - 20-year windows are
  `values: ["2021", "2041"]` with `step: P20Y` - and the readable form (`2021-2040`) is derived from
  value plus step rather than authored. A **cyclic** label axis (`DJF`/`MAM`/`JJA`/`SON`) is not
  temporal at all: it repeats every year instead of running in one direction, so it is a domain axis
  named after what it varies, with the duration each label covers stated in `description`. Several
  temporal dimensions remain valid when each carries real dates - files split by year with a day
  column inside, or one store holding a yearly climatology beside a daily field.
- **Breaking:** `dimensions[]` and `variables[]` names must now be unique across both arrays. They
  share one namespace: `cube:dimensions` and `cube:variables` are keyed by name, so a duplicate
  silently overwrote its twin on encode and an axis or a measure vanished from the published cube
  with no error anywhere. The names are also a table's columns and the tokens `href_template`
  resolves against, both of which a duplicate makes ambiguous.
- **Breaking:** `dimensions[].type` no longer accepts `spatial` or `geometry`. Neither is encodable:
  the STAC datacube extension requires `axis` and `extent` on a spatial dimension, which a CDH
  record does not carry, and it forbids both words outright as custom dimension types. The
  horizontal grid stays derived from the top-level `spatial` field. Two reserved values replace the
  uses that were being made of `spatial`:
  - `z` for a vertical axis - soil depth, height, pressure level - which serializes as
    `{ type: spatial, axis: z }`. **At most one per record**, since it is the only spatial axis a
    record ever declares.
  - `location` for a column identifying a place, such as an admin or station code. It is a key
    rather than an axis of space, and serializes as an Additional Dimension. Any number are allowed,
    so composite keys such as `adm0_code` + `adm2_code` still work.
- **Breaking:** `dimensions[].type` must be lowercase (`^[a-z][a-z0-9_-]*$`), and the aliases
  `time`, `times`, `date`, `dates`, `datetime`, and `timestamp` are rejected. `temporal` is the only
  spelling that produces a time axis, so a typo now fails validation instead of silently serializing
  as a domain axis. `temporal`, `spatial`, and `bands` are documented as reserved values; anything
  else names a domain axis after what it varies.
- `bands` is no longer suggested as a `dimensions[].type`. The datacube extension has no band
  dimension type - a multi-band file's bands are `variables[]`, serializing as `cube:variables` and
  `raster:bands` - so the value was advertising something that does not exist. It is still accepted
  as an ordinary axis name for a resource that genuinely varies along what it calls a band.
- Added `unit` to `dimensions[]`, mapping to `cube:dimensions[].unit`, which the datacube extension
  defines on every dimension flavour while CDH carried it only on `variables[]`. Needed on a `z`
  dimension (`cm`, `m`, `hPa`); it is not a substitute for `reference_system`, and a `z` dimension
  may carry both.
- **Breaking:** classification class values are restricted to a string or an integer, where any
  number or boolean was previously accepted.
- `series` is now a program, initiative, or product brand grouping whose members are heterogeneous
  by design - one series can hold climate, population, and production datasets at once. It is a
  discovery facet, so filtering by series must keep its members individually listed and filterable,
  and it is explicitly not a product family: that relationship is catalog position (section 4.8)
  plus `processing[].derived_from`.
- Cross-field rules that a schema keyword can express moved out of `scripts/validate-yaml.js` and
  into the published schema: `temporal` `date` versus `start_date`/`end_date` exclusivity, the
  reserved CDH vocab schemes on `keywords[]`, and the `rel: license` link required alongside a
  `LicenseRef-*` expression. Third-party validators now enforce them without this repository's
  scripts. The script keeps only what a schema cannot state - value comparisons, name cross-
  references between arrays, per-property uniqueness, and the SPDX expression grammar.
- On a templated (`href_template`) entry, `file_size` describes one generated file rather than the
  whole set; omit it where slices differ materially in size instead of averaging them.
- The mapping documents (`mapping-stac.md`, `mapping-ogc-records.md`, `crosswalk.md`) are now
  explicitly informative. `standard.md` is normative, a record is validated against the schema and
  never against a mapping, and routing language that read as a requirement has been removed. Whether
  non-spatial records are also encoded as STAC, to keep one format across the catalog, is written up
  as an open question in `mapping-stac.md` section 1.1.

### Fixed

- `$schema` no longer appears in the validator's stray-field report; it is permitted through
  `patternProperties` rather than `properties`.
- The kitchen-sink example declared an `int8` variable under an asset-level `nodata: -9999`, a value
  that type cannot hold. The variable is now `uint8` with its own `nodata: 255`.

## [0.2.0] - 2026-07-17

### Added

- Made `temporal` precision-aware: added `date` (a single instant or period) alongside
  `start_date`/`end_date` (a span; `end_date: null` = open-ended), which are mutually exclusive.
  Dates take any strict ISO 8601 precision - year (`2020`), month (`2020-06`), day, or datetime -
  and the precision states the granularity, so `date: 2020` is the whole year. A reduced-precision
  `end_date` is inclusive through the end of its period. Maps 1:1 to STAC
  `datetime`/`start_datetime`/`end_datetime`.
- Added `step` (ISO 8601 duration, valid only on a `type: temporal` dimension) to the datacube
  extension. Temporal cadence is now expressed as `type: temporal` dimension(s) - one per temporal
  axis, so a cube can carry several (e.g. `season` within 20-year `period`s). The lat/lon grid still
  comes from `spatial` (derived, not declared; `variables[].dimensions` may reference `lat`/`lon`).
- Added `joins[]` to the datacube extension so a table can join to other catalogued datasets - e.g.
  a value table keyed to an external boundary set instead of embedding geometry. Each entry is
  `{ target, left_fields, right_fields }`, pairing this record's key columns with the target's
  positionally, so composite keys (`[adm0_code, adm2_code]`) and differing column names are handled.
  `left_fields` are validated against declared `dimensions[]`/`variables[]` names, and the two field
  arrays must be equal length. Value columns stay `variables[]`; key columns are `dimensions[]`.
- Added optional `series` (`{ name, url }`, `name` required) to group records by dataset series /
  product family (e.g., MapSPAM, GLW), independent of the version chain. Maps to `cgiar-cdh:series`
  in STAC and `dcat:inSeries` (DCAT 3) in OGC Records.

- Added `access` so access conditions are separate from `license`. Values are `public`,
  `restricted`, and `non-public`; omitted means `public`.
- Added resource versioning rules: when to update a record in place, snapshot a superseded release,
  or fork a new resource. The unversioned `id` always identifies the current release; snapshots
  append the version to the `id`, set `deprecated: true`, and are linked via `previous_version`.
  Encoders derive successor/latest links from the chain.
- Added cross-field validation for rules JSON Schema cannot express: date order, processing-step
  references, class-variable references, `href_template` tokens, reserved keyword schemes, and
  unique asset names.
- Added `--profile`, `--schemas`, and `--expect-fail` to `validate-yaml`, with matching `profile` /
  `extra-schemas` inputs on the reusable validation workflow. This lets adopters validate their own
  extensions and policy schemas.
- Added a bundled CDH profile schema (`cdh.schema.bundled.json`) and bundle checks so validators can
  use one file without resolving CDH `$refs`.
- Added extension-adoption docs, an extension template, and the rule that new extensions should use
  one top-level key named after the extension.
- Added negative fixtures in `tests/invalid/` to catch schema or validation rules getting
  accidentally loosened.
- Added the reserved `{variable}` `href_template` token, which expands over `variables[].name` for
  datasets split into one file per variable. `variable` is rejected as a dimension name.
- Added version guards so schema `$id`s must match `package.json`, and release tags must match the
  package version before publishing.

### Changed

- `spatial.bbox` no longer requires a hand-authored overall/union box first. Provide a single box,
  or a list of the real areas covered (in any order) for disjoint coverage; the encoder derives the
  overall extent when serializing.
- The `service` resource type now maps to schema.org `Service` (a core type) instead of `WebAPI` (a
  pending type with weaker consumer support), matching the concept's broad scope.
- added a $schema field to allow persistent schema and versioning across tooling/conversion between
  formats.
- **Breaking:** schemas now reject blank strings, empty required arrays, and stray `null`s. Omit
  unknown values instead; `null` only remains for open-ended temporal intervals.
- **Breaking:** every `contact[]` entry must include `organization`.
- **Breaking:** `data[]` and `additional_assets[]` entries must include `name`; it becomes the
  serialized asset key and must be unique.
- `created` and `updated` are optional in input YAML and filled at publication. Serialized records
  still include both.
- `extensions[]` is documented as required and must include the `cdh` extension for Hub records.
- Validation now has two layers: mechanism (core plus declared extensions) and profile (policy
  schema passed with `--profile`). CDH uses the same path as adopters.
- Templates now validate in draft mode: blanks are pruned and presence checks are relaxed, while
  field names, types, enums, and patterns are still checked.
- OGC Records mapping now uses standard GeoDCAT / `dct:` terms where available, starting with
  `access` and `spatial.geography[]`.
- `derived_from[]` entries should point at version-specific source URLs rather than URLs that track
  the latest release.
- Unquoted ISO dates in YAML now work because the validator parses YAML 1.2 core values as strings.
- Formatting and linting moved to Prettier and markdownlint.

### Removed

- **Breaking:** removed the `ai-skill` resource type; AI skills are no longer catalogued as Hub
  records, and its schema.org mapping (`SoftwareApplication`) was a stretch. Remaining values are
  `dataset`, `software`, `service`, and `document`.
- **Breaking:** removed `temporal.resolution`. `temporal` is coverage extent only (see the
  precision-aware `date`/`start_date`/`end_date` fields under Added); temporal cadence now lives on
  a `type: temporal` dimension with an ISO 8601 `step`.

### Fixed

- Unknown extension URLs now fail with a clear `--schemas` message instead of a misleading warning.
- Validation output is shorter and more useful: offending fields are named, enum options are shown,
  duplicates are collapsed, and noisy Ajv `unevaluatedProperties` cascades are filtered.
- Fixed field-reference/checklist drift around `cdh_schema_version`, `citation` vs DOI, temporal
  coverage, variables/dimensions, and `extensions[]`.
- Fixed the `resource_type` schema description so it matches the vocabulary.
- Consolidated duplicate bbox and `href_template` guidance, and cleaned up extension README bullets
  and typos.

## [0.1.0] - 2026-06-24

### Changed

- **Breaking:** `contact[].role` (single string) is now `contact[].roles[]` (an array), aligning
  with STAC `providers[].roles` and OGC Records `contacts[].roles`. A contact may hold several
  roles, e.g. `roles: [producer, licensor]`. The role vocabulary dropped `host` and added
  `point-of-contact` (which maps to the Contacts extension, not `providers`).
- **Breaking:** `citation` is now a structured object
  (`{ authors, date, title?, publisher?, url? }`) instead of a plain string, and
  `related_publications[].citation` uses the same shape. `citation` is required unless a `doi` is
  provided.
- Relaxed the `unit` requirement from strict UDUNITS-2 to "preferably UDUNITS-2 or UCUM," allowing
  annotated units such as `{head}/km2`.
- **Breaking:** `doi` (and `related_publications[].doi`) must now be a bare DOI (e.g.
  `10.7910/DVN/SWPENT`); URL forms like `https://doi.org/…` are rejected.
- `spatial.bbox` now also accepts a single box `[west, south, east, north]`, not only an array of
  boxes.

### Added

- Date fields document the expected format via descriptions and examples (`YYYY-MM-DD` or RFC 3339
  date-time).
- Field `description`s (and a few `examples`) added across the core schema and all extensions for
  in-editor hints; `media_type` suggests common values.

## \[0.0.2] - 2026-06-22 \[YANKED]

> Published as a pre-release, then withdrawn due to a bug/typo that published the schemas to the
> wrong path, so the versioned schema URLs returned 404. Superseded by 0.1.0.

### Changed

- Restructured the schema into a small `core` plus opt-in extensions (`cdh`, `climate`, `datacube`,
  `classification`, `agriculture`). Records declare the extensions they use and validate against a
  composed profile; fields from undeclared extensions are rejected.
- `resource_type` now uses schema.org types instead of COAR.

### Added

- `href_template` on `data[]` entries, to expand one entry into many items.
- Crop and livestock roots (and GLW4 crops) in the commodity vocabulary.

### Removed

- `encoding` field.
- `climate.hazards` field and its vocabulary.
- `themes` from the authoring spec (it is encoder output only).

## [0.0.1] - 2026-06-03

### Added

- Initial prototype of the core metadata specification, controlled vocabularies, and supporting
  build scripts.

[Unreleased]: https://github.com/CGIAR-Climate-Data-Hub/cdh-metadata-standard/compare/v0.5.0...HEAD
[0.5.0]: https://github.com/CGIAR-Climate-Data-Hub/cdh-metadata-standard/compare/v0.4.1...v0.5.0
[0.4.1]: https://github.com/CGIAR-Climate-Data-Hub/cdh-metadata-standard/compare/v0.4.0...v0.4.1
[0.4.0]: https://github.com/CGIAR-Climate-Data-Hub/cdh-metadata-standard/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/CGIAR-Climate-Data-Hub/cdh-metadata-standard/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/CGIAR-Climate-Data-Hub/cdh-metadata-standard/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/CGIAR-Climate-Data-Hub/cdh-metadata-standard/compare/v0.0.1...v0.1.0
[0.0.1]: https://github.com/CGIAR-Climate-Data-Hub/cdh-metadata-standard/releases/tag/v0.0.1
