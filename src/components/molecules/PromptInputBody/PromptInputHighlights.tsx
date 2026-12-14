import {Fragment, useLayoutEffect, useRef} from 'react';
import type {RefObject} from 'react';

import type {PromptInlineContextRange} from '../../../types';
import {block} from '../../../utils/cn';

const b = block('prompt-input-body');

// Mirror text metrics while leaving editing, selection and assistive technology to the textarea.
const TEXT_LAYOUT_PROPERTIES = [
    'direction',
    'font',
    'font-kerning',
    'font-feature-settings',
    'font-variation-settings',
    'letter-spacing',
    'word-spacing',
    'tab-size',
    'text-align',
    'text-indent',
    'text-transform',
    'line-height',
    'white-space',
    'overflow-wrap',
    'word-break',
    'padding',
] as const;

export function PromptInputHighlights({
    inputRef,
    ranges,
    value,
}: {
    inputRef: RefObject<HTMLTextAreaElement>;
    ranges: readonly PromptInlineContextRange[];
    value: string;
}) {
    const layerRef = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        const input = inputRef.current;
        const layer = layerRef.current;
        const container = layer?.parentElement;
        const browser = input?.ownerDocument.defaultView;
        if (!input || !layer || !container || !browser) {
            return undefined;
        }
        const syncScroll = () => {
            layer.scrollLeft = input.scrollLeft;
            layer.scrollTop = input.scrollTop;
        };
        const syncLayout = () => {
            const style = browser.getComputedStyle(input);
            for (const property of TEXT_LAYOUT_PROPERTIES) {
                layer.style.setProperty(property, style.getPropertyValue(property));
            }
            const bounds = input.getBoundingClientRect();
            const parentBounds = container.getBoundingClientRect();
            layer.style.left = `${bounds.left - parentBounds.left + input.clientLeft}px`;
            layer.style.top = `${bounds.top - parentBounds.top + input.clientTop}px`;
            layer.style.width = `${input.clientWidth}px`;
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
    }, [inputRef, value]);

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
