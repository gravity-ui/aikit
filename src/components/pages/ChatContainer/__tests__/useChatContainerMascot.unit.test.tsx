import {act, renderHook} from '@testing-library/react';

import type {ChatStatus} from '../../../../types';
import type {MascotConfig} from '../types';
import {useChatContainerMascot} from '../useChatContainerMascot';

describe('useChatContainerMascot playback duration', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    test.each<{name: string; config: MascotConfig; duration: number}>([
        {name: 'built-in artwork', config: {}, duration: 920},
        {name: 'custom renderer', config: {renderMascot: () => null}, duration: 600},
        {name: 'custom artwork', config: {mascots: {chat: {done: 'Custom done'}}}, duration: 600},
        {name: 'explicit duration', config: {onceDurations: {done: 1234}}, duration: 1234},
    ])('keeps done active for $duration ms with $name', ({config, duration}) => {
        const {result, rerender} = renderHook(
            ({status}: {status: ChatStatus}) =>
                useChatContainerMascot({
                    config,
                    showMascot: true,
                    view: 'chat',
                    status,
                    messagesCount: 1,
                    promptInputKey: 0,
                }),
            {initialProps: {status: 'submitted'}},
        );

        rerender({status: 'ready'});
        expect(result.current.state).toBe('done');
        act(() => jest.advanceTimersByTime(duration - 1));
        expect(result.current.state).toBe('done');
        act(() => jest.advanceTimersByTime(1));
        expect(result.current.state).toBe('idle');
    });
});
