import {useContext, useEffect, useMemo, useRef} from 'react';

import {isWithMdxArtifacts} from '@diplodoc/mdx-extension';
import type {MdxArtifacts} from '@diplodoc/mdx-extension';
import transform from '@diplodoc/transform';
import {OptionsType} from '@diplodoc/transform/lib/typings';

import {DiplodocRuntimeContext} from '../markdown/MarkdownProvider';
import {areOptionsEqual, mergeMarkdownTransformOptions} from '../utils/markdownUtils';
import {parseMarkdownIntoBlocks} from '../utils/parse-blocks';

export interface MarkdownTransformResult {
    html: string;
    mdxArtifacts?: MdxArtifacts;
}

export function useMarkdownTransform(
    content: string,
    options?: OptionsType,
    enableMdx = false,
    enableMermaid = false,
): MarkdownTransformResult {
    const runtime = useContext(DiplodocRuntimeContext);
    const cacheRef = useRef<Map<string, string>>(new Map());
    const prevOptionsRef = useRef<OptionsType | undefined>(options);

    const prevEnableMermaidRef = useRef(enableMermaid);
    const lastMdxResultRef = useRef<MarkdownTransformResult | null>(null);

    const transformed = useMemo(() => {
        if (!content) {
            return {html: ''};
        }

        const optionsChanged = !areOptionsEqual(prevOptionsRef.current, options);
        if (optionsChanged || prevEnableMermaidRef.current !== enableMermaid) {
            prevEnableMermaidRef.current = enableMermaid;
            cacheRef.current.clear();
            lastMdxResultRef.current = null;
            prevOptionsRef.current = options;
        }

        const transformOptions = mergeMarkdownTransformOptions(options, enableMermaid);

        // MDX components (and their collected artifacts) can span multiple markdown
        // blocks, so the block-level caching used for streaming would break artifact
        // collection. Transform the whole content in a single pass when MDX is enabled.
        if (enableMdx) {
            try {
                const {result} = transform(content, transformOptions);
                isWithMdxArtifacts(result);

                const mdxResult: MarkdownTransformResult = {
                    html: result.html ?? '',
                    mdxArtifacts: result.mdxArtifacts,
                };

                lastMdxResultRef.current = mdxResult;

                return mdxResult;
            } catch {
                return lastMdxResultRef.current ?? {html: ''};
            }
        }

        try {
            const blocks = parseMarkdownIntoBlocks(content);
            const cache = cacheRef.current;
            const htmlParts: string[] = [];

            for (const block of blocks) {
                let html = cache.get(block);
                if (html === undefined) {
                    try {
                        const result = transform(block, transformOptions);
                        html = result.result.html;
                        cache.set(block, html);
                    } catch {
                        html = '';
                    }
                }
                htmlParts.push(html);
            }

            const currentBlocksSet = new Set(blocks);
            for (const key of cache.keys()) {
                if (!currentBlocksSet.has(key)) {
                    cache.delete(key);
                }
            }

            return {html: htmlParts.join('')};
        } catch {
            return {html: ''};
        }
    }, [content, options, enableMdx, enableMermaid]);

    // Only wide markup needs another document scan as the response streams.
    const wideHtml = transformed.html.includes('wide-content') ? transformed.html : '';
    useEffect(() => {
        if (runtime === 'external') {
            return undefined;
        }
        let active = true;
        import('../markdown/diplodocRuntime.js')
            .then(({patchWideContent}) => {
                if (active && wideHtml) {
                    patchWideContent();
                }
            })
            .catch(() => {
                // Markdown remains readable if the optional interaction script fails to load.
            });
        return () => {
            active = false;
        };
    }, [runtime, wideHtml]);

    return transformed;
}
