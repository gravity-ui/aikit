/** The six role presets from the Gravity UI mascot. */
export type BuiltInMascotRole =
    | 'assistant'
    | 'developer'
    | 'analyst'
    | 'monitoring'
    | 'researcher'
    | 'orchestrator';

export type BuiltInMascotShape = 'pair' | 'brackets' | 'tiles' | 'loader' | 'fan' | 'segments';
export type BuiltInMascotBlur = 'progressive' | 'uniform' | 'none';

export interface BuiltInMascotColors {
    bodyCenter?: string;
    bodyEdge?: string;
    eye?: string;
    pupil?: string;
}

export interface BuiltInMascotConfig {
    /** Defaults to the assistant preset. */
    role?: BuiltInMascotRole;
    /** Replaces the preset's shape while retaining its palette. */
    shape?: BuiltInMascotShape;
    /** Overrides individual colors in the selected palette. */
    colors?: BuiltInMascotColors;
    /** Body blur. Defaults to progressive. */
    blur?: BuiltInMascotBlur;
}
