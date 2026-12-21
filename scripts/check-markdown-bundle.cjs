const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {build} = require('esbuild');

const pkg = require('../package.json');
const root = path.resolve(__dirname, '..');
const entries = Object.entries(pkg.exports)
    .filter(
        ([key, target]) =>
            target.import?.default?.startsWith('./build/esm/') &&
            !['./MarkdownRenderer', './markdown/diplodoc'].includes(key),
    )
    .map(([key]) => pkg.name + key.slice(1));

const forbidden =
    /@diplodoc\/|node_modules\/(?:markdown-it|mermaid|remend)\/|\/(?:MarkdownRenderer|withDefaultMarkdown|diplodocRuntime|useMarkdownTransform|useDiplodocRuntime|useMermaid)(?:\/|\.js)|\/markdown\/diplodoc\/|yfm\.js/;

async function check(mode) {
    const condition = mode === 'esm' ? 'import' : 'require';
    const adapter = pkg.exports['./markdown/diplodoc'][condition];
    for (const file of [adapter.types, adapter.default]) {
        assert(fs.existsSync(path.resolve(root, file)), 'Missing adapter file ' + file);
    }
    // Resolve the package's own export map. Keep browser resolution strict, without Node shims.
    assert(entries.includes(pkg.name), 'Missing package root');
    const imports = entries.map((entry, index) =>
        mode === 'esm'
            ? 'import * as mod' + index + " from '" + entry + "';"
            : 'const mod' + index + " = require('" + entry + "');",
    );
    const result = await build({
        stdin: {
            contents: [
                ...imports,
                'globalThis.entries = [' + entries.map((_, i) => 'mod' + i).join(',') + '];',
            ].join('\n'),
            resolveDir: root,
        },
        bundle: true,
        platform: 'browser',
        format: 'esm',
        splitting: true,
        outdir: 'out',
        loader: {'.css': 'empty', '.svg': 'dataurl'},
        metafile: true,
        write: false,
        logLevel: 'silent',
    });
    const inputs = Object.keys(result.metafile.inputs);
    assert(
        inputs.some((file) => file.endsWith('build/' + mode + '/index.js')),
        mode + ' root not resolved',
    );
    // The transcript exporter uses the marked lexer independently of rendering.
    for (const file of inputs) {
        if (file.startsWith('build/')) {
            for (const edge of result.metafile.inputs[file].imports) {
                if (edge.path.includes('node_modules/marked/')) {
                    assert(
                        file.endsWith('/utils/chatMarkdown.js'),
                        'Unexpected marked import in ' + file,
                    );
                }
            }
        }
        assert.doesNotMatch(file, forbidden);
    }
    const chunks = result.outputFiles.filter((file) => file.path.endsWith('.js'));
    assert(chunks.length > 0);
    for (const chunk of chunks) {
        assert.doesNotMatch(
            chunk.text,
            forbidden,
            'Unexpected Markdown dependency in ' + chunk.path,
        );
    }
    console.log(mode, entries.length, 'client entries,', chunks.length, 'JS chunks checked');
}

(async () => {
    await check('esm');
    await check('cjs');
})().catch((error) => {
    console.error(error.message.slice(0, 1800));
    process.exitCode = 1;
});
