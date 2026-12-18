import {useState} from 'react';

import {composeStories} from '@storybook/react';

import {MarkdownRenderer} from '../MarkdownRenderer';
import * as DefaultMarkdownRendererStories from '../__stories__/MarkdownRenderer.stories';

export const MarkdownRendererStories = composeStories(DefaultMarkdownRendererStories);

export function WideMessageUpdates() {
    const [content, setContent] = useState('');
    return (
        <div>
            <MarkdownRenderer content="Initial message" />
            <button type="button" onClick={() => setContent('New message')}>
                Add message
            </button>
            <button type="button" onClick={() => setContent('Streamed update')}>
                Update message
            </button>
            {content && <MarkdownRenderer content={content + ' {wide-content=true}'} />}
        </div>
    );
}
