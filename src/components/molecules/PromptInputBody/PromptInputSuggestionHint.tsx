import {useLayoutEffect, useRef} from 'react';

import {block} from '../../../utils/cn';

import {i18n} from './i18n';
import {isTouchDevice} from './isTouchDevice';
import {syncTextLayer} from './syncTextLayer';

const b = block('prompt-input-body');

export function PromptInputSuggestionHint({
    input,
    suggestion,
}: {
    input: HTMLTextAreaElement;
    suggestion: string;
}) {
    const {t} = i18n.useTranslation();
    const layerRef = useRef<HTMLDivElement>(null);
    const keyName = isTouchDevice() ? t('suggestion-key-space') : 'Tab';

    useLayoutEffect(() => {
        const layer = layerRef.current;
        if (!layer) {
            return undefined;
        }
        const syncLayout = () => {
            syncTextLayer(layer, input);
            layer.style.setProperty('--_--suggestion-line-height', layer.style.lineHeight);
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
    }, [input, suggestion, keyName]);

    return (
        <div ref={layerRef} className={b('suggestion')} aria-hidden="true">
            {suggestion}
            <span className={b('suggestion-gap')}> </span>
            <span className={b('suggestion-hint')}>
                <kbd className={b('suggestion-key')}>{keyName}</kbd>
                {t('suggestion-insert')}
            </span>
        </div>
    );
}
