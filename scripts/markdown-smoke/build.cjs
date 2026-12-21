const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const esbuild = require('esbuild');

async function bundle(dir) {
    for (const name of ['custom', 'editor', 'standalone']) {
        const result = await esbuild.build({
            absWorkingDir: dir,
            stdin: {
                contents: fs.readFileSync(path.join(__dirname, name + '.jsx'), 'utf8'),
                resolveDir: dir,
                loader: 'jsx',
            },
            jsx: 'automatic',
            platform: 'browser',
            bundle: true,
            metafile: true,
            define: {'process.env.NODE_ENV': '"production"'},
            outfile: path.resolve('.tmp/markdown-smoke', name + '.js'),
            loader: {'.svg': 'dataurl', '.woff': 'dataurl', '.woff2': 'dataurl'},
            // Match the Storybook fallbacks only for the two explicit Diplodoc consumers.
            plugins:
                name === 'custom'
                    ? []
                    : [
                          {
                              name: 'diplodoc-browser',
                              setup(build) {
                                  build.onResolve({filter: /^(fs|path|url)$/}, ({path}) => ({
                                      path,
                                      namespace: 'stub',
                                  }));
                                  build.onLoad({filter: /.*/, namespace: 'stub'}, () => ({
                                      contents: 'module.exports = {}',
                                  }));
                              },
                          },
                      ],
        });
        const inputs = Object.keys(result.metafile.inputs);
        assert(inputs.some((file) => file.startsWith('node_modules/@gravity-ui/aikit/build/esm/')));
        if (name === 'custom') {
            assert(
                !inputs.some((file) => file.includes('@diplodoc/')),
                'Custom renderer imported Diplodoc',
            );
        }
        console.log('Built', name, inputs.length, 'modules');
    }
}

async function main() {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aikit-consumer-'));
    try {
        fs.writeFileSync(path.join(dir, 'package.json'), '{"name":"consumer","private":true}');
        const archive = execFileSync(
            'npm',
            ['pack', '--silent', '--ignore-scripts', '--pack-destination', dir],
            {encoding: 'utf8'},
        ).trim();
        execFileSync(
            'npm',
            [
                'install',
                '--ignore-scripts',
                '--no-audit',
                '--no-fund',
                './' + archive,
                'react@19',
                'react-dom@19',
                '@gravity-ui/markdown-editor@16.0.0',
                '@diplodoc/transform@5.0.3',
                'mermaid@11.17.2',
                'process@0.11.10',
                'lowlight@3.3.0',
            ],
            {cwd: dir, stdio: 'inherit'},
        );
        execFileSync(
            'npm',
            ['ls', '@gravity-ui/aikit', '@gravity-ui/markdown-editor', '@diplodoc/transform'],
            {cwd: dir, stdio: 'inherit'},
        );
        await bundle(dir);
    } finally {
        fs.rmSync(dir, {recursive: true, force: true});
    }
}

main();
