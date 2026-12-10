import type {BuiltInMascotRole, BuiltInMascotShape} from './builtInMascot';

export const gravityMascotPresets: Record<
    BuiltInMascotRole,
    {shape: BuiltInMascotShape; bodyCenter: string; bodyEdge: string}
> = {
    assistant: {shape: 'pair', bodyCenter: '#FFFF00', bodyEdge: '#FF3377'},
    developer: {shape: 'brackets', bodyCenter: '#D96EFF', bodyEdge: '#6F93FF'},
    analyst: {shape: 'tiles', bodyCenter: '#CCF6FF', bodyEdge: '#5282FF'},
    monitoring: {shape: 'loader', bodyCenter: '#E5FFCC', bodyEdge: '#40D459'},
    researcher: {shape: 'fan', bodyCenter: '#FFDCCC', bodyEdge: '#FF52FF'},
    orchestrator: {shape: 'segments', bodyCenter: '#D6FFF4', bodyEdge: '#12B5A5'},
};

interface MascotPart {
    x: number;
    y: number;
    path?: string;
    eye?: {x: number; y: number};
    stroke?: boolean;
}

function roundedRect(w: number, h: number, [tl, tr, br, bl]: [number, number, number, number]) {
    const x = -w / 2;
    const r = w / 2;
    return [
        `M${x + tl} ${-h} H${r - tr} Q${r} ${-h} ${r} ${-h + tr}`,
        `V${-br} Q${r} 0 ${r - br} 0 H${x + bl} Q${x} 0 ${x} ${-bl}`,
        `V${-h + tl} Q${x} ${-h} ${x + tl} ${-h} Z`,
    ].join(' ');
}

function box(x: number, y: number, width: number, height: number, radius: number): MascotPart {
    return {x, y, path: roundedRect(width, height, [radius, radius, radius, radius])};
}

function bracket(x: number, side: 1 | -1): MascotPart {
    return {
        x,
        y: 0,
        stroke: true,
        path: `M${7 * side} -54 C${-side} -54 ${-side} -50 ${-side} -44 L${-side} -34 C${-side} -30 ${-4 * side} -28 ${-8 * side} -28 C${-4 * side} -28 ${-side} -26 ${-side} -22 L${-side} -12 C${-side} -6 ${-side} -2 ${7 * side} -2`,
    };
}

export const gravityMascotShapes: Record<BuiltInMascotShape, readonly MascotPart[]> = {
    pair: [
        {x: -32, y: 0, path: roundedRect(60, 48, [0, 15, 15, 15]), eye: {x: 0, y: -24}},
        {x: 32, y: 0, path: roundedRect(60, 48, [15, 0, 15, 15]), eye: {x: 0, y: -24}},
    ],
    brackets: [
        bracket(-50, 1),
        {x: -17, y: 0, eye: {x: 0, y: -28}},
        {x: 17, y: 0, eye: {x: 0, y: -28}},
        bracket(50, -1),
    ],
    tiles: [
        {...box(-43.5, 0, 53, 53, 7), eye: {x: 0, y: -26.5}},
        {...box(14.5, 0, 53, 53, 7), eye: {x: 0, y: -26.5}},
        box(58, 0, 24, 24, 7),
    ],
    loader: [
        {...box(-40, 0, 34, 50, 8), eye: {x: 0, y: -29}},
        box(0, 0, 34, 68, 8),
        {...box(40, 0, 34, 50, 8), eye: {x: 0, y: -29}},
    ],
    fan: [
        {...box(-15, -8, 56, 46, 9), eye: {x: -12, y: -23}},
        {...box(15, 0, 56, 46, 9), eye: {x: 4, y: -23}},
    ],
    segments: [
        {x: -46, y: 0, path: roundedRect(44, 40, [12, 4, 4, 12]), eye: {x: 0, y: -20}},
        box(0, 0, 44, 40, 4),
        {x: 46, y: 0, path: roundedRect(44, 40, [4, 12, 12, 4]), eye: {x: 0, y: -20}},
    ],
};
