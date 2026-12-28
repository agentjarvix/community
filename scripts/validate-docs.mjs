import { createHash } from 'node:crypto';
import { lstat, readFile, readdir, realpath } from 'node:fs/promises';
import { dirname, extname, join, normalize, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';

const supportedLocales = Object.freeze(['en', 'pt', 'es']);
const expectedLanguageTags = new Map([
    ['en', 'en'],
    ['pt', 'pt-BR'],
    ['es', 'es']
]);
const documentKinds = new Set([
    'landing',
    'tutorial',
    'guide',
    'reference',
    'release-index',
    'release-note'
]);
const documentStatuses = new Set(['published', 'archived']);
const documentAvailabilities = new Set(['available', 'coming-soon']);
const maximumMarkdownBytes = 256 * 1024;

function fail(message)
{
    throw new Error(`[JARVIX_DOCS_INVALID] ${message}`);
}

function assert(condition, message)
{
    if (!condition)
    {
        fail(message);
    }
}

function sha256(value)
{
    return createHash('sha256').update(value).digest('hex');
}

function ensureUnique(values, label)
{
    assert(new Set(values).size === values.length, `${label} must be unique.`);
}

function canonicalDocumentationUrl(locale, document)
{
    return `https://agentjarvix.com/${locale}/docs/${document.slug ? `${document.slug}/` : ''}`;
}

function parseMarkdown(source, sourcePath)
{
    assert(source.startsWith('---\n'), `${sourcePath} must start with YAML frontmatter.`);
    const closingDelimiter = source.indexOf('\n---\n', 4);
    assert(closingDelimiter !== -1, `${sourcePath} has unterminated YAML frontmatter.`);
    const frontmatter = parseYaml(source.slice(4, closingDelimiter));
    const body = source.slice(closingDelimiter + 5).replace(/^\n+/, '');
    assert(
        frontmatter && typeof frontmatter === 'object' && !Array.isArray(frontmatter),
        `${sourcePath} frontmatter must be an object.`
    );
    assert(body.startsWith('# '), `${sourcePath} must start its body with exactly one level-one heading.`);
    const levelOneHeadings = contentWithoutCode(body).match(/^#\s+.+$/gm) ?? [];
    assert(levelOneHeadings.length === 1, `${sourcePath} must contain exactly one level-one heading.`);
    return { frontmatter, body };
}

function contentWithoutCode(markdown)
{
    return markdown
        .replace(/```[\s\S]*?```/g, '')
        .replace(/~~~[\s\S]*?~~~/g, '')
        .replace(/`[^`\n]*`/g, '');
}

function headingSlug(value)
{
    return value
        .toLocaleLowerCase()
        .trim()
        .replace(/[`*_~]/g, '')
        .replace(/[^\p{Letter}\p{Number}\s-]/gu, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-');
}

function extractHeadingIds(markdown)
{
    const seen = new Map();
    const headingIds = new Set();
    for (const match of contentWithoutCode(markdown).matchAll(/^#{1,6}\s+(.+)$/gm))
    {
        const title = match[1].replace(/\[([^\]]+)]\([^)]*\)/g, '$1').replace(/[*_`]/g, '').trim();
        const baseSlug = headingSlug(title);
        const duplicateCount = seen.get(baseSlug) ?? 0;
        seen.set(baseSlug, duplicateCount + 1);
        headingIds.add(duplicateCount === 0 ? baseSlug : `${baseSlug}-${duplicateCount}`);
    }
    return headingIds;
}

function validateSafeMarkdown(markdown, sourcePath)
{
    const prose = contentWithoutCode(markdown).replace(/<https?:\/\/[^>\s]+>/g, '');
    const forbiddenSyntaxPatterns = [
        [/^\s*(?:import|export)\s/m, 'JavaScript imports or exports'],
        [/<\/?[A-Za-z][^>]*>/, 'raw HTML or JSX'],
        [/<!--/, 'HTML comments'],
        [/\{[^\n{}]*\}/, 'MDX expressions'],
        [/\bon[A-Z]?[a-z]+\s*=/, 'event handler attributes']
    ];
    for (const [pattern, label] of forbiddenSyntaxPatterns)
    {
        assert(!pattern.test(prose), `${sourcePath} contains forbidden ${label}.`);
    }

    const privateContentPatterns = [
        [/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/, 'private key material'],
        [/\bgh[pousr]_[A-Za-z0-9]{20,}\b/, 'GitHub credential'],
        [/\bsk-[A-Za-z0-9_-]{20,}\b/, 'secret token'],
        [/\bAIza[0-9A-Za-z_-]{30,}\b/, 'Google credential'],
        [/(?:^|\s)\/Users\/[^/\s]+/, 'personal macOS path'],
        [/(?:^|\s)\/home\/[^/\s]+/, 'personal Linux path'],
        [/\b[A-Za-z]:\\Users\\[^\\\s]+/, 'personal Windows path']
    ];
    for (const [pattern, label] of privateContentPatterns)
    {
        assert(!pattern.test(markdown), `${sourcePath} contains prohibited ${label}.`);
    }

    const editorialPatterns = [
        [/\bjarvix-envoy\b/iu, 'legacy Envoy repository name'],
        [/\bJarvix Envoy\b/iu, 'legacy Envoy product name'],
        [/\bENVOY_[A-Z0-9_]+\b/u, 'legacy ENVOY_* setting name'],
        [/\bx-envoy-[a-z0-9-]+\b/iu, 'legacy x-envoy-* header name'],
        [/@agentjarvix\/envoy\b/iu, 'legacy @agentjarvix/envoy package name']
    ];
    for (const [pattern, label] of editorialPatterns)
    {
        assert(!pattern.test(markdown), `${sourcePath} contains ${label}. Use approved Jarvix Runtime names.`);
    }

    const runtimeOpenSourcePatterns = [
        [
            /\b(?:jarvix\s+runtime|runtime|docker\s+image|imagem\s+docker|imagen\s+docker)\b[^.!?\n]{0,40}\b(?:is|é|es)\s+(?:open[- ]source|código aberto|código abierto)\b/iu,
            'open-source claim for Jarvix Runtime or its Docker image'
        ],
        [
            /\b(?:open[- ]source|código aberto|código abierto)\s+(?:jarvix\s+runtime|runtime|docker\s+image|imagem\s+docker|imagen\s+docker)\b/iu,
            'open-source claim for Jarvix Runtime or its Docker image'
        ]
    ];
    for (const [pattern, label] of runtimeOpenSourcePatterns)
    {
        assert(!pattern.test(prose), `${sourcePath} contains prohibited ${label}.`);
    }
}

function validateMarkdownImages(markdown, sourcePath)
{
    for (const match of markdown.matchAll(/!\[([^\]]*)]\(([^)\s]+)(?:\s+"[^"]*")?\)/g))
    {
        const alternativeText = match[1].trim();
        const source = match[2];
        assert(alternativeText.length > 0, `${sourcePath} contains an image without alternative text.`);

        let sourceUrl;
        try
        {
            sourceUrl = new URL(source);
        }
        catch
        {
            fail(`${sourcePath} contains an image outside the approved canonical media origin: ${source}`);
        }
        assert(
            sourceUrl.protocol === 'https:' && sourceUrl.hostname === 'agentjarvix.com',
            `${sourcePath} contains an image outside the approved canonical media origin: ${source}`
        );
    }
}

async function listMarkdownFiles(directory)
{
    const result = [];
    async function visit(currentDirectory)
    {
        for (const entry of await readdir(currentDirectory, { withFileTypes: true }))
        {
            const entryPath = join(currentDirectory, entry.name);
            assert(!entry.isSymbolicLink(), `Symbolic links are not accepted: ${entryPath}`);
            if (entry.isDirectory())
            {
                await visit(entryPath);
            }
            else
            {
                assert(extname(entry.name) === '.md', `Unexpected file in locale tree: ${entryPath}`);
                result.push(normalize(entryPath));
            }
        }
    }
    await visit(directory);
    return result.sort();
}

async function documentationTreeDigest(directory)
{
    const entries = [];
    async function visit(currentDirectory)
    {
        for (const entry of await readdir(currentDirectory, { withFileTypes: true }))
        {
            const entryPath = join(currentDirectory, entry.name);
            assert(!entry.isSymbolicLink(), `Symbolic links are not accepted: ${entryPath}`);
            if (entry.isDirectory())
            {
                await visit(entryPath);
            }
            else
            {
                entries.push(entryPath);
            }
        }
    }
    await visit(directory);
    const digest = createHash('sha256');
    for (const entryPath of entries.sort())
    {
        digest.update(relative(directory, entryPath).split(sep).join('/'));
        digest.update('\0');
        digest.update(await readFile(entryPath));
        digest.update('\0');
    }
    return digest.digest('hex');
}

function compareSemverDescending(left, right)
{
    const leftParts = left.split('.').map(Number);
    const rightParts = right.split('.').map(Number);
    for (let index = 0; index < 3; index += 1)
    {
        if (leftParts[index] !== rightParts[index])
        {
            return rightParts[index] - leftParts[index];
        }
    }
    return 0;
}

function validateCatalog(catalog)
{
    assert(catalog?.schemaVersion === 1, 'catalog.yaml must use schemaVersion 1.');
    assert(catalog.sourceRepository === 'agentjarvix/community', 'catalog.yaml has an invalid sourceRepository.');
    assert(/^docs-\d{4}-\d{2}-\d{2}\.\d+$/.test(catalog.releaseId), 'catalog.yaml has an invalid releaseId.');
    assert(
        catalog.previousReleaseId === null || /^docs-\d{4}-\d{2}-\d{2}\.\d+$/.test(catalog.previousReleaseId),
        'catalog.yaml has an invalid previousReleaseId.'
    );
    assert(Array.isArray(catalog.locales), 'catalog.yaml locales must be an array.');
    assert(
        catalog.locales.map((locale) => locale.slug).join(',') === supportedLocales.join(','),
        'Catalog locales must use the supported order exactly (en, pt, es).'
    );
    for (const locale of catalog.locales)
    {
        assert(
            locale.languageTag === expectedLanguageTags.get(locale.slug),
            `Locale ${locale.slug} must use languageTag ${expectedLanguageTags.get(locale.slug)}.`
        );
        assert(typeof locale.label === 'string' && locale.label.length > 0, `Locale ${locale.slug} needs a label.`);
    }

    assert(Array.isArray(catalog.documents) && catalog.documents.length > 0, 'catalog.yaml needs documents.');
    assert(Array.isArray(catalog.navigation), 'catalog.yaml navigation must be an array.');

    ensureUnique(catalog.documents.map((document) => document.id), 'Document IDs');
    ensureUnique(catalog.documents.map((document) => document.slug), 'Document slugs');
    ensureUnique(catalog.documents.map((document) => document.path), 'Document paths');
    ensureUnique(catalog.navigation.map((section) => section.id), 'Navigation section IDs');
    ensureUnique(catalog.navigation.flatMap((section) => section.documents ?? []), 'Navigation document IDs');

    const documentIds = new Set(catalog.documents.map((document) => document.id));
    for (const section of catalog.navigation)
    {
        assert(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(section.id), 'Navigation section IDs must be stable kebab-case identifiers.');
        assert(
            section.labels && typeof section.labels === 'object' && !Array.isArray(section.labels),
            `Navigation section ${section.id} must define localized labels.`
        );
        const labelKeys = Object.keys(section.labels).sort();
        const expectedLabelKeys = [...supportedLocales].sort();
        assert(
            labelKeys.join(',') === expectedLabelKeys.join(','),
            `Navigation section ${section.id} labels must match supported locales (${supportedLocales.join(', ')}).`
        );
        for (const localeSlug of supportedLocales)
        {
            const label = section.labels[localeSlug];
            assert(
                typeof label === 'string' && label.trim().length > 0 && label.length <= 80,
                `Navigation section ${section.id} has an invalid ${localeSlug} label.`
            );
        }
        assert(Array.isArray(section.documents) && section.documents.length > 0, `Navigation section ${section.id} must contain documents.`);
        for (const documentId of section.documents)
        {
            assert(documentIds.has(documentId), `Navigation references unknown document ${documentId}.`);
        }
    }

    for (const document of catalog.documents)
    {
        assert(/^[a-z0-9]+(?:[.-][a-z0-9]+)*$/.test(document.id), `Invalid document ID ${document.id}.`);
        assert(documentKinds.has(document.kind), `Invalid kind for ${document.id}.`);
        assert(
            typeof document.slug === 'string' &&
            (/^(?:[a-z0-9]+(?:-[a-z0-9]+)*)(?:\/[a-z0-9]+(?:[.-][a-z0-9]+)*)*$/.test(document.slug) || document.slug === ''),
            `Invalid slug for ${document.id}.`
        );
        assert(/^[a-z0-9]+(?:[./-][a-z0-9]+)*\.md$/.test(document.path), `Invalid path for ${document.id}.`);
        assert(documentStatuses.has(document.status), `Invalid publication status for ${document.id}.`);
        assert(documentAvailabilities.has(document.availability), `Invalid availability for ${document.id}.`);
        assert(document.owner === 'Jarvix', `Invalid owner for ${document.id}.`);
        assert(typeof document.searchable === 'boolean', `Invalid searchable policy for ${document.id}.`);
        assert(typeof document.agentReadable === 'boolean', `Invalid agentReadable policy for ${document.id}.`);
        assert(document.translationStatus === 'complete', `Invalid translationStatus for ${document.id}.`);

        const releaseFields = ['version', 'publishedAt', 'prerelease', 'sourceUrl', 'sourceBodySha256'];
        const completeRelease = releaseFields.every((field) => document[field] !== undefined);
        if (document.kind === 'release-note')
        {
            assert(completeRelease, `Release note ${document.id} requires complete release metadata.`);
            assert(/^\d+\.\d+\.\d+$/.test(document.version), `Release note ${document.id} has an invalid version.`);
            assert(!Number.isNaN(Date.parse(document.publishedAt)), `Release note ${document.id} has an invalid publishedAt.`);
            assert(typeof document.prerelease === 'boolean', `Release note ${document.id} has an invalid prerelease flag.`);
            assert(
                typeof document.sourceUrl === 'string' && document.sourceUrl.startsWith('https://github.com/agentjarvix/'),
                `Release note ${document.id} has an invalid sourceUrl.`
            );
            assert(/^[a-f0-9]{64}$/.test(document.sourceBodySha256), `Release note ${document.id} has an invalid source hash.`);
        }
        else
        {
            assert(
                releaseFields.every((field) => document[field] === undefined),
                `Only release notes may contain release metadata: ${document.id}.`
            );
        }
    }

    const releaseVersions = catalog.documents
        .filter((document) => document.kind === 'release-note')
        .map((document) => document.version);
    if (releaseVersions.length > 0)
    {
        assert(
            releaseVersions.join(',') === [...releaseVersions].sort(compareSemverDescending).join(','),
            'Release notes must be ordered by descending semantic version.'
        );
        if (catalog.currentProductVersion !== undefined)
        {
            assert(/^\d+\.\d+\.\d+$/.test(catalog.currentProductVersion), 'catalog.yaml has an invalid currentProductVersion.');
            assert(
                releaseVersions[0] === catalog.currentProductVersion,
                'The newest release note must match currentProductVersion.'
            );
        }
    }
}

function validateRelativeLinks(page, pagesByPath)
{
    for (const match of page.body.matchAll(/!?\[[^\]]*]\(([^)\s]+)(?:\s+"[^"]*")?\)/g))
    {
        const href = match[1];
        if (/^(?:https?:|mailto:)/.test(href))
        {
            continue;
        }
        const [relativeTarget, rawFragment] = href.split('#', 2);
        const target = relativeTarget ? normalize(join(dirname(page.path), relativeTarget)) : page.path;
        const targetPage = pagesByPath.get(target);
        assert(targetPage, `${page.path} links to missing document ${href}.`);
        if (rawFragment)
        {
            let fragment;
            try
            {
                fragment = decodeURIComponent(rawFragment);
            }
            catch
            {
                fail(`${page.path} contains an invalid encoded anchor in ${href}.`);
            }
            assert(targetPage.headingIds.has(fragment), `${page.path} links to missing anchor #${fragment} in ${target}.`);
        }
    }
}

export async function validateDocumentation(sourceDirectory)
{
    const unresolvedRoot = resolve(sourceDirectory);
    const rootState = await lstat(unresolvedRoot).catch(() => undefined);
    assert(rootState?.isDirectory() && !rootState.isSymbolicLink(), 'Documentation source must be a real directory.');
    const root = await realpath(unresolvedRoot);
    const catalogPath = join(root, 'catalog.yaml');
    const catalogState = await lstat(catalogPath).catch(() => undefined);
    assert(catalogState?.isFile() && !catalogState.isSymbolicLink(), 'catalog.yaml must be a regular file.');
    const catalog = parseYaml(await readFile(catalogPath, 'utf8'));
    validateCatalog(catalog);

    const pages = [];
    for (const locale of catalog.locales)
    {
        const localeDirectory = join(root, locale.slug);
        const localeState = await lstat(localeDirectory).catch(() => undefined);
        assert(localeState?.isDirectory() && !localeState.isSymbolicLink(), `Missing locale directory ${locale.slug}.`);

        const expectedPaths = new Set(catalog.documents.map((document) => normalize(join(localeDirectory, document.path))));
        const actualPaths = await listMarkdownFiles(localeDirectory);
        assert(
            actualPaths.length === expectedPaths.size,
            `Locale ${locale.slug} must contain exactly ${expectedPaths.size} cataloged Markdown files.`
        );
        for (const actualPath of actualPaths)
        {
            assert(
                expectedPaths.has(actualPath),
                `Locale ${locale.slug} contains uncataloged page ${relative(localeDirectory, actualPath)}.`
            );
        }

        for (const document of catalog.documents)
        {
            const filePath = normalize(join(localeDirectory, document.path));
            const fileState = await lstat(filePath).catch(() => undefined);
            assert(fileState?.isFile(), `Missing ${locale.slug} translation for ${document.id}.`);
            assert(fileState.size <= maximumMarkdownBytes, `${filePath} exceeds ${maximumMarkdownBytes} bytes.`);

            const source = await readFile(filePath, 'utf8');
            validateSafeMarkdown(source, filePath);
            validateMarkdownImages(source, filePath);
            const { frontmatter, body } = parseMarkdown(source, filePath);

            const allowedFrontmatterFields = [
                'canonicalUrl',
                'description',
                'id',
                'kind',
                'lastReviewedAt',
                'title',
                ...(document.kind === 'release-note' ? ['version'] : [])
            ].sort();
            assert(
                Object.keys(frontmatter).sort().join(',') === allowedFrontmatterFields.join(','),
                `${filePath} has unsupported or missing frontmatter fields.`
            );
            assert(frontmatter.id === document.id, `${filePath} does not match catalog ID ${document.id}.`);
            assert(frontmatter.kind === document.kind, `${filePath} does not match catalog kind ${document.kind}.`);
            assert(
                typeof frontmatter.title === 'string' && frontmatter.title.length > 0 && frontmatter.title.length <= 100,
                `${filePath} has an invalid title.`
            );
            assert(
                typeof frontmatter.description === 'string' && frontmatter.description.length > 0 && frontmatter.description.length <= 220,
                `${filePath} has an invalid description.`
            );
            assert(/^\d{4}-\d{2}-\d{2}$/.test(String(frontmatter.lastReviewedAt)), `${filePath} has an invalid lastReviewedAt.`);
            assert(
                frontmatter.canonicalUrl === canonicalDocumentationUrl(locale.slug, document),
                `${filePath} has an invalid canonicalUrl.`
            );
            assert(
                document.kind === 'release-note'
                    ? frontmatter.version === document.version
                    : frontmatter.version === undefined,
                `${filePath} has an invalid version.`
            );
            if (locale.slug === 'en' && document.kind === 'release-note')
            {
                assert(
                    sha256(body) === document.sourceBodySha256,
                    `${filePath} no longer matches the immutable release body hash.`
                );
            }
            pages.push({ path: filePath, body, headingIds: extractHeadingIds(body) });
        }
    }

    const pagesByPath = new Map(pages.map((page) => [page.path, page]));
    for (const page of pages)
    {
        validateRelativeLinks(page, pagesByPath);
    }

    return {
        locales: catalog.locales.length,
        pages: pages.length,
        releases: catalog.documents.filter((document) => document.kind === 'release-note').length
    };
}

export async function validateDocumentationReleaseTransition(baseSourceDirectory, proposedSourceDirectory)
{
    const baseDirectory = await realpath(resolve(baseSourceDirectory));
    const proposedDirectory = await realpath(resolve(proposedSourceDirectory));
    if (await documentationTreeDigest(baseDirectory) === await documentationTreeDigest(proposedDirectory))
    {
        return;
    }
    const baseCatalog = parseYaml(await readFile(join(baseDirectory, 'catalog.yaml'), 'utf8'));
    const proposedCatalog = parseYaml(await readFile(join(proposedDirectory, 'catalog.yaml'), 'utf8'));
    assert(proposedCatalog.releaseId !== baseCatalog.releaseId, 'A documentation content change must use a new releaseId.');
    assert(
        proposedCatalog.previousReleaseId === baseCatalog.releaseId,
        `Documentation release ${proposedCatalog.releaseId} must name ${baseCatalog.releaseId} as previousReleaseId.`
    );
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url)))
{
    const sourceArgumentIndex = process.argv.indexOf('--source');
    const sourceDirectory = sourceArgumentIndex === -1 ? resolve('docs') : process.argv[sourceArgumentIndex + 1];
    assert(sourceDirectory, '--source requires a directory.');
    const result = await validateDocumentation(sourceDirectory);

    const baseSourceArgumentIndex = process.argv.indexOf('--base-source');
    if (baseSourceArgumentIndex !== -1)
    {
        const baseSourceDirectory = process.argv[baseSourceArgumentIndex + 1];
        assert(baseSourceDirectory, '--base-source requires a directory.');
        await validateDocumentationReleaseTransition(baseSourceDirectory, sourceDirectory);
    }

    process.stdout.write(`Validated ${result.pages} pages across ${result.locales} locales and ${result.releases} releases.\n`);
}
