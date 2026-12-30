import {useLayoutEffect, useRef} from 'react';

import type {TextAreaProps} from '@gravity-ui/uikit';

import {block} from '../../../utils/cn';

import {i18n} from './i18n';
import {isTouchDevice} from './isTouchDevice';
import {syncTextLayer} from './syncTextLayer';

const b = block('prompt-input-body');

export function PromptInputSuggestionHint({
    input,
    suggestion,
    size,
}: {
    input: HTMLTextAreaElement;
    suggestion: string;
    size: TextAreaProps['size'];
}) {
    const {t} = i18n.useTranslation();
    const layerRef = useRef<HTMLDivElement>(null);
    const hint = t(isTouchDevice() ? 'suggestion-hint-space' : 'suggestion-hint-arrow');

    useLayoutEffect(() => {
        const layer = layerRef.current;
        if (!layer) {
            return undefined;
        }
        const syncLayout = () => {
            syncTextLayer(layer, input);
            layer.style.maxHeight = '';
            const {maxHeight} = getComputedStyle(input);
            const height = maxHeight.endsWith('px')
                ? Math.min(layer.offsetHeight, parseFloat(maxHeight))
                : layer.offsetHeight;
            input.style.setProperty('--_--suggestion-height', `${height}px`);
            layer.style.maxHeight = `${input.clientHeight}px`;
        };
        syncLayout();
        const observer =
            typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(syncLayout);
        observer?.observe(input);
        return () => {
            observer?.disconnect();
            input.style.removeProperty('--_--suggestion-height');
        };
    }, [input, suggestion, size, hint]);

    return (
        <div ref={layerRef} className={b('suggestion')} aria-hidden="true">
            {suggestion}
            <div className={b('suggestion-hint', {size})}>{hint}</div>
        </div>
    );
}
