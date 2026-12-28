import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { parse as parseYaml, stringify as stringifyYaml } from 'yaml';
import { validateDocumentation, validateDocumentationReleaseTransition } from './validate-docs.mjs';

async function withCorpus(callback, originalDirectory = resolve('docs'))
{
    const temporaryDirectory = await mkdtemp(join(tmpdir(), 'jarvix-community-docs-test-'));
    const sourceDirectory = join(temporaryDirectory, 'docs');
    try
    {
        await cp(originalDirectory, sourceDirectory, { recursive: true });
        return await callback(sourceDirectory);
    }
    finally
    {
        await rm(temporaryDirectory, { recursive: true, force: true });
    }
}

async function advanceRelease(sourceDirectory, baseSourceDirectory = resolve('docs'))
{
    const catalogPath = join(sourceDirectory, 'catalog.yaml');
    const catalog = parseYaml(await readFile(catalogPath, 'utf8'));
    const baseCatalog = parseYaml(await readFile(join(baseSourceDirectory, 'catalog.yaml'), 'utf8'));
    catalog.releaseId = baseCatalog.releaseId.replace(/\d+$/, (sequence) => String(Number(sequence) + 1));
    catalog.previousReleaseId = baseCatalog.releaseId;
    await writeFile(catalogPath, stringifyYaml(catalog));
}

test('validates the documentation corpus across en, pt, and es', async () =>
{
    const result = await validateDocumentation(resolve('docs'));
    assert.deepEqual(result, { locales: 3, pages: 48, releases: 0 });
});

test('rejects raw HTML, JSX, or MDX expressions', async () =>
{
    await withCorpus(async (sourceDirectory) =>
    {
        const pagePath = join(sourceDirectory, 'es', 'index.md');
        const original = await readFile(pagePath, 'utf8');

        await writeFile(pagePath, `${original}\n<script>alert(1)</script>\n`);
        await assert.rejects(validateDocumentation(sourceDirectory), /forbidden raw HTML or JSX/);

        await writeFile(pagePath, `${original}\n{props.secret}\n`);
        await assert.rejects(validateDocumentation(sourceDirectory), /forbidden MDX expressions/);
    });
});

test('rejects personal local paths and credential-shaped tokens', async () =>
{
    await withCorpus(async (sourceDirectory) =>
    {
        const pagePath = join(sourceDirectory, 'pt', 'index.md');
        const original = await readFile(pagePath, 'utf8');

        await writeFile(pagePath, `${original}\nCaminho: /Users/private/jarvix\n`);
        await assert.rejects(validateDocumentation(sourceDirectory), /prohibited personal macOS path/);

        await writeFile(pagePath, `${original}\nToken: ghp_1234567890abcdefghij123456\n`);
        await assert.rejects(validateDocumentation(sourceDirectory), /prohibited GitHub credential/);
    });
});

test('rejects legacy Envoy identifiers and open-source claims for Jarvix Runtime', async () =>
{
    await withCorpus(async (sourceDirectory) =>
    {
        const pagePath = join(sourceDirectory, 'en', 'index.md');
        const original = await readFile(pagePath, 'utf8');

        await writeFile(pagePath, `${original}\nSee jarvix-envoy for details.\n`);
        await assert.rejects(validateDocumentation(sourceDirectory), /legacy Envoy repository name/);

        await writeFile(pagePath, `${original}\nSet ENVOY_API_KEY before booting.\n`);
        await assert.rejects(validateDocumentation(sourceDirectory), /legacy ENVOY_\* setting name/);

        await writeFile(pagePath, `${original}\nThe Docker image is open source.\n`);
        await assert.rejects(validateDocumentation(sourceDirectory), /open-source claim for Jarvix Runtime/);
    });
});

test('rejects invalid canonical URLs including missing trailing slash or wrong locale', async () =>
{
    await withCorpus(async (sourceDirectory) =>
    {
        const pagePath = join(sourceDirectory, 'pt', 'index.md');
        const original = await readFile(pagePath, 'utf8');

        await writeFile(
            pagePath,
            original.replace('canonicalUrl: https://agentjarvix.com/pt/docs/', 'canonicalUrl: https://agentjarvix.com/pt/docs')
        );
        await assert.rejects(validateDocumentation(sourceDirectory), /invalid canonicalUrl/);

        await writeFile(
            pagePath,
            original.replace('canonicalUrl: https://agentjarvix.com/pt/docs/', 'canonicalUrl: https://agentjarvix.com/pt-br/docs/')
        );
        await assert.rejects(validateDocumentation(sourceDirectory), /invalid canonicalUrl/);
    });
});

