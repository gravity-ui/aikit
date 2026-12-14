// SVG export engine from the reviewed Gravity UI prototype (2026-11-13).
// The return value also exposes the pose helpers needed for static assets.
// The generator uses the SVG exporter and pose helpers without the live preview.
/* eslint-disable */
const TB = (function () {
    const NS = 'http://www.w3.org/2000/svg',
        TAU = Math.PI * 2,
        S = Math.sin,
        C = Math.cos,
        PI = Math.PI;
    const f = (v) => {
        let s = (+v).toFixed(2);
        s = s.replace(/0+$/, '').replace(/\.$/, '');
        return s === '-0' ? '0' : s;
    };
    const L = (a, b, p) => a + (b - a) * p,
        LA = (A, B, p) => A.map((v, i) => L(v, B[i], p)),
        cl = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const ease = (p) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
    const backOut = (p) => {
        const c1 = 1.70158,
            c3 = c1 + 1;
        return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
    };
    const rr = (x, y, w, h, R) => {
        const m = Math.min(w, h) / 2,
            [a, b, c, d] = R.map((v) => Math.max(0, Math.min(v, m)));
        return `M${f(x + a)} ${f(y)}H${f(x + w - b)}A${f(b)} ${f(b)} 0 0 1 ${f(x + w)} ${f(y + b)}V${f(y + h - c)}A${f(c)} ${f(c)} 0 0 1 ${f(x + w - c)} ${f(y + h)}H${f(x + d)}A${f(d)} ${f(d)} 0 0 1 ${f(x)} ${f(y + h - d)}V${f(y + a)}A${f(a)} ${f(a)} 0 0 1 ${f(x + a)} ${f(y)}Z`;
    };
    const RATIO = {square: [56, 56], wide: [60, 48], tall: [50, 60]},
        SEAMU = {1: 4, 2: 8, 3: 12, 4: 16};
    const NAMES = {
        balloon: 'Бабл',
        bubble: 'Мессенджер',
        walle: 'Wall-e',
        button: 'Кнопка',
        switch: 'Свитч',
        circle: 'Кружок',
    };
    const SLUG = {
        balloon: 'bubbles',
        bubble: 'messenger',
        walle: 'wall-e',
        button: 'button',
        switch: 'switch',
        circle: 'circle',
    };
    const FORMS = {
        pair: 'Пара блоков',
        bars: 'Лоадер',
        tiles: 'Плитки',
        deck: 'Веер',
        brackets: 'Скобки',
        segments: 'Сегменты',
    };
    const ONE = {reveal: 0.5, done: 0.62, error: 0.82, stopped: 0.34, like: 0.9, dislike: 1};
    const LOOP = {idle: 7.2, reading: 2.6, listening: 2, speaking: 2.2, sleeping: 4.2, nav: 4};
    const THINK = {pair: 1.8, bars: 1.2, tiles: 2.4, deck: 1.2, brackets: 1, segments: 1.6};
    const BLINK = {idle: [3.6, 0.9], reading: [2.6, 1.3], nav: [4, 1]};
    const KEY = {
        heroIdle: 'idle',
        chatIdle: 'idle',
        heroReading: 'reading',
        chatReading: 'reading',
        navIcon: 'nav',
    };
    const EYES = {2: [1, 1], 3: [1, 0, 1], 4: [0, 1, 1, 0]};
    const PROF = {
        hill: {2: [54, 62], 3: [50, 68, 50], 4: [44, 60, 60, 44]},
        flat: {2: [58, 58], 3: [58, 58, 58], 4: [58, 58, 58, 58]},
        stairs: {2: [48, 64], 3: [42, 56, 70], 4: [38, 50, 62, 74]},
    };
    const DEF = {b1: '#FFFF00', b2: '#FF3377', eye: '#FFFFFF', pup: '#000000'};
    const GT =
        'translate(26.726 5.134) rotate(33.6363) scale(86.555 72.625)'; /* градиент капсулы 121×60 */
    const VB = '-70 -64 140 68'; /* постоянный масштаб: глаз везде одного размера */
    let params = {
            form: 'pair',
            left: 'balloon',
            right: 'balloon',
            ratio: 'wide',
            bars: 3,
            profile: 'hill',
            tiles: 3,
            cards: 2,
            fan: 'off',
            brackets: 'curly',
            segs: 3,
            radius: 'regular',
            seam: '1',
            view: 'filled',
            tool: 'off',
        },
        uid = 0;
    const INST = new Set(),
        CACHE = new Map();
    const now = () => performance.now() / 1000;
    const R3 = (P, sq, reg, ci) =>
        P.radius === 'squared' ? sq : P.radius === 'circled' ? ci : reg;
    const part = (o) =>
        Object.assign(
            {
                by: 0,
                r0: 0,
                eye: false,
                e: [0, 0],
                dir: 0,
                sw: 0,
                varH: 0,
                varW: 0,
                stroke: 0,
                hlOv: 0,
                eyeFade: 0,
            },
            o,
        );

    /* ---- формы блоков пары; низ блока — y=0; p: 0 = блок слева, 1 = справа ---- */
    function blockShape(type, P) {
        const [W, Hh] = RATIO[P.ratio] || RATIO.wide,
            half = Math.min(W, Hh) / 2,
            pick = (a, b, c) => R3(P, a, b, c);
        switch (type) {
            case 'balloon': {
                const r = pick(4, 15, half);
                return {
                    type,
                    w: W,
                    h: Hh,
                    e: [0, -Hh / 2],
                    dir: 1,
                    d: (p) => [rr(-W / 2, -Hh, W, Hh, LA([0, r, r, r], [r, 0, r, r], p))],
                };
            }
            case 'bubble': {
                const bh = Hh - 6,
                    r = pick(4, 16, Math.min(W, bh) / 2),
                    ol = P.view === 'outlined',
                    ty = ol ? -6 : P.radius === 'circled' ? -12 : -9,
                    dy = ol ? 0 : 2;
                return {
                    type,
                    w: W,
                    h: Hh,
                    e: [0, -6 - bh / 2],
                    dir: 1,
                    d: (p) => {
                        const b1 = LA([-0.35 * W, ty], [0.1 * W, ty + dy], p),
                            b2 = LA([-0.1 * W, ty + dy], [0.35 * W, ty], p),
                            tx = L(-0.467 * W, 0.467 * W, p);
                        return [
                            rr(-W / 2, -Hh, W, bh, [r, r, r, r]),
                            `M${f(b1[0])} ${f(b1[1])}L${f(tx)} 1L${f(b2[0])} ${f(b2[1])}${ol ? '' : 'Z'}`,
                        ];
                    },
                };
            }
            case 'walle': {
                const big = pick(12, 26, half),
                    sm = pick(3, 6, 10);
                return {
                    type,
                    w: W,
                    h: Hh,
                    e: [0, -Hh / 2],
                    dir: 1,
                    d: (p) => [
                        rr(-W / 2, -Hh, W, Hh, LA([big, sm, big, sm], [sm, big, sm, big], p)),
                    ],
                };
            }
            case 'button': {
                const bh = Math.round(Hh * 0.9),
                    r = pick(4, 10, Math.min(W, bh) / 2);
                return {
                    type,
                    w: W,
                    h: bh,
                    e: [0, -bh / 2],
                    d: () => [rr(-W / 2, -bh, W, bh, [r, r, r, r])],
                };
            }
            case 'switch':
                return {
                    type,
                    w: 66,
                    h: 40,
                    e: [0, -20],
                    sw: 1,
                    d: () => [rr(-33, -40, 66, 40, [20, 20, 20, 20])],
                };
            default: {
                const D = 52;
                return {
                    type: 'circle',
                    w: D,
                    h: D,
                    e: [0, -D / 2],
                    d: () => [rr(-D / 2, -D, D, D, [26, 26, 26, 26])],
                };
            }
        }
    }
    /* скобки — штрихи; m=1 левая, m=-1 правая */
    function bracketPath(kind, m, rq) {
        const X = (x) => f(x * m);
        switch (kind) {
            case 'angle':
                return `M${X(7)} -52L${X(-7)} -28L${X(7)} -4`;
            case 'square':
                return `M${X(7)} -53H${X(-5 + rq)}Q${X(-5)} -53 ${X(-5)} ${f(-53 + rq)}V${f(-3 - rq)}Q${X(-5)} -3 ${X(-5 + rq)} -3H${X(7)}`;
            case 'round':
                return `M${X(6)} -54Q${X(-12)} -28 ${X(6)} -2`;
            default:
                return `M${X(7)} -54C${X(-1)} -54 ${X(-1)} -50 ${X(-1)} -44L${X(-1)} -34C${X(-1)} -30 ${X(-4)} -28 ${X(-8)} -28C${X(-4)} -28 ${X(-1)} -26 ${X(-1)} -22L${X(-1)} -12C${X(-1)} -6 ${X(-1)} -2 ${X(7)} -2`;
        }
    }
    function fin(P, parts, t, extra) {
        const top = Math.max(...parts.map((s) => (s.by || 0) + s.h));
        return Object.assign(
            {
                P,
                form: P.form,
                parts,
                n: parts.length,
                t,
                h: top,
                lastEye: parts.map((s) => s.eye).lastIndexOf(true),
                toolHost: -1,
                toolScale: 1,
            },
            extra,
        );
    }
    function ctx(P) {
        const G = SEAMU[P.seam] || 4;
        switch (P.form) {
            case 'bars': {
                const N = +P.bars,
                    BW = 34,
                    GAP = G + 2,
                    H0 = (PROF[P.profile] || PROF.hill)[N],
                    EY = EYES[N],
                    r = R3(P, 3, 8, 17),
                    t = N * BW + (N - 1) * GAP,
                    rx = (i) => -t / 2 + BW / 2 + i * (BW + GAP);
                const parts = H0.map((h, i) =>
                    part({
                        type: 'bar',
                        w: BW,
                        h,
                        eye: !!EY[i],
                        varH: 1,
                        eyeFade: 1,
                        eyeAt: (c) => [0, -Math.max(0, c.h) + 21],
                        d: (p, hh) => {
                            const H = Math.max(0.5, hh);
                            return [rr(-BW / 2, -H, BW, H, [r, r, r, r])];
                        },
                    }),
                );
                return fin(P, parts, t, {restX: rx, mean: H0.reduce((a, b) => a + b, 0) / N});
            }
            case 'tiles': {
                const N = +P.tiles,
                    g = G + 1,
                    cs = 24,
                    pc = cs + g,
                    Hg = 2 * cs + g,
                    W5 = 5 * cs + 4 * g,
                    x0 = -W5 / 2,
                    r = R3(P, 3, 7, 99);
                /* раскладки для Thinking: маленькая плитка перепрыгивает через большие справа налево и длинным прыжком возвращается */
                const LAY =
                    N === 4
                        ? [
                              {
                                  E1: [0, 0, 2, 2],
                                  E2: [2, 0, 2, 2],
                                  S: [4, 0, 1, 1],
                                  T: [4, 1, 1, 1],
                              },
                              {
                                  E1: [0, 0, 2, 2],
                                  S: [2, 0, 1, 1],
                                  T: [2, 1, 1, 1],
                                  E2: [3, 0, 2, 2],
                              },
                              {
                                  S: [0, 0, 1, 1],
                                  T: [0, 1, 1, 1],
                                  E1: [1, 0, 2, 2],
                                  E2: [3, 0, 2, 2],
                              },
                          ]
                        : [
                              {E1: [0, 0, 2, 2], E2: [2, 0, 2, 2], S: [4, 1, 1, 1]},
                              {E1: [0, 0, 2, 2], S: [2, 1, 1, 1], E2: [3, 0, 2, 2]},
                              {S: [0, 1, 1, 1], E1: [1, 0, 2, 2], E2: [3, 0, 2, 2]},
                          ];
                const rect = (a) => {
                    if (!a) return null;
                    const [c, rw, w, h] = a,
                        Wd = w * cs + (w - 1) * g,
                        Hd = h * cs + (h - 1) * g;
                    return {x: x0 + c * pc + Wd / 2, by: Hg - (rw * pc + Hd), w: Wd, h: Hd};
                };
                const keys = N === 4 ? ['E1', 'E2', 'S', 'T'] : ['E1', 'E2', 'S'];
                const parts = keys.map((k) => {
                    const R = rect(LAY[0][k]);
                    return part({
                        type: 'tile',
                        w: R.w,
                        h: R.h,
                        by: R.by,
                        eye: k[0] === 'E',
                        varH: 1,
                        varW: 1,
                        eyeAt: (c) => [0, -c.h / 2],
                        d: (p, hh, ww) => [rr(-ww / 2, -hh, ww, hh, [r, r, r, r])],
                    });
                });
                return fin(P, parts, W5, {
                    restX: (k) => rect(LAY[0][keys[k]]).x,
                    lay: LAY,
                    keys,
                    rect,
                    toolHost: 2,
                    toolScale: 1,
                });
            }
            case 'deck': {
                const N = +P.cards,
                    w = 56,
                    h = 46,
                    dx = 26 + G,
                    dy = 8,
                    r = R3(P, 3, 9, 23),
                    mid = (N - 1) / 2,
                    EY = N === 2 ? [1, 1] : [1, 0, 1];
                const parts = [...Array(N).keys()].map((k) =>
                    part({
                        type: 'card',
                        w,
                        h,
                        by: (N - 1 - k) * dy,
                        r0: P.fan === 'on' ? (k - mid) * 7 : 0,
                        eye: !!EY[k],
                        e: [k === N - 1 ? 4 : -w / 2 + 16, -h / 2],
                        d: () => [rr(-w / 2, -h, w, h, [r, r, r, r])],
                    }),
                );
                return fin(P, parts, w + (N - 1) * dx, {
                    restX: (k) => (-(N - 1) * dx) / 2 + k * dx,
                });
            }
            case 'brackets': {
                const gap = 8 + G,
                    B = 16,
                    E = 26,
                    EG = 8,
                    t = 2 * B + 2 * gap + 2 * E + EG,
                    rq = R3(P, 1, 5, 9);
                const xs = [
                    -t / 2 + B / 2,
                    -t / 2 + B + gap + E / 2,
                    t / 2 - B - gap - E / 2,
                    t / 2 - B / 2,
                ];
                const br = (m) =>
                    part({
                        type: 'bracket',
                        w: B,
                        h: 56,
                        stroke: 1,
                        d: () => [bracketPath(P.brackets, m, rq)],
                    });
                const ey = () =>
                    part({type: 'eye', w: E, h: 56, eye: true, e: [0, -28], d: () => []});
                return fin(P, [br(1), ey(), ey(), br(-1)], t, {restX: (k) => xs[k]});
            }
            case 'segments': {
                const N = +P.segs,
                    w = {2: 50, 3: 44, 4: 38}[N],
                    h = 40,
                    g = G / 2,
                    R = R3(P, 4, 12, 20),
                    ri = R3(P, 2, 4, 4),
                    EY = EYES[N],
                    t = N * w + (N - 1) * g,
                    rx = (k) => -t / 2 + w / 2 + k * (w + g);
                const parts = [...Array(N).keys()].map((k) => {
                    const rad =
                        k === 0 ? [R, ri, ri, R] : k === N - 1 ? [ri, R, R, ri] : [ri, ri, ri, ri];
                    return part({
                        type: 'seg',
                        w,
                        h,
                        eye: !!EY[k],
                        hlOv: 1,
                        e: [0, -h / 2],
                        d: () => [rr(-w / 2, -h, w, h, rad)],
                    });
                });
                return fin(P, parts, t, {
                    restX: rx,
                    toolHost: N === 3 ? 1 : N === 4 ? 3 : -1,
                    toolScale: 1.25,
                });
            }
            default: {
                const parts = [blockShape(P.left, P), blockShape(P.right, P)].map((s) =>
                        part(Object.assign({eye: true}, s)),
                    ),
                    t = parts[0].w + parts[1].w + G;
                const slot = (k, side) => {
                    const w = parts[k].w;
                    return side ? t / 2 - w / 2 : -t / 2 + w / 2;
                };
                return fin(P, parts, t, {slot, restX: (k) => slot(k, k)});
            }
        }
    }
    const stopA = (v, c) =>
        c
            ? `stop-color="${c[v]}" style="stop-color:var(--zk-${v},${c[v]})"`
            : `style="stop-color:var(--zk-${v},${DEF[v]})"`;
    const paint = (v, c) =>
        c
            ? `fill="${c[v]}" style="fill:var(--zk-${v},${c[v]})"`
            : `style="fill:var(--zk-${v},${DEF[v]})"`;
    const body = (view, col, st) =>
        st
            ? `fill="none" stroke="${col}" stroke-width="${view === 'outlined' ? 4 : 9}" stroke-linecap="round" stroke-linejoin="round"`
            : view === 'outlined'
              ? `fill="none" stroke="${col}" stroke-width="4" stroke-linejoin="round"`
              : `fill="${col}"`;
    const grad1 = (id, box, ox, oy, c) =>
        `<radialGradient id="${id}" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(${f(box[0] - ox)} ${f(box[1] - oy)}) scale(${f(box[2] / 120.691)} ${f(box[3] / 59.588)}) ${GT}"><stop offset="0.0287" ${stopA('b1', c)}/><stop offset="1" ${stopA('b2', c)}/></radialGradient>`;
    const gradDefs = (cx, id, c) =>
        cx.parts
            .map((s, k) =>
                grad1(id + k, [-cx.t / 2, -cx.h, cx.t, cx.h], cx.restX(k), -(s.by || 0), c),
            )
            .join('');
    const rest = (cx, k, sc) => {
        const s = cx.parts[k];
        return {
            x: cx.restX(k),
            y: s.by || 0,
            sx: 1,
            sy: 1,
            r: s.r0 || 0,
            gx: 0,
            gy: 0,
            bl: 0,
            sw: 1,
            er: 0,
            sc,
            pp: cx.form === 'pair' ? k : 0,
            h: s.h,
            w: s.w,
            hl: 0,
        };
    };
    function adv(c, o) {
        for (const q in o) c[q] += (o[q] - c[q]) * (q === 'sc' ? 0.35 : 0.45);
    }
    const eyeXY = (s, c) => (s.eyeAt ? s.eyeAt(c) : [s.sw ? L(-13, 13, c.sw) : s.e[0], s.e[1]]);
    const blinkAt = (st, T, ph) => {
        const bk = BLINK[st];
        if (!bk) return 0;
        const u = (((T + bk[1] + ph) % bk[0]) + bk[0]) % bk[0];
        return u < 0.16 ? S((u / 0.16) * PI) : 0;
    };

    /* ---- цели кадра; все циклы кратны своей длительности — файлы зацикливаются без шва ---- */
    function pairTgt(cx, st, order, k, i, T, t, ph) {
        const o = {
            x: cx.slot(k, i),
            y: 0,
            sx: 1,
            sy: 1,
            r: 0,
            gx: 0,
            gy: 0,
            bl: blinkAt(st, T, ph),
            sw: 1,
            er: 0,
            sc: 1,
            pp: i,
            h: cx.parts[k].h,
        };
        switch (st) {
            case 'idle': {
                const w = TAU / 7.2,
                    s = 1 + 0.025 * S(3 * w * T + i * 1.4);
                o.gx = 0.8 * S(w * T + ph);
                o.gy = 0.35 * S(2 * w * T + 1 + ph);
                o.sy = s;
                o.sx = 2 - s;
                break;
            }
            case 'reveal': {
                const p = cl((t - i * 0.08) / 0.4);
                o.sc = p <= 0 ? 0 : backOut(p);
                o.gy = -0.4;
                break;
            }
            case 'thinking': {
                const x = t / 0.9,
                    p = Math.max(0, x - Math.floor(x + 1e-9)),
                    A = cx.slot(k, 0),
                    Z = cx.slot(k, 1);
                if (k === order[0]) {
                    if (p < 0.18) {
                        const c = S(((p / 0.18) * PI) / 2);
                        o.x = A;
                        o.sy = 1 - 0.2 * c;
                        o.sx = 1 + 0.12 * c;
                    } else if (p < 0.82) {
                        const q = (p - 0.18) / 0.64;
                        o.x = L(A, Z, ease(q));
                        o.y = 80 * S(PI * q);
                        o.sy = 1.1 - 0.1 * Math.abs(q - 0.5) * 2;
                        o.sx = 0.93;
                        o.r = (q - 0.5) * 26;
                    } else {
                        const c = S(((p - 0.82) / 0.18) * PI);
                        o.x = Z;
                        o.sy = 1 - 0.22 * c;
                        o.sx = 1 + 0.14 * c;
                    }
                    o.gx = 0.5;
                    o.gy = 0.85;
                } else {
                    const q = cl((p - 0.18) / 0.64),
                        d = S(PI * q);
                    o.x = L(Z, A, ease(q));
                    o.sy = 1 - 0.2 * d;
                    o.sx = 1 + 0.1 * d;
                    o.gx = L(-0.7, 0.7, q);
                    o.gy = -0.9 * d;
                }
                o.pp = Z === A ? i : cl((o.x - A) / (Z - A));
                break;
            }
            case 'done': {
                const p = cl((t - i * 0.07) / 0.55);
                o.gy = -0.8;
                if (p < 0.15) {
                    const c = S(((p / 0.15) * PI) / 2);
                    o.sy = 1 - 0.15 * c;
                    o.sx = 1 + 0.1 * c;
                } else if (p < 0.65) {
                    const q = (p - 0.15) / 0.5;
                    o.y = 46 * S(PI * q);
                    o.sy = 1.06;
                    o.sx = 0.95;
                } else if (p < 0.9) {
                    const c = S(((p - 0.65) / 0.25) * PI);
                    o.sy = 1 - 0.18 * c;
                    o.sx = 1 + 0.12 * c;
                }
                break;
            }
            case 'reading': {
                o.gx = 0.75 * S((TAU / 2.6) * T + i * 0.3);
                o.gy = 0.7;
                o.r = i ? -2.5 : 2.5;
                break;
            }
            case 'listening': {
                const w = TAU / 2,
                    s = 1 + 0.1 * Math.max(0, S(2 * w * T + i * PI)) * (0.6 + 0.4 * S(w * T + i));
                o.sx = o.sy = s;
                o.gy = -0.35;
                break;
            }
            case 'speaking': {
                const w = TAU / 2.2,
                    m = Math.max(0, S(7 * w * T + i * PI)) * (0.5 + 0.5 * S(w * T + i * 2));
                o.sy = 1 + 0.07 * m;
                o.sx = 1 - 0.035 * m;
                o.gx = 0.6 * S(w * T);
                o.gy = 0.15;
                break;
            }
            case 'error': {
                const p = cl(t / 0.82),
                    a = 1 - p,
                    an = t * 16 + i * PI;
                o.x += (i ? 1 : -1) * 6 * S(t * 38) * a;
                o.gx = C(an) * a;
                o.gy = S(an) * a;
                o.er = (p < 0.12 ? p / 0.12 : a / 0.88) * 0.85;
                o.sw = 1 - a * Math.abs(S(t * 13));
                break;
            }
            case 'stopped': {
                const p = cl(t / 0.34),
                    a = S(PI * p);
                o.r = 4 * a;
                o.x += 2.5 * a;
                o.gx = 0.4 * a;
                if (i === 1) o.bl = p > 0.15 && p < 0.7 ? 1 : 0;
                break;
            }
            case 'sleeping': {
                o.r = i === 0 ? 7 : -7;
                o.x += i === 0 ? 3 : -3;
                o.sy = 0.94 + 0.03 * S((TAU / 4.2) * T + i);
                o.sx = 1.02;
                o.bl = 0.92;
                o.gy = 0.3;
                o.sw = 0;
                break;
            }
            case 'like': {
                const p = cl((t - i * 0.06) / 0.9),
                    w = S(2 * PI * p);
                o.y = Math.abs(w) * (1 - 0.45 * p) * 30;
                o.r = (i ? -1 : 1) * 6 * w * (1 - p);
                o.gy = -0.85;
                o.sy = 1 + 0.05 * S(4 * PI * p) * (1 - p);
                o.sx = 2 - o.sy;
                break;
            }
            case 'dislike': {
                const p = cl(t),
                    a = p < 0.3 ? ease(p / 0.3) : p < 0.55 ? 1 : 1 - ease((p - 0.55) / 0.45);
                o.sy = 1 - 0.14 * a;
                o.sx = 1 + 0.07 * a;
                o.r = (i ? 4 : -4) * a;
                o.gy = 0.9 * a;
                o.bl = 0.35 * a;
                break;
            }
        }
        return o;
    }
    /* лоадер: столбики меняют высоту, глаз сидит у верхнего края и не сжимается */
    function barsTgt(cx, st, k, T, t, ph) {
        const base = cx.parts[k].h,
            mid = (cx.n - 1) / 2,
            o = {
                x: cx.restX(k),
                y: 0,
                sx: 1,
                sy: 1,
                r: 0,
                gx: 0,
                gy: 0,
                bl: blinkAt(st, T, ph),
                sw: 1,
                er: 0,
                sc: 1,
                pp: 0,
                h: base,
            };
        switch (st) {
            case 'idle': {
                const w = TAU / 7.2;
                o.h = base * (1 + 0.035 * S(3 * w * T + k * 1.3));
                o.gx = 0.8 * S(w * T + ph);
                o.gy = 0.35 * S(2 * w * T + 1 + ph);
                break;
            }
            case 'reveal': {
                const p = cl((t - k * 0.07) / 0.34);
                o.h = p <= 0 ? 0 : base * backOut(p);
                o.gy = -0.4;
                break;
            }
            case 'thinking': {
                const a = Math.max(0, S((TAU * t) / 1.2 - k * 0.95));
                o.h = base * (1 + 0.4 * a);
                o.gy = -0.6 * a;
                break;
            }
            case 'done': {
                const p = cl((t - k * 0.05) / 0.5);
                o.h = L(base, cx.mean, S(PI * cl(t / 0.62)));
                o.y = 30 * S(PI * p);
                o.gy = -0.8;
                break;
            }
            case 'reading': {
                o.gx = 0.75 * S((TAU / 2.6) * T + k * 0.3);
                o.gy = 0.7;
                break;
            }
            case 'listening': {
                const w = TAU / 2,
                    lev = (S(2 * w * T + k * 1.7) * 0.5 + 0.5) * (S(w * T + k * 2.3) * 0.5 + 0.5);
                o.h = base * (0.72 + 0.62 * lev);
                o.gy = -0.35;
                break;
            }
            case 'speaking': {
                const w = TAU / 2.2,
                    m =
                        Math.max(0, S(7 * w * T + (k * PI) / Math.max(1, cx.n - 1))) *
                        (0.6 + 0.4 * S(w * T + k));
                o.h = base * (1 + 0.16 * m);
                o.gx = 0.6 * S(w * T);
                o.gy = 0.15;
                break;
            }
            case 'error': {
                const p = cl((t - k * 0.05) / 0.8),
                    a = p < 0.25 ? ease(p / 0.25) : p < 0.55 ? 1 : 1 - ease((p - 0.55) / 0.45);
                o.h = base * (1 - 0.5 * a);
                o.r = (k % 2 ? 1 : -1) * 7 * a;
                o.er = 0.8 * a;
                o.x += 3 * S(t * 40) * (1 - cl(t / 0.82));
                o.gx = C(t * 14 + k) * a;
                o.gy = S(t * 14 + k) * a;
                break;
            }
            case 'stopped': {
                const p = cl(t / 0.34),
                    a = S(PI * p);
                o.r = 4 * a;
                o.x += 2.5 * a;
                o.gx = 0.4 * a;
                if (k === cx.lastEye) o.bl = p > 0.15 && p < 0.7 ? 1 : 0;
                break;
            }
            case 'sleeping': {
                o.h = Math.max(34, base * 0.62) * (1 + 0.03 * S((TAU / 4.2) * T + k));
                o.bl = 0.92;
                o.gy = 0.3;
                break;
            }
            case 'like': {
                const p = cl((t - k * 0.06) / 0.9),
                    w = S(2 * PI * p);
                o.y = Math.abs(w) * (1 - 0.45 * p) * 30;
                o.r = (k % 2 ? -1 : 1) * 5 * w * (1 - p);
                o.gy = -0.85;
                break;
            }
            case 'dislike': {
                const p = cl(t),
                    a = p < 0.3 ? ease(p / 0.3) : p < 0.55 ? 1 : 1 - ease((p - 0.55) / 0.45);
                o.h = base * (1 - 0.14 * a);
                o.r = (k < mid ? -3 : k > mid ? 3 : 0) * a;
                o.gy = 0.9 * a;
                o.bl = 0.35 * a;
                break;
            }
        }
        return o;
    }
    /* плитки, колода, скобки, сегменты: общие состояния + своё Thinking */
    function genTgt(cx, st, k, T, t, ph) {
        const s = cx.parts[k],
            n = cx.n,
            mid = (n - 1) / 2,
            side = k < mid - 0.01 ? -1 : k > mid + 0.01 ? 1 : 0,
            soft = !s.stroke && s.d(0, s.h, s.w).length > 0;
        const o = {
            x: cx.restX(k),
            y: s.by || 0,
            sx: 1,
            sy: 1,
            r: s.r0 || 0,
            gx: 0,
            gy: 0,
            bl: s.eye ? blinkAt(st, T, ph) : 0,
            sw: 1,
            er: 0,
            sc: 1,
            h: s.h,
            w: s.w,
            hl: 0,
        };
        switch (st) {
            case 'idle': {
                const w = TAU / 7.2,
                    b = 1 + 0.025 * S(3 * w * T + k * 1.4);
                o.gx = 0.8 * S(w * T + ph);
                o.gy = 0.35 * S(2 * w * T + 1 + ph);
                if (soft) {
                    o.sy = b;
                    o.sx = 2 - b;
                }
                break;
            }
            case 'reveal': {
                const p = cl((t - k * 0.07) / 0.38);
                o.sc = p <= 0 ? 0 : backOut(p);
                o.gy = -0.4;
                break;
            }
            case 'thinking':
                formThink(cx, k, T, t, o);
                break;
            case 'done': {
                const p = cl((t - k * 0.05) / 0.5);
                o.y += 34 * S(PI * p);
                o.gy = -0.8;
                break;
            }
            case 'reading': {
                o.gx = 0.75 * S((TAU / 2.6) * T + k * 0.3);
                o.gy = 0.7;
                break;
            }
            case 'listening': {
                const w = TAU / 2,
                    b =
                        1 +
                        0.09 *
                            Math.max(0, S(2 * w * T + k * PI * 0.8)) *
                            (0.6 + 0.4 * S(w * T + k));
                o.sx = o.sy = b;
                o.gy = -0.35;
                break;
            }
            case 'speaking': {
                const w = TAU / 2.2,
                    m = Math.max(0, S(7 * w * T + k * PI * 0.7)) * (0.5 + 0.5 * S(w * T + k * 2));
                o.sy = 1 + 0.07 * m;
                o.sx = 1 - 0.035 * m;
                o.gx = 0.6 * S(w * T);
                o.gy = 0.15;
                break;
            }
            case 'error': {
                const p = cl(t / 0.82),
                    a = 1 - p,
                    an = t * 16 + k * PI;
                o.x += (side || 1) * 5 * S(t * 38) * a;
                o.gx = C(an) * a;
                o.gy = S(an) * a;
                o.er = (p < 0.12 ? p / 0.12 : a / 0.88) * 0.85;
                break;
            }
            case 'stopped': {
                const p = cl(t / 0.34),
                    a = S(PI * p);
                o.r += 4 * a;
                o.x += 2.5 * a;
                o.gx = 0.4 * a;
                if (k === cx.lastEye) o.bl = p > 0.15 && p < 0.7 ? 1 : 0;
                break;
            }
            case 'sleeping': {
                o.r += -side * 6;
                o.x += -side * 2;
                if (soft) {
                    o.sy = 0.95 + 0.025 * S((TAU / 4.2) * T + k);
                    o.sx = 1.02;
                }
                o.bl = s.eye ? 0.92 : 0;
                o.gy = 0.3;
                break;
            }
            case 'like': {
                const p = cl((t - k * 0.06) / 0.9),
                    w = S(2 * PI * p);
                o.y += Math.abs(w) * (1 - 0.45 * p) * 30;
                o.r += (k % 2 ? -1 : 1) * 5 * w * (1 - p);
                o.gy = -0.85;
                break;
            }
            case 'dislike': {
                const p = cl(t),
                    a = p < 0.3 ? ease(p / 0.3) : p < 0.55 ? 1 : 1 - ease((p - 0.55) / 0.45);
                if (soft) {
                    o.sy = 1 - 0.14 * a;
                    o.sx = 1 + 0.07 * a;
                }
                o.r += side * 4 * a;
                o.gy = 0.9 * a;
                o.bl = s.eye ? 0.35 * a : 0;
                break;
            }
        }
        return o;
    }
    function formThink(cx, k, T, t, o) {
        const s = cx.parts[k],
            n = cx.n,
            mid = (n - 1) / 2;
        switch (cx.form) {
            case 'tiles': {
                /* фаза .8 с: маленькие плитки взлетают и перелетают, большие сдвигаются, когда те уже в воздухе */
                const n = cx.lay.length,
                    x = t / 0.8,
                    ph = Math.floor(x + 1e-9),
                    u = cl((x - ph) / 0.62);
                const pos = (key) => {
                    const A = cx.rect(cx.lay[ph % n][key]),
                        B = cx.rect(cx.lay[(ph + 1) % n][key]);
                    if (key[0] !== 'E') {
                        const e = ease(cl((u - 0.08) / 0.92)),
                            dx = Math.abs(B.x - A.x);
                        return {
                            x: L(A.x, B.x, e),
                            y: L(A.by, B.by, e) + (dx > 1 ? (62 + 0.15 * dx) * S(PI * u) : 0),
                        };
                    }
                    const e = ease(cl((u - 0.3) / 0.7));
                    return {x: L(A.x, B.x, e), y: L(A.by, B.by, e)};
                };
                const me = pos(cx.keys[k]);
                o.x = me.x;
                o.y = me.y;
                if (s.eye) {
                    const sp = pos('S');
                    o.gx = Math.max(-0.9, Math.min(0.9, (sp.x - me.x) / 26));
                    o.gy = -Math.min(0.9, Math.max(0, sp.y - me.y - 20) / 40);
                }
                break;
            }
            case 'deck': {
                const a = S((TAU * t) / 1.2) * 0.5 + 0.5;
                o.r += (k - mid) * 18 * a;
                o.x += (k - mid) * 10 * a;
                o.y += 5 * a;
                o.gx = 0.8 * S((TAU * t) / 1.2 + PI / 2);
                o.gy = -0.2;
                break;
            }
            case 'brackets': {
                const w = TAU * t;
                if (s.stroke) {
                    o.x += (k < mid ? -1 : 1) * (3 + 4 * S(w));
                    o.sy = 1 + 0.06 * S(w);
                } else {
                    o.gx = 0.85 * S(w);
                    o.gy = 0.1;
                }
                break;
            }
            case 'segments': {
                const pos = (S((TAU * t) / 1.6) * 0.5 + 0.5) * (n - 1),
                    hl = Math.max(0, 1 - Math.abs(k - pos));
                o.hl = hl;
                o.y += 4 * hl;
                o.gx = 0.8 * C((TAU * t) / 1.6);
                o.gy = -0.2;
                break;
            }
        }
    }
    const tgt0 = (cx, st, order, k, i, T, t, ph) =>
        cx.form === 'pair'
            ? pairTgt(cx, st, order, k, i, T, t, ph)
            : cx.form === 'bars'
              ? barsTgt(cx, st, k, T, t, ph)
              : genTgt(cx, st, k, T, t, ph);
    /* иконка процесса (только плитки и сегменты): пока агент думает, на маленькой плитке или на свободном сегменте
     появляется иконка Gravity — поиск → файл → код */
    const TOOL_ICONS = {
        search: 'M11.5 7a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0m-.82 4.74a6 6 0 1 1 1.06-1.06l2.79 2.79a.75.75 0 1 1-1.06 1.06z',
        file: 'M5 13.5h6a1.5 1.5 0 0 0 1.5-1.5V7.243a1.5 1.5 0 0 0-.44-1.061L8.819 2.939a1.5 1.5 0 0 0-1.06-.439H5A1.5 1.5 0 0 0 3.5 4v8A1.5 1.5 0 0 0 5 13.5m9-6.257a3 3 0 0 0-.879-2.122L9.88 1.88A3 3 0 0 0 7.757 1H5a3 3 0 0 0-3 3v8a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3zM5 8.25a.75.75 0 0 1 .75-.75h4.5a.75.75 0 0 1 0 1.5h-4.5A.75.75 0 0 1 5 8.25m.75 2.25a.75.75 0 0 0 0 1.5h2.5a.75.75 0 0 0 0-1.5z',
        code: 'M10.218 3.216a.75.75 0 0 0-1.436-.431l-3 10a.75.75 0 0 0 1.436.43zM4.53 4.97a.75.75 0 0 1 0 1.06L2.56 8l1.97 1.97a.75.75 0 0 1-1.06 1.06l-2.5-2.5a.75.75 0 0 1 0-1.06l2.5-2.5a.75.75 0 0 1 1.06 0m6.94 6.06a.75.75 0 0 1 0-1.06L13.44 8l-1.97-1.97a.75.75 0 0 1 1.06-1.06l2.5 2.5a.75.75 0 0 1 0 1.06l-2.5 2.5a.75.75 0 0 1-1.06 0',
    };
    const TOOLS = ['search', 'file', 'code'];
    const toolPeriod = (cx) => {
        const l = THINK[cx.form];
        return l * Math.max(1, Math.ceil(1.4 / l));
    };
    const toolOn = (cx) => cx.P.tool === 'on' && cx.toolHost >= 0;
    function toolTgt(cx, st, t) {
        if (!toolOn(cx) || st !== 'thinking') return {ts: 0, tf: 1, ti: -1};
        const TT = toolPeriod(cx),
            x = (t + TT / 2) / TT,
            k = Math.floor(x + 1e-9),
            q = Math.max(0, x - k),
            d = Math.min(q, 1 - q) * TT;
        return {
            ts: t < 0.15 ? 0 : backOut(cl((t - 0.15) / 0.35)),
            tf: d < 0.12 ? Math.max(0.03, d / 0.12) : 1,
            ti: ((k % 3) + 3) % 3,
        };
    }
    const toolScale = (cx, c) => {
        const z = cx.toolScale;
        return [Math.max(0.001, c.ts * c.tf * z), Math.max(0.001, c.ts * z)];
    };
    const tgt = (cx, st, order, k, i, T, t, ph) => {
        const o = tgt0(cx, st, order, k, i, T, t, ph);
        if (cx.form === 'segments' && toolOn(cx) && st === 'thinking' && cx.parts[k].eye)
            o.gx = L(
                o.gx,
                Math.max(-0.9, Math.min(0.9, (cx.restX(cx.toolHost) - cx.restX(k)) / 25)),
                0.55 * cl((t - 0.15) / 0.35),
            );
        return o;
    };

    /* ---- живые экземпляры (приветствие, чат, сцена конструктора) ---- */
    function build(inst) {
        const P = inst.P || params,
            cx = ctx(P),
            id = 'tbg' + ++uid,
            view = P.view,
            old = inst.B || [],
            keep = inst.cx && inst.cx.form === cx.form && old.length === cx.n;
        inst.cx = cx;
        inst.order = [...Array(cx.n).keys()];
        inst.ret = null;
        inst.lastK = -1;
        const span = Math.max(140, cx.t + 14);
        inst.svg.setAttribute('viewBox', span > 140 ? `${f(-span / 2)} -64 ${f(span)} 68` : VB);
        inst.svg.innerHTML = `<defs>${gradDefs(cx, id, null)}</defs>`;
        inst.B = cx.parts.map((s, k) => {
            const n = s.d(0, s.h, s.w).length,
                g = document.createElementNS(NS, 'g');
            let h = '';
            const rep = (cls, col, op, stroke) => {
                for (let j = 0; j < n; j++)
                    h += `<path class="${cls}" ${body(view, col, stroke)}${op}/>`;
            };
            rep('tb-f', `url(#${id}${k})`, '', s.stroke);
            if (s.sw) rep('tb-o', '#4E4A4E', ' opacity="0"', 0);
            if (s.hlOv) rep('tb-h', '#FFFFFF', ' opacity="0"', 0);
            rep('tb-r', '#E5325D', ' opacity="0"', s.stroke);
            if (s.eye)
                h += `<g class="tb-ey"><g class="tb-lid"><circle r="13" ${paint('eye')}/><circle class="tb-pu" r="6.5" ${paint('pup')}/></g></g>`;
            if (k === cx.toolHost && toolOn(cx))
                h += `<g transform="translate(0 ${f(-s.h / 2)})"><g class="tb-tg" transform="scale(0)">${TOOLS.map((kk) => `<path class="tb-ti" fill-rule="evenodd" ${paint('eye')} transform="translate(-8 -8)" d="${TOOL_ICONS[kk]}" opacity="0"/>`).join('')}</g></g>`;
            g.innerHTML = h;
            const B = {
                g,
                s,
                n,
                ps: [...g.querySelectorAll('path:not(.tb-ti)')],
                os: [...g.querySelectorAll('.tb-o')],
                hs: [...g.querySelectorAll('.tb-h')],
                rs: [...g.querySelectorAll('.tb-r')],
                ey: g.querySelector('.tb-ey'),
                lid: g.querySelector('.tb-lid'),
                pu: g.querySelector('.tb-pu'),
                ds: [],
                ov: '',
                hv: '',
                rv: '',
                eo: '',
            };
            B.cur = keep
                ? Object.assign(old[k].cur, {
                      h: s.varH ? old[k].cur.h : s.h,
                      w: s.varW ? old[k].cur.w : s.w,
                  })
                : rest(cx, k, 1);
            return B;
        });
        inst.B.forEach((B) => inst.svg.appendChild(B.g));
        inst.T = null;
        if (toolOn(cx)) {
            const g = inst.B[cx.toolHost].g.querySelector('.tb-tg');
            inst.T = {g, ic: [...g.querySelectorAll('.tb-ti')], cur: {ts: 0, tf: 1}, ti: -1};
        }
    }
    function mount(host, opt = {}) {
        const svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('viewBox', VB);
        svg.setAttribute('fill', 'none');
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('class', 'tb-svg' + (opt.cls ? ' ' + opt.cls : ''));
        host.appendChild(svg);
        const inst = {
            svg,
            host,
            state: opt.state || 'idle',
            t0: now(),
            auto: opt.auto || '',
            autoReturn: !!opt.autoReturn,
            seed: Math.random() * 10,
            onState: opt.onState || null,
            P: opt.P ? Object.assign({}, params, opt.P) : null,
        };
        build(inst);
        INST.add(inst);
        return inst;
    }
    function setState(inst, s) {
        if (
            inst.state === 'thinking' &&
            s !== 'thinking' &&
            inst.cx.form === 'pair' &&
            inst.order[0] !== 0
        ) {
            /* после Thinking блоки возвращаются на свои места коротким прыжком */
            inst.ret = {
                t0: now(),
                xs: inst.B.map((B) => B.cur.x),
                pps: inst.B.map((B) => B.cur.pp),
                hop: inst.order[0],
            };
            inst.order = [0, 1];
            inst.svg.appendChild(inst.B[inst.ret.hop].g);
        }
        inst.state = s;
        inst.t0 = now();
        inst.lastK = -1;
        if (s === 'reveal')
            inst.B.forEach((B) => {
                B.cur.sc = 0;
            });
        if (inst.onState) inst.onState(s);
    }
    function setParams(P) {
        params = Object.assign({}, params, P);
        INST.forEach((i) => {
            if (!i.P) build(i);
        });
    }
    function render(B, c) {
        const s = B.s,
            h = s.varH ? Math.max(0, c.h) : s.h,
            w = s.varW ? Math.max(1, c.w) : s.w;
        if (B.n) {
            const ds = s.d(cl(c.pp), h, w);
            B.ps.forEach((p, j) => {
                const d = ds[j % B.n];
                if (B.ds[j] !== d) {
                    p.setAttribute('d', d);
                    B.ds[j] = d;
                }
            });
        }
        B.g.setAttribute(
            'transform',
            `translate(${f(c.x)} ${f(-c.y)}) rotate(${f(c.r)}) scale(${f(c.sx * c.sc)} ${f(c.sy * c.sc)})`,
        );
        if (B.ey) {
            const [ex, ey] = eyeXY(s, {h, w, sw: c.sw});
            B.ey.setAttribute('transform', `translate(${f(ex)} ${f(ey)})`);
            if (s.eyeFade) {
                const eo = f(cl((h - 30) / 8));
                if (eo !== B.eo) {
                    B.ey.setAttribute('opacity', eo);
                    B.eo = eo;
                }
            }
            B.lid.setAttribute('transform', `scale(1 ${f(1 - 0.9 * cl(c.bl))})`);
            B.pu.setAttribute('cx', f(c.gx * 5));
            B.pu.setAttribute('cy', f(c.gy * 5));
        }
        const ov = s.sw ? f(1 - cl(c.sw)) : '0',
            hv = f(0.3 * cl(c.hl || 0)),
            rv = f(Math.min(0.85, cl(c.er)));
        if (ov !== B.ov) {
            B.os.forEach((p) => p.setAttribute('opacity', ov));
            B.ov = ov;
        }
        if (hv !== B.hv) {
            B.hs.forEach((p) => p.setAttribute('opacity', hv));
            B.hv = hv;
        }
        if (rv !== B.rv) {
            B.rs.forEach((p) => p.setAttribute('opacity', rv));
            B.rv = rv;
        }
    }
    function frame() {
        const T = now();
        INST.forEach((inst) => {
            if (!inst.svg.isConnected) {
                INST.delete(inst);
                return;
            }
            if (!inst.svg.getClientRects().length) return;
            if (inst.auto === 'hero') {
                const s = inst.host.classList.contains('reading') ? 'reading' : 'idle';
                if (s !== inst.state) setState(inst, s);
            }
            let t = T - inst.t0;
            const cx = inst.cx;
            if (inst.autoReturn && ONE[inst.state] !== undefined && t > ONE[inst.state] + 0.2) {
                setState(inst, 'idle');
                t = 0;
            }
            if (inst.state === 'thinking' && cx.form === 'pair') {
                const k = Math.floor(t / 0.9 + 1e-9);
                if (inst.lastK < 0) inst.lastK = k;
                while (inst.lastK < k) {
                    inst.order.reverse();
                    inst.lastK++;
                }
                const j = inst.B[inst.order[0]].g;
                if (inst.svg.lastChild !== j) inst.svg.appendChild(j);
            }
            const R = inst.ret,
                q = R ? cl((T - R.t0) / 0.45) : 1;
            inst.B.forEach((B, k) => {
                const i = cx.form === 'pair' ? inst.order.indexOf(k) : k,
                    c = B.cur;
                adv(c, tgt(cx, inst.state, inst.order, k, i, T, t, inst.seed));
                if (R) {
                    c.x = L(R.xs[k], cx.restX(k), ease(q));
                    c.pp = L(R.pps[k], k, ease(q));
                    if (k === R.hop) c.y = Math.max(c.y, 46 * S(PI * q));
                    else c.sy *= 1 - 0.15 * S(PI * q);
                }
                render(B, c);
            });
            if (R && q >= 1) inst.ret = null;
            const Tt = inst.T;
            if (Tt) {
                const o = toolTgt(cx, inst.state, t),
                    c = Tt.cur;
                c.ts += (o.ts - c.ts) * 0.35;
                c.tf = o.tf;
                if (o.ti >= 0 && o.ti !== Tt.ti) {
                    Tt.ic.forEach((p, j) => p.setAttribute('opacity', j === o.ti ? '1' : '0'));
                    Tt.ti = o.ti;
                }
                const [a, b] = toolScale(cx, c);
                Tt.g.setAttribute('transform', `scale(${f(a)} ${f(b)})`);
            }
        });
        requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    /* ---- файлы для разработки: тот же движок, прогнанный по кадрам 60 к/с и записанный в SMIL (30 к/с) ---- */
    function sample(P, st) {
        const ck = JSON.stringify(P) + '|' + st;
        if (CACHE.has(ck)) return CACHE.get(ck);
        const cx = ctx(P),
            order = [...Array(cx.n).keys()],
            cur = cx.parts.map((s, k) => rest(cx, k, st === 'reveal' ? 0 : 1));
        const loop =
                st === 'thinking' ? (toolOn(cx) ? 3 * toolPeriod(cx) : THINK[cx.form]) : LOOP[st],
            D = loop || ONE[st] + 0.3,
            WF = loop ? Math.round(loop * 3 * 60) : 0,
            DF = Math.round(D * 60),
            fr = cx.parts.map(() => []);
        let lastK = -1;
        const tc = {ts: 0, tf: 1, ti: 0},
            tfr = [];
        for (let n = 0; n <= WF + DF; n++) {
            const T = n / 60;
            if (st === 'thinking' && cx.form === 'pair') {
                const k = Math.floor(T / 0.9 + 1e-9);
                if (lastK < 0) lastK = k;
                while (lastK < k) {
                    order.reverse();
                    lastK++;
                }
            }
            cx.parts.forEach((s, k) =>
                adv(
                    cur[k],
                    tgt(cx, st, order, k, cx.form === 'pair' ? order.indexOf(k) : k, T, T, 0),
                ),
            );
            const o = toolTgt(cx, st, T);
            tc.ts += (o.ts - tc.ts) * 0.35;
            tc.tf = o.tf;
            if (o.ti >= 0) tc.ti = o.ti;
            if (n >= WF && (n - WF) % 2 === 0) {
                cur.forEach((c, k) => fr[k].push({...c}));
                tfr.push({...tc});
            }
        }
        if (loop) {
            fr.forEach((F) => {
                F[F.length - 1] = F[0];
            });
            tfr[tfr.length - 1] = tfr[0];
        }
        const res = {cx, fr, tfr, dur: D, loop: !!loop};
        CACHE.set(ck, res);
        return res;
    }
    function slugOf(P) {
        let s;
        switch (P.form) {
            case 'bars':
                s = `loader-${P.bars}-${P.profile}`;
                break;
            case 'tiles':
                s = `tiles-${P.tiles}`;
                break;
            case 'deck':
                s = `fan-${P.cards}${P.fan === 'on' ? '-tilt' : ''}`;
                break;
            case 'brackets':
                s = `brackets-${P.brackets}`;
                break;
            case 'segments':
                s = `segments-${P.segs}`;
                break;
            default:
                s = P.left === P.right ? SLUG[P.left] : `${SLUG[P.left]}-${SLUG[P.right]}`;
        }
        return s + (P.view === 'outlined' ? '-outline' : '');
    }
    const describe = (P) =>
        P.form === 'pair' ? `${NAMES[P.left]} + ${NAMES[P.right]}` : FORMS[P.form];
    function exportSVG(key, cols, P) {
        P = P || params;
        cols = cols || DEF;
        const st = KEY[key] || key,
            {cx, fr, tfr, dur, loop} = sample(P, st),
            id = 'zk' + slugOf(P).replace(/[^a-z0-9]/g, '') + key,
            view = P.view;
        let hw = cx.t / 2 + 8,
            top = cx.h + 8;
        const tvis = tfr.some((c) => c.ts > 0.001);
        fr.forEach((F, k) => {
            const s = cx.parts[k];
            F.forEach((c) => {
                const h = s.varH ? c.h : s.h,
                    w = s.varW ? c.w : s.w;
                hw = Math.max(hw, Math.abs(c.x) + (w / 2) * Math.abs(c.sx * c.sc) + 12);
                top = Math.max(top, c.y + h * Math.abs(c.sy * c.sc) + 12);
            });
        });
        const W = f(2 * hw),
            Hh = f(top + 8);
        const tm = loop
            ? `dur="${dur}s" repeatCount="indefinite"`
            : `dur="${f(dur)}s" fill="freeze"`;
        const uniq = (v) => new Set(v).size > 1;
        const an = (attr, v) =>
            uniq(v) ? `<animate attributeName="${attr}" values="${v.join(';')}" ${tm}/>` : '';
        const at = (type, v, idn, add) =>
            !uniq(v) && v[0] === idn
                ? ''
                : `<animateTransform attributeName="transform" type="${type}" values="${uniq(v) ? v.join(';') : v[0] + ';' + v[0]}"${add ? ' additive="sum"' : ''} ${tm}/>`;
        const blk = (k) => {
            const F = fr[k],
                s = cx.parts[k],
                n = s.d(0, s.h, s.w).length;
            const ds = F.map((c) =>
                s.d(cl(c.pp), s.varH ? Math.max(0, c.h) : s.h, s.varW ? Math.max(1, c.w) : s.w),
            );
            const path = (j, col, op, stroke) => {
                const dv = ds.map((a) => a[j]);
                return `<path d="${dv[0]}" ${body(view, col, stroke)}${op ? ` opacity="${op[0]}"` : ''}>${an('d', dv)}${op ? an('opacity', op) : ''}</path>`;
            };
            let h = `<g>${at(
                'translate',
                F.map((c) => `${f(c.x)},${f(-c.y)}`),
                '0,0',
                1,
            )}${at(
                'rotate',
                F.map((c) => f(c.r)),
                '0',
                1,
            )}${at(
                'scale',
                F.map((c) => `${f(c.sx * c.sc)},${f(c.sy * c.sc)}`),
                '1,1',
                1,
            )}`;
            for (let j = 0; j < n; j++) h += path(j, `url(#${id}${k})`, null, s.stroke);
            const gray = s.sw ? F.map((c) => f(1 - cl(c.sw))) : null,
                hl = s.hlOv ? F.map((c) => f(0.3 * cl(c.hl || 0))) : null,
                red = F.map((c) => f(Math.min(0.85, cl(c.er))));
            if (gray && (uniq(gray) || gray[0] !== '0'))
                for (let j = 0; j < n; j++) h += path(j, '#4E4A4E', gray, 0);
            if (hl && (uniq(hl) || hl[0] !== '0'))
                for (let j = 0; j < n; j++) h += path(j, '#FFFFFF', hl, 0);
            if (uniq(red) || red[0] !== '0')
                for (let j = 0; j < n; j++) h += path(j, '#E5325D', red, s.stroke);
            if (s.eye) {
                const ex = F.map((c) => {
                    const p = eyeXY(s, {
                        h: s.varH ? Math.max(0, c.h) : s.h,
                        w: s.varW ? c.w : s.w,
                        sw: c.sw,
                    });
                    return `${f(p[0])},${f(p[1])}`;
                });
                const lid = F.map((c) => `1,${f(Math.max(0.06, 1 - 0.9 * cl(c.bl)))}`),
                    px = F.map((c) => f(c.gx * 5)),
                    py = F.map((c) => f(c.gy * 5)),
                    eo = s.eyeFade ? F.map((c) => f(cl((c.h - 30) / 8))) : null;
                h +=
                    `<g transform="translate(${ex[0].replace(',', ' ')})"${eo ? ` opacity="${eo[0]}"` : ''}>${uniq(ex) ? at('translate', ex, '', 0) : ''}${eo ? an('opacity', eo) : ''}<g>${at('scale', lid, '1,1', 0)}` +
                    `<circle r="13" ${paint('eye', cols)}/><circle r="6.5" cx="${px[0]}" cy="${py[0]}" ${paint('pup', cols)}>${an('cx', px)}${an('cy', py)}</circle></g></g>`;
            }
            if (k === cx.toolHost && tvis) {
                const sc = tfr.map((c) => toolScale(cx, c).map(f).join(','));
                h +=
                    `<g transform="translate(0 ${f(-s.h / 2)})"><g transform="scale(${sc[0].replace(',', ' ')})">${uniq(sc) ? at('scale', sc, '', 0) : ''}` +
                    TOOLS.map((kk, j) => {
                        const op = tfr.map((c) => (c.ti === j && c.ts > 0.001 ? '1' : '0'));
                        return `<path fill-rule="evenodd" ${paint('eye', cols)} transform="translate(-8 -8)" d="${TOOL_ICONS[kk]}" opacity="${op[0]}">${uniq(op) ? `<animate attributeName="opacity" values="${op.join(';')}" calcMode="discrete" ${tm}/>` : ''}</path>`;
                    }).join('') +
                    `</g></g>`;
            }
            return h + '</g>';
        };
        return (
            `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${Hh}" viewBox="${f(-hw)} ${f(-top)} ${W} ${Hh}" fill="none">` +
            `<title>Gravity UI mascot — ${describe(P)} — ${key}</title><defs>${gradDefs(cx, id, cols)}</defs>${cx.parts.map((s, k) => blk(k)).join('')}</svg>`
        );
    }
    /* статичная поза: плитки форм, шапка чата (цвета — из --zk-*) */
    function staticSVG(P, {cls = ''} = {}) {
        const cx = ctx(Object.assign({}, params, P)),
            id = 'tbs' + ++uid,
            view = P.view || params.view;
        let out = '';
        cx.parts.forEach((s, k) => {
            const [ex, ey] = eyeXY(s, {h: s.h, w: s.w, sw: 1});
            out +=
                `<g transform="translate(${f(cx.restX(k))} ${f(-(s.by || 0))}) rotate(${f(s.r0 || 0)})">` +
                s
                    .d(cx.form === 'pair' ? k : 0, s.h, s.w)
                    .map((d) => `<path d="${d}" ${body(view, `url(#${id}${k})`, s.stroke)}/>`)
                    .join('') +
                (s.eye
                    ? `<circle cx="${f(ex)}" cy="${f(ey)}" r="13" ${paint('eye')}/><circle cx="${f(ex)}" cy="${f(ey)}" r="6.5" ${paint('pup')}/>`
                    : '') +
                `</g>`;
        });
        const hw = cx.t / 2 + 6,
            top = cx.h + 6;
        return `<svg ${cls ? `class="${cls}" ` : ''}viewBox="${f(-hw)} ${f(-top)} ${f(2 * hw)} ${f(top + 8)}" fill="none" aria-hidden="true"><defs>${gradDefs(cx, id, null)}</defs>${out}</svg>`;
    }
    /* один блок — иконка в выборе блоков пары */
    function blockIcon(type, {cls = ''} = {}) {
        const s = blockShape(type, {ratio: 'wide', radius: 'regular'}),
            id = 'tbb' + ++uid,
            ex = s.sw ? 13 : s.e[0];
        return (
            `<svg ${cls ? `class="${cls}" ` : ''}viewBox="${f(-s.w / 2 - 3)} ${f(-s.h - 3)} ${f(s.w + 6)} ${f(s.h + 8)}" fill="none" aria-hidden="true"><defs>${grad1(id, [-s.w / 2, -s.h, s.w, s.h], 0, 0, null)}</defs>` +
            s
                .d(0, s.h)
                .map((d) => `<path d="${d}" fill="url(#${id})"/>`)
                .join('') +
            `<circle cx="${ex}" cy="${f(s.e[1])}" r="13" ${paint('eye')}/><circle cx="${ex}" cy="${f(s.e[1])}" r="6.5" ${paint('pup')}/></svg>`
        );
    }
    function code(P) {
        const tail = `radius="${P.radius}" spacing={${P.seam}} view="${P.view}" />`;
        switch (P.form) {
            case 'bars':
                return `<GravityMascot form="loader" bars={${P.bars}} profile="${P.profile}" ${tail}`;
            case 'tiles':
                return `<GravityMascot form="tiles" tiles={${P.tiles}} icon={${P.tool === 'on'}} ${tail}`;
            case 'deck':
                return `<GravityMascot form="fan" cards={${P.cards}} tilt={${P.fan === 'on'}} ${tail}`;
            case 'brackets':
                return `<GravityMascot form="brackets" brackets="${P.brackets}" ${tail}`;
            case 'segments':
                return `<GravityMascot form="segments" segments={${P.segs}} icon={${P.tool === 'on' && +P.segs > 2}} ${tail}`;
            default:
                return `<GravityMascot form="pair" left="${SLUG[P.left]}" right="${SLUG[P.right]}" ratio="${P.ratio}" ${tail}`;
        }
    }
    return {
        ctx,
        rest,
        tgt,
        eyeXY,
        gradDefs,
        body,
        paint,
        mount,
        setState,
        setParams,
        staticSVG,
        blockIcon,
        exportSVG,
        code,
        NAMES,
        FORMS,
        slug: () => slugOf(params),
        get params() {
            return params;
        },
    };
})();
