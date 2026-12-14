import type {ReactNode} from 'react';

import type {MascotState} from '../../../types/mascot';

type RenderArtwork = (id: string) => ReactNode;

export interface GravityMascotAsset {
    viewBox: string;
    still: Record<
        Extract<MascotState, 'idle' | 'reading' | 'sleeping' | 'listening'>,
        RenderArtwork
    >;
    motion: Record<MascotState, RenderArtwork>;
}
