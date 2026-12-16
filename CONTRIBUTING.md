# Contributing

Thanks for your interest in contributing to the CGIAR CDH metadata standard. This project is still
pre-1.0 and breaking changes to the schema and controlled vocabularies are expected.

## Reporting issues

Please open an issue for bugs, unclear specifications, or proposed additions to the schema or
controlled vocabularies. Include:

- a short description of the problem or proposal,
- the affected schema, vocabulary, or document, and
- an example (input data, expected vs. actual behaviour) where relevant.

## Development setup

```sh
git clone https://github.com/CGIAR-Climate-Data-Hub/metadata.git
cd metadata
npm install
```

Useful scripts:

- `npm test`: formatting, markdown lint, and everything in `npm run check`.
- `npm run check`: schemas, vocabularies, bundled profile, STAC examples, YAML, negative fixtures,
  the JSON-LD context, and the namespace and vocabulary pages.
- `npm run format`: format Markdown, JSON, and YAML.
- `npm run format-examples`: format the STAC examples, which prettier leaves alone.

This repository also uses [prek](https://prek.j178.dev/) for the hooks in `.pre-commit-config.yaml`.
Install it once:

```sh
prek install
```

Hooks run on `git commit`. To run them manually:

```sh
prek run --all-files
```

## Making changes

- Create a branch off `main` for your change.
- Keep each pull request focused on a single logical change.
- Use [Conventional Commits](https://www.conventionalcommits.org/) for commit messages (e.g.
  `feat:`, `fix:`, `docs:`, `style:`, `chore:`).
- Add an entry under `## [Unreleased]` in `CHANGELOG.md` describing the change.
- Run `npm test` before opening a pull request.

## Schema and vocabulary changes

Changes to the schema or controlled vocabularies should explain the rationale in the pull request
description. While the project is pre-1.0, breaking schema changes are allowed but will bump the
minor version.

A new or renamed field, or a new coded value, also goes in the JSON-LD context
(`spec/encodings/rdf/context.jsonld`); see
[application profile, section 4](spec/application-profile.md#4-changing-a-field). `npm test` fails
until it does.

## License

By contributing, you agree that your contributions will be licensed under the terms of the project's
[LICENSE](LICENSE).
