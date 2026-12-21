'use client';

import {type ReactNode, useContext} from 'react';

import {MarkdownRenderer} from '../../components/atoms/MarkdownRenderer';
import {DiplodocRuntimeContext} from '../../hooks/useDiplodocRuntime';
import {MessageOptionsContext} from '../MarkdownContent';
import {
    type MarkdownRendererProps as CommonRendererProps,
    MarkdownProvider,
} from '../MarkdownProvider';

export {
    MarkdownRenderer,
    MdxDataContext,
    useMdxContext,
} from '../../components/atoms/MarkdownRenderer';
export type {MarkdownRendererProps, MarkdownRendererMdxOptions, MermaidOptions} from '../types';

export function DiplodocRenderer({context, ...props}: CommonRendererProps) {
    const options = useContext(MessageOptionsContext);
    return <MarkdownRenderer {...props} {...options} mdxContext={context} />;
}

export interface DiplodocProviderProps {
    children: ReactNode;
    /** Select external if the application installs the document-wide handlers. */
    runtime?: 'builtin' | 'external';
}

export function DiplodocProvider({children, runtime}: DiplodocProviderProps) {
    const inherited = useContext(DiplodocRuntimeContext);
    return (
        <DiplodocRuntimeContext.Provider value={runtime ?? inherited}>
            <MarkdownProvider renderer={DiplodocRenderer}>{children}</MarkdownProvider>
        </DiplodocRuntimeContext.Provider>
    );
}
