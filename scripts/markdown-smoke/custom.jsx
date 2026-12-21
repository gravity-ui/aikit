import {Provider} from '@gravity-ui/uikit';
import {createRoot} from 'react-dom/client';

import {AssistantMessage, MarkdownProvider} from '@gravity-ui/aikit';

function CustomRenderer({content}) {
    return <output>{content}</output>;
}

createRoot(document.getElementById('root')).render(
    <Provider>
        <MarkdownProvider renderer={CustomRenderer}>
            <AssistantMessage id="custom" content="**Raw Markdown**" />
        </MarkdownProvider>
    </Provider>,
);
