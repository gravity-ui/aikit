'use client';

import {type ComponentType, type HTMLAttributes, type ReactNode, createContext} from 'react';

/** Engine-independent input shared by all Markdown renderers. */
export interface MarkdownRendererProps {
    content: string;
    className?: string;
    qa?: string;
    shouldParseIncompleteMarkdown?: boolean;
    openLinksInNewTab?: boolean;
    extraProps?: HTMLAttributes<HTMLDivElement>;
    context?: Record<string, unknown>;
}

export interface MarkdownProviderProps {
    renderer: ComponentType<MarkdownRendererProps>;
    children: ReactNode;
}

export const MarkdownContext = createContext<ComponentType<MarkdownRendererProps> | undefined>(
    undefined,
);

export function MarkdownProvider({renderer, children}: MarkdownProviderProps) {
    return <MarkdownContext.Provider value={renderer}>{children}</MarkdownContext.Provider>;
}
