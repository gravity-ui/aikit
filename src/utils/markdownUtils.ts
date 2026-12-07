import defaultTransformPlugins from '@diplodoc/transform/lib/plugins.js';
import {OptionsType} from '@diplodoc/transform/lib/typings';

import {markdownMermaidPlugin} from './markdownMermaidPlugin';
import {markdownTableWrapPlugin} from './markdownTableWrapPlugin';

export function areOptionsEqual(prev?: OptionsType, next?: OptionsType): boolean {
    if (prev === next) {
        return true;
    }
    if (!prev || !next) {
        return false;
    }
    const prevKeys = Object.keys(prev);
    const nextKeys = Object.keys(next);
    if (prevKeys.length !== nextKeys.length) {
        return false;
    }
    for (const key of prevKeys) {
        if (prev[key] !== next[key]) {
            return false;
        }
    }
    return true;
}

/**
 * Adds the AIKit table and optional Mermaid plugins and restores @diplodoc/transform defaults.
 * Explicit `plugins` in transform options replace defaults — user plugins are appended after.
 */
export function mergeMarkdownTransformOptions(
    options?: OptionsType,
    enableMermaid = false,
): OptionsType {
    const userPlugins = options?.plugins ?? [];
    // Transform 5 disables general Markdown attributes by default. Keep the Transform 4 behavior.
    const optionsWithDefaults = {enableMarkdownAttrs: true, ...options};

    return {
        ...optionsWithDefaults,
        plugins: [
            markdownTableWrapPlugin,
            ...defaultTransformPlugins,
            ...(enableMermaid ? [markdownMermaidPlugin] : []),
            ...userPlugins,
        ],
    };
}
