# Jarvix documentation tree

This directory is the canonical editorial source for the documentation published at
`https://agentjarvix.com/{locale}/docs/`. Product behavior is owned by the Jarvix Specifications; when documentation
and a Specification diverge, the Specification wins and the documentation is updated to match.

## Structure

- `catalog.yaml` — release identity, supported locales (`en`, `pt`, `es`), navigation sections (each with localized
  `labels` for `en`, `pt`, and `es`), and document metadata (including `availability: available | coming-soon`).
- `en/` — English (`languageTag: en`), served at `/en/docs/`.
- `pt/` — Brazilian Portuguese (`languageTag: pt-BR`), served at `/pt/docs/`.
- `es/` — Spanish (`languageTag: es`), served at `/es/docs/`.
- `LICENSE` — Creative Commons Attribution 4.0 International (`CC BY 4.0`) for documentation content.

Every document in `catalog.yaml` must exist in all three locale directories at the same relative `path`.

## Editorial rules

- **Plain Markdown only.** Every page under `docs/{locale}/` must be plain Markdown with validated YAML frontmatter.
  Do not add MDX, JSX, JavaScript imports/exports, scripts, raw HTML, HTML comments, or inline event handlers.
- **Locale parity.** Supported locale directories are `en`, `pt` (`pt-BR`), and `es`. Every document listed in
  `docs/catalog.yaml` must exist in all three locales at the same relative path and with the same `id` and `kind`.
  Missing translations fail validation; localized routes never fall back silently to English.
- **Approved naming.** Use `Jarvix` (and `Jarvix Runtime` in technical contexts), `jarvix-runtime`,
  `@agentjarvix/runtime`, `@agentjarvix/sdk`, `JARVIX_RUNTIME_*`, `x-jarvix-*`, and `com.agentjarvix`. Do not use
  legacy `Envoy` identifiers in public documentation.
- **Runtime licensing accuracy.** Jarvix Runtime is closed source. Never describe Jarvix Runtime as open source.
- **No customer names or sensitive data.** Use industry-based examples with fictional data. Never commit customer
  names, credentials, tokens, private keys, or personal local filesystem paths.
- **Availability badges.** Features or references that are not yet publicly available must either stay out of public
  docs or be marked `availability: coming-soon` in `docs/catalog.yaml` so readers are warned before copying examples.

## Frontmatter schema

Each Markdown document starts with YAML frontmatter containing only these fields:

- `id` — matches the document `id` in `catalog.yaml`.
- `title` — localized page title (1–100 characters).
- `description` — localized summary for search, SEO, and `llms.txt` (1–220 characters).
- `kind` — one of `landing`, `tutorial`, `guide`, `reference`, `release-index`, or `release-note`.
- `lastReviewedAt` — `YYYY-MM-DD` review date.
- `canonicalUrl` — exact canonical URL with trailing slash:
  - landing page (`slug: ""`): `https://agentjarvix.com/{locale}/docs/`
  - other pages: `https://agentjarvix.com/{locale}/docs/{slug}/`
- `version` — required only when `kind: release-note` (semantic version `MAJOR.MINOR.PATCH`).

The body must begin with a single level-one heading (`# ...`).

## Links and media

- Relative links between documents stay within the reader's locale and must resolve to an existing cataloged Markdown
  file (and valid heading anchor when `#fragment` is present).
- Images must include non-empty alternative text and use the approved `https://agentjarvix.com` origin.
- Neutral share links use `https://agentjarvix.com/docs/{slug}` (or `https://agentjarvix.com/docs` for the landing
  page); the website Worker negotiates `Accept-Language` with English as fallback.

## How the website consumes `docs/`

`agentjarvix/website` (static Astro on Cloudflare Workers) pins an exact reviewed commit of `agentjarvix/community` in
`docs-source.lock.json`. At build time, `prepare-docs.mjs` reads `docs/` at that commit and generates:

- localized static pages under `/en/docs/`, `/pt/docs/`, and `/es/docs/`;
- language-negotiated entry redirects for `/docs` and `/docs/{slug}`;
- machine-readable assets: `/llms.txt`, `/{locale}/docs/llms.txt`, `/{locale}/docs/llms-full.txt`,
  `/{locale}/docs/catalog.json`, and raw Markdown endpoints (`/{locale}/docs.md` and `/{locale}/docs/{slug}.md`).

## Releases and validation

Before opening a pull request that changes `docs/`:

1. Update all three locales (`en`, `pt`, `es`) together.
2. Advance `releaseId` (`docs-YYYY-MM-DD.N`) and set `previousReleaseId` to the current `releaseId` on `main` when
   shipping a documentation release.
3. Run local checks from the repository root (requires Node.js 24+ and pnpm 12):

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm docs:validate
pnpm test
```

The validator (`scripts/validate-docs.mjs`) rejects catalog inconsistencies, missing translations, uncataloged files,
unsafe Markdown (HTML, JSX, MDX expressions, imports/exports, event handlers), secrets, personal local paths, legacy
`Envoy` names, calling Jarvix Runtime open source, invalid canonical URLs, unapproved image origins, broken relative
links or heading anchors, and unchained release transitions.

## Licensing

- Documentation content under `docs/` is licensed under [CC BY 4.0](LICENSE).
- Validation scripts and repository tooling (`scripts/`, `package.json`, and `.github/workflows/documentation.yml`) are
  licensed under [Apache-2.0](../LICENSE).
- Jarvix trademarks and the closed-source Jarvix Runtime software are not covered by either license.
