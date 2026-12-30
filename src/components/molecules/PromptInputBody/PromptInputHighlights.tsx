import {Fragment, useLayoutEffect, useRef} from 'react';

import type {PromptInlineContextRange} from '../../../types';
import {block} from '../../../utils/cn';

import {syncTextLayer} from './syncTextLayer';

const b = block('prompt-input-body');

export function PromptInputHighlights({
    input,
    ranges,
    value,
}: {
    input: HTMLTextAreaElement;
    ranges: readonly PromptInlineContextRange[];
    value: string;
}) {
    const layerRef = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        const layer = layerRef.current;
        if (!layer) {
            return undefined;
        }
        const syncScroll = () => {
            layer.scrollLeft = input.scrollLeft;
            layer.scrollTop = input.scrollTop;
        };
        const syncLayout = () => {
            syncTextLayer(layer, input);
            layer.style.height = `${input.clientHeight}px`;
            syncScroll();
        };
        syncLayout();
        input.addEventListener('scroll', syncScroll, {passive: true});
        const observer =
            typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(syncLayout);
        observer?.observe(input);
        return () => {
            observer?.disconnect();
            input.removeEventListener('scroll', syncScroll);
        };
    }, [input, value]);

    let offset = 0;
    const highlights = [...ranges]
        .sort((left, right) => left.start - right.start)
        .map(({start, end}) => {
            if (start < offset) {
                return null;
            }
            const prefix = value.slice(offset, start);
            offset = end;
            return (
                <Fragment key={start}>
                    {prefix}
                    <mark className={b('inline-context')}>{value.slice(start, end)}</mark>
                </Fragment>
            );
        });
    return (
        <div ref={layerRef} className={b('highlights')} aria-hidden="true">
            {highlights}
            {value.slice(offset)}
            {/* A trailing newline occupies a line in the textarea; keep that line scrollable here. */}
            {value.endsWith('\n') ? '\u200b' : null}
        </div>
    );
}
