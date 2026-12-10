import {type CSSProperties, lazy, useId, useSyncExternalStore} from 'react';

import {block} from '../../../utils/cn';

import type {GravityMascotProps} from './GravityMascot';
import type {BuiltInMascotBlur, BuiltInMascotShape} from './builtInMascot';
import type {GravityMascotAsset} from './gravityMascotAsset';
import {gravityMascotPresets} from './gravityMascotPresets';

const b = block('chat-container');
const reducedMotionQuery = '(prefers-reduced-motion: reduce)';

function subscribeToReducedMotion(callback: () => void) {
    const media = window.matchMedia(reducedMotionQuery);
    media.addEventListener('change', callback);
    return () => media.removeEventListener('change', callback);
}

function getReducedMotion() {
    return window.matchMedia(reducedMotionQuery).matches;
}

function getServerReducedMotion() {
    return true;
}

type MascotSvgProps = Pick<GravityMascotProps, 'state' | 'view'> & {
    shape: BuiltInMascotShape;
    blur: BuiltInMascotBlur;
    style: CSSProperties;
};

function MascotSvg({
    asset,
    state,
    view,
    shape,
    blur,
    style,
}: MascotSvgProps & {asset: GravityMascotAsset}) {
    const id = `gravity-mascot-${useId().replace(/:/g, '')}`;
    const reducedMotion = useSyncExternalStore(
        subscribeToReducedMotion,
        getReducedMotion,
        getServerReducedMotion,
    );
    const stillState =
        state === 'reading' || state === 'sleeping' || state === 'listening' ? state : 'idle';
    const artwork = reducedMotion ? asset.still[stillState] : asset.motion[state];
    const stateClass = `${view}${state[0].toUpperCase()}${state.slice(1)}`;

    return (
        <div className={b('default-mascot', {view, blur})} style={style} aria-hidden="true">
            <svg
                key={`${state}-${reducedMotion}`}
                className={`g-aikit-mascot-${stateClass}`}
                data-shape={shape}
                data-state={state}
                viewBox={asset.viewBox}
                focusable="false"
                // The SVG markup comes from bundled, generated assets. Props only set CSS colors.
                dangerouslySetInnerHTML={{__html: artwork.replace(/__MASCOT_ID__/g, id)}}
            />
        </div>
    );
}

function lazyShape(load: () => Promise<{asset: GravityMascotAsset}>) {
    return lazy(async () => {
        const {asset} = await load();
        return {
            default: function LoadedMascotShape(props: MascotSvgProps) {
                return <MascotSvg asset={asset} {...props} />;
            },
        };
    });
}

const shapes = {
    pair: lazyShape(() => import('./gravityMascotAssets/pair.js')),
    brackets: lazyShape(() => import('./gravityMascotAssets/brackets.js')),
    tiles: lazyShape(() => import('./gravityMascotAssets/tiles.js')),
    loader: lazyShape(() => import('./gravityMascotAssets/loader.js')),
    fan: lazyShape(() => import('./gravityMascotAssets/fan.js')),
    segments: lazyShape(() => import('./gravityMascotAssets/segments.js')),
};

export function GravityMascotRenderer({state, view, appearance}: GravityMascotProps) {
    const preset = gravityMascotPresets[appearance?.role ?? 'assistant'];
    const shape = appearance?.shape ?? preset.shape;
    const Shape = shapes[shape];
    const colors = appearance?.colors;
    const style = {
        '--mascot-body-center':
            colors?.bodyCenter ?? `var(--g-aikit-mascot-body-center-color, ${preset.bodyCenter})`,
        '--mascot-body-edge':
            colors?.bodyEdge ?? `var(--g-aikit-mascot-body-edge-color, ${preset.bodyEdge})`,
        '--mascot-eye': colors?.eye ?? 'var(--g-aikit-mascot-eye-color, #fff)',
        '--mascot-pupil': colors?.pupil ?? 'var(--g-aikit-mascot-pupil-color, #000)',
    } as CSSProperties;

    return (
        <Shape
            state={state}
            view={view}
            shape={shape}
            blur={appearance?.blur ?? 'none'}
            style={style}
        />
    );
}
