import {type RefObject, createContext, useContext, useEffect, useRef} from 'react';

export const DiplodocRuntimeContext = createContext<'builtin' | 'external'>('builtin');

export function useDiplodocRuntime(containerRef: RefObject<HTMLDivElement | null>) {
    const runtime = useContext(DiplodocRuntimeContext);
    const initialized = useRef(false);

    // Check the committed DOM so streaming updates can reuse already initialized blocks.
    useEffect(() => {
        if (runtime === 'external') {
            return undefined;
        }
        const wideBlock = containerRef.current?.querySelector(
            '[wide-content]:not(.wide-element-wrapper > [wide-content])',
        );
        if (initialized.current && !wideBlock) {
            return undefined;
        }
        let active = true;
        import('../markdown/diplodocRuntime.js')
            .then(({patchWideContent}) => {
                initialized.current = true;
                if (active && wideBlock?.isConnected) {
                    patchWideContent();
                }
            })
            .catch(() => {
                // Markdown remains readable if the optional interaction script fails to load.
            });
        return () => {
            active = false;
        };
    });
}