test('rejects unsupported frontmatter fields', async () =>
{
    await withCorpus(async (sourceDirectory) =>
    {
        const pagePath = join(sourceDirectory, 'en', 'index.md');
        const original = await readFile(pagePath, 'utf8');
        await writeFile(pagePath, original.replace('lastReviewedAt:', 'draftNote: internal\nlastReviewedAt:'));
        await assert.rejects(validateDocumentation(sourceDirectory), /unsupported or missing frontmatter fields/);
    });
});

test('rejects missing locale translations and uncataloged files', async () =>
{
    await withCorpus(async (sourceDirectory) =>
    {
        await rm(join(sourceDirectory, 'es', 'index.md'));
        await assert.rejects(validateDocumentation(sourceDirectory), /must contain exactly 16 cataloged Markdown files/);
    });

    await withCorpus(async (sourceDirectory) =>
    {
        await writeFile(join(sourceDirectory, 'en', 'extra.md'), '# Extra\n');
        await assert.rejects(validateDocumentation(sourceDirectory), /must contain exactly 16 cataloged Markdown files/);
    });
});

test('validates relative document links and Unicode heading anchors', async () =>
{
    await withCorpus(async (sourceDirectory) =>
    {
        const pagePath = join(sourceDirectory, 'pt', 'index.md');
        const original = await readFile(pagePath, 'utf8');

        await writeFile(pagePath, `${original}\nVeja [A família Jarvix](#a-família-jarvix).\n`);
        await assert.doesNotReject(validateDocumentation(sourceDirectory));

        await writeFile(pagePath, `${original}\nVeja [Seção ausente](#secao-inexistente).\n`);
        await assert.rejects(validateDocumentation(sourceDirectory), /links to missing anchor #secao-inexistente/);

        await writeFile(pagePath, `${original}\nVeja [Guia](./nao-existe.md).\n`);
        await assert.rejects(validateDocumentation(sourceDirectory), /links to missing document \.\/nao-existe\.md/);
    });
});

test('requires image alt text and canonical agentjarvix.com origin', async () =>
{
    await withCorpus(async (sourceDirectory) =>
    {
        const pagePath = join(sourceDirectory, 'en', 'index.md');
        const original = await readFile(pagePath, 'utf8');

        await writeFile(pagePath, `${original}\n![](https://agentjarvix.com/og.jpg)\n`);
        await assert.rejects(validateDocumentation(sourceDirectory), /image without alternative text/);

        await writeFile(pagePath, `${original}\n![Diagram](https://tracking.example/diagram.png)\n`);
        await assert.rejects(validateDocumentation(sourceDirectory), /outside the approved canonical media origin/);

        await writeFile(pagePath, `${original}\n![Architecture overview](https://agentjarvix.com/docs/overview.png)\n`);
        await assert.doesNotReject(validateDocumentation(sourceDirectory));
    });
});

test('requires localized labels on navigation sections', async () =>
{
    await withCorpus(async (sourceDirectory) =>
    {
        const catalogPath = join(sourceDirectory, 'catalog.yaml');
        const catalog = parseYaml(await readFile(catalogPath, 'utf8'));
        catalog.navigation = [
            {
                id: 'start',
                labels: { en: 'Get started', pt: 'Começar', es: 'Empezar' },
                documents: ['docs-home']
            }
        ];
        await writeFile(catalogPath, stringifyYaml(catalog));
        await assert.doesNotReject(validateDocumentation(sourceDirectory));

        catalog.navigation[0].labels = { en: 'Get started', pt: 'Começar' };
        await writeFile(catalogPath, stringifyYaml(catalog));
        await assert.rejects(validateDocumentation(sourceDirectory), /labels must match supported locales/);

        catalog.navigation[0].labels = { en: 'Get started', pt: '   ', es: 'Empezar' };
        await writeFile(catalogPath, stringifyYaml(catalog));
        await assert.rejects(validateDocumentation(sourceDirectory), /invalid pt label/);
    });
});

test('requires content changes to advance releaseId chained to previousReleaseId', async () =>
{
    await withCorpus(async (proposedSourceDirectory) =>
    {
        const pagePath = join(proposedSourceDirectory, 'en', 'index.md');
        await writeFile(pagePath, `${await readFile(pagePath, 'utf8')}\n`);
        await assert.rejects(
            validateDocumentationReleaseTransition(resolve('docs'), proposedSourceDirectory),
            /must use a new releaseId/
        );

        await advanceRelease(proposedSourceDirectory);
        await assert.doesNotReject(
            validateDocumentationReleaseTransition(resolve('docs'), proposedSourceDirectory)
        );
    });
});
