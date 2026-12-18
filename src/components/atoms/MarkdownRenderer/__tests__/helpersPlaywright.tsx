import {useState} from 'react';

import {Button} from '@gravity-ui/uikit';
import {composeStories} from '@storybook/react';

import * as DefaultMarkdownRendererStories from '../__stories__/MarkdownRenderer.stories';

export const MarkdownRendererStories = composeStories(DefaultMarkdownRendererStories);

export function StreamingMarkdown({content, chunk}: {content: string; chunk: string}) {
    const [markdown, setMarkdown] = useState(content);
    return (
        <div>
            <Button onClick={() => setMarkdown((cur) => cur + chunk)}>Append</Button>
            <MarkdownRendererStories.Playground content={markdown} />
        </div>
    );
}
