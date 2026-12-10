import type {MascotState} from '../../../types/mascot';

export interface GravityMascotAsset {
    viewBox: string;
    still: Record<Extract<MascotState, 'idle' | 'reading' | 'sleeping' | 'listening'>, string>;
    motion: Record<MascotState, string>;
}
