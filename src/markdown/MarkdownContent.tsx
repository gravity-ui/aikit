'use client';

import {createContext, useContext} from 'react';

import {MarkdownContext} from './MarkdownProvider';
import type {MarkdownRendererProps as SlotProps} from './types';

// Keep existing per-message options available to the opt-in adapter only.
export const MessageOptionsContext = createContext<
    Pick<SlotProps, 'transformOptions' | 'mermaidOptions' | 'mdxOptions'>
>({});

export function MarkdownContent({
    transformOptions,
    mermaidOptions,
    mdxOptions,
    mdxContext,
    ...props
}: SlotProps) {
    const Renderer = useContext(MarkdownContext);
    if (!Renderer) {
        throw new Error(
            'AIKit: Markdown requires a renderer. Wrap the chat in <MarkdownProvider renderer={YourRenderer}> or import DiplodocProvider from @gravity-ui/aikit/markdown/diplodoc.',
        );
    }
    return (
        <MessageOptionsContext.Provider value={{transformOptions, mermaidOptions, mdxOptions}}>
            <Renderer {...props} context={mdxContext} />
        </MessageOptionsContext.Provider>
    );
}
