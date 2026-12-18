import {memo} from 'react';

interface MarkdownBlockProps {
    html: string;
}

export const MarkdownBlock = memo(function MarkdownBlock({html}: MarkdownBlockProps) {
    return <div dangerouslySetInnerHTML={{__html: html}} />;
});
