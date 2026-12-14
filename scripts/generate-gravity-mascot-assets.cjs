const {readFileSync, writeFileSync} = require('node:fs');
const {join} = require('node:path');
const vm = require('node:vm');

const {format, resolveConfig} = require('prettier');
const {SaxesParser} = require('saxes');

const engine = readFileSync(join(__dirname, 'mascot-prototype-engine.cjs'), 'utf8');
const prototype = vm.runInNewContext(
    `${engine}; TB`,
    {
        requestAnimationFrame: () => {},
    },
    {
        timeout: 1000,
        contextCodeGeneration: {strings: false, wasm: false},
    },
);

const forms = {
    pair: 'pair',
    brackets: 'brackets',
    tiles: 'tiles',
    loader: 'bars',
    fan: 'deck',
    segments: 'segments',
};
const states = [
    'idle',
    'reading',
    'reveal',
    'thinking',
    'done',
    'listening',
    'speaking',
    'error',
    'stopped',
    'sleeping',
];
const palette = {
    b1: '--mascot-body-center',
    b2: '--mascot-body-edge',
    eye: '--mascot-eye',
    pup: '--mascot-pupil',
};
const assetId = '__MASCOT_ID__';
const listeningRing =
    '<circle class="mascot-listening-ring" r="11" fill="none" style="stroke: var(--mascot-pupil)" stroke-width="2"/>';
const output = join(__dirname, '../src/components/pages/ChatContainer/gravityMascotAssets');

function normalize(svg, originalId, context) {
    const range = context.t / 2;
    const deviations = context.parts.map(
        (_, index) => Math.round((1 - (context.restX(index) + range) / (range * 2)) * 40) / 10,
    );
    return svg
        .replaceAll(originalId, assetId)
        .replace(/var\(--zk-(b1|b2|eye|pup),[^)]+\)/g, (_, key) => `var(${palette[key]})`)
        .replace(
            /<path(?=[^>]+url\(#__MASCOT_ID__(\d+)\))/g,
            (_, index) =>
                `<path class="mascot-body" style="--mascot-part-blur:${deviations[index]}px"`,
        );
}

function animation(params, state, context) {
    const svg = prototype.exportSVG(state, null, params);
    const contents = svg.slice(svg.indexOf('<defs>'), svg.lastIndexOf('</svg>'));
    const id = contents.match(/<radialGradient id="([^"]+)0"/)[1];
    const markup = normalize(contents, id, context);
    if (state === 'listening') {
        return markup.replaceAll('<circle r="6.5"', `${listeningRing}<circle r="6.5"`);
    }
    return markup;
}

