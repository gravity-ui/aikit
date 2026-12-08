import {useState} from 'react';

import {Button} from '@gravity-ui/uikit';
import {composeStories} from '@storybook/react';

import type {ThinkingMessageProps} from '..';
import * as DefaultThinkingMessageStories from '../__stories__/ThinkingMessage.stories';

export const ThinkingMessageStories = composeStories(DefaultThinkingMessageStories);

export function StreamingThinkingMessage({
    title,
    nextTitle,
    ...props
}: ThinkingMessageProps & {nextTitle: string}) {
    const [progress, setProgress] = useState(title);

    return (
        <div>
            <Button onClick={() => setProgress(nextTitle)}>Update progress</Button>
            <ThinkingMessageStories.Playground {...props} title={progress} />
        </div>
    );
}
