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