function still(context, state) {
    const parts = context.parts;
    const order = parts.map((_, index) => index);
    const markup = parts.map((part, index) => {
        const pose = ['reading', 'sleeping'].includes(state)
            ? prototype.tgt(context, state, order, index, index, 0, 0, 0)
            : prototype.rest(context, index, 1);
        const [eyeX, eyeY] = prototype.eyeXY(part, pose);
        const paths = part
            .d(pose.pp, pose.h, pose.w)
            .map(
                (path) =>
                    `<path d="${path}" ${prototype.body(context.P.view, `url(#${assetId}${index})`, part.stroke)}/>`,
            );
        const eye = part.eye
            ? `<g transform="translate(${eyeX} ${eyeY}) scale(1 ${1 - 0.9 * pose.bl})"><circle r="13" ${prototype.paint('eye')}/>${state === 'listening' ? listeningRing : ''}<circle r="6.5" cx="${pose.gx * 5}" cy="${pose.gy * 5}" ${prototype.paint('pup')}/></g>`
            : '';

        return `<g transform="translate(${pose.x} ${-pose.y}) rotate(${pose.r}) scale(${pose.sx} ${pose.sy})">${paths.join('')}${eye}</g>`;
    });
    return normalize(
        `<defs>${prototype.gradDefs(context, assetId)}</defs>${markup.join('')}`,
        assetId,
        context,
    );
}

function camelCaseSvgName(name) {
    return name.replace(/-([a-z])/g, (_, character) => character.toUpperCase());
}

function jsxAttribute(name, value) {
    if (name === 'style') {
        const styles = Object.fromEntries(
            value
                .split(';')
                .filter(Boolean)
                .map((declaration) => {
                    const separator = declaration.indexOf(':');
                    const property = declaration.slice(0, separator).trim();
                    const key = property.startsWith('--') ? property : camelCaseSvgName(property);
                    return [key, declaration.slice(separator + 1).trim()];
                }),
        );
        return `style={${JSON.stringify(styles)} as CSSProperties}`;
    }

    const attribute = name === 'class' ? 'className' : camelCaseSvgName(name);
    if (value.includes(assetId)) {
        const expression = JSON.stringify(value).replaceAll(assetId, '" + id + "');
        return `${attribute}={${expression.replace(/^"" \+ | \+ ""$/g, '')}}`;
    }
    return `${attribute}={${JSON.stringify(value)}}`;
}

function artworkJsx(svg) {
    const parser = new SaxesParser({fragment: true});
    const tags = [];
    parser.on('opentag', ({name, attributes, isSelfClosing}) => {
        const props = Object.entries(attributes).map(([attribute, value]) =>
            jsxAttribute(attribute, value),
        );
        tags.push(`<${[name, ...props].join(' ')}${isSelfClosing ? '/>' : '>'}`);
    });
    parser.on('closetag', ({name, isSelfClosing}) => {
        if (!isSelfClosing) {
            tags.push(`</${name}>`);
        }
    });
    parser.on('text', (value) => {
        if (value.trim()) {
            throw new Error('Unexpected text in generated mascot SVG');
        }
    });
    parser.write(svg).close();
    return `(id) => <>\n${tags.join('\n')}\n</>`;
}

const onceStates = ['reveal', 'done', 'error', 'stopped'];

async function writeGeneratedFile(path, source, check) {
    const options = await resolveConfig(path);
    const content = await format(source, {...options, filepath: path});
    if (check) {
        if (readFileSync(path, 'utf8') !== content) {
            throw new Error('Generated mascot file is out of sync: ' + path);
        }
    } else {
        writeFileSync(path, content);
    }
}

async function generate() {
    const check = process.argv.includes('--check');
    const onceDurations = Object.fromEntries(onceStates.map((state) => [state, 0]));

    for (const [shape, form] of Object.entries(forms)) {
        const params = {
            ...prototype.params,
            form,
            tool: shape === 'tiles' || shape === 'segments' ? 'on' : 'off',
        };
        const context = prototype.ctx(params);
        const width = Math.max(140, context.t + 14);
        const lines = [
            '// Generated by scripts/generate-gravity-mascot-assets.cjs.',
            '/* eslint-disable */',
            "import type {CSSProperties} from 'react';",
            '',
            "import type {GravityMascotAsset} from '../gravityMascotAsset';",
            '',
            'const asset: GravityMascotAsset = {',
            `    viewBox: '${-width / 2} -64 ${width} 68',`,
            '    still: {',
            ...['idle', 'reading', 'sleeping', 'listening'].map(
                (state) => `        ${state}:\n            ${artworkJsx(still(context, state))},`,
            ),
            '    },',
            '    motion: {',
            ...states.map((state) => {
                const svg = animation(params, state, context);
                if (onceStates.includes(state)) {
                    for (const [, seconds] of svg.matchAll(/\bdur="([\d.]+)s"/g)) {
                        onceDurations[state] = Math.max(
                            onceDurations[state],
                            Math.round(Number(seconds) * 1000),
                        );
                    }
                }
                return state + ':\n' + artworkJsx(svg) + ',';
            }),
            '    },',
            '};',
            '',
            'export {asset};',
            '',
        ];
        await writeGeneratedFile(join(output, shape + '.tsx'), lines.join('\n'), check);
    }

    for (const state of onceStates) {
        if (!onceDurations[state]) {
            throw new Error('Missing duration for mascot state: ' + state);
        }
    }
    await writeGeneratedFile(
        join(output, 'onceDurations.ts'),
        [
            '// Generated by scripts/generate-gravity-mascot-assets.cjs.',
            'export const builtInMascotOnceDurations = ' +
                JSON.stringify(onceDurations) +
                ' as const;',
        ].join('\n'),
        check,
    );
}

generate().catch((error) => {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
});
