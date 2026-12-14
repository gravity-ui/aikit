import {Suspense, lazy} from 'react';

import {
    MASCOT_STATES,
    type MascotCollection,
    type MascotState,
    type MascotView,
} from '../../../types/mascot';
import {block} from '../../../utils/cn';

import type {BuiltInMascotConfig} from './builtInMascot';

import './GravityMascot.scss';

const b = block('chat-container');
const LazyGravityMascotRenderer = lazy(() =>
    import('./GravityMascotRenderer.js').then(({GravityMascotRenderer}) => ({
        default: GravityMascotRenderer,
    })),
);

export interface GravityMascotProps {
    state: MascotState;
    view: MascotView;
    appearance?: BuiltInMascotConfig;
}

/** Internal renderer for the bundled Gravity mascot. */
function GravityMascot({state, view, appearance}: GravityMascotProps) {
    return (
        <Suspense fallback={<div className={b('default-mascot', {view})} aria-hidden="true" />}>
            <LazyGravityMascotRenderer state={state} view={view} appearance={appearance} />
        </Suspense>
    );
}

export function createGravityMascots(appearance?: BuiltInMascotConfig): MascotCollection {
    return {
        hero: {
            idle: <GravityMascot state="idle" view="hero" appearance={appearance} />,
            reading: <GravityMascot state="reading" view="hero" appearance={appearance} />,
        },
        chat: Object.fromEntries(
            MASCOT_STATES.map((state) => [
                state,
                <GravityMascot key={state} state={state} view="chat" appearance={appearance} />,
            ]),
        ),
    };
}
