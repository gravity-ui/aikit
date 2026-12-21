import {Provider} from '@gravity-ui/uikit';
import {createRoot} from 'react-dom/client';

import {AssistantMessage} from '@gravity-ui/aikit';
import {DiplodocProvider, MarkdownRenderer} from '@gravity-ui/aikit/markdown/diplodoc';

function Badge({title}) {
    return <mark>{title}</mark>;
}

createRoot(document.getElementById('root')).render(
    <Provider>
        <DiplodocProvider>
            <AssistantMessage
                id="mdx"
                content={'<Badge title="Rendered MDX" />'}
                mdxOptions={{components: {Badge}}}
            />
            <AssistantMessage
                id="diagram"
                content={'```mermaid\ngraph TD\nA-->B\n```'}
                mermaidOptions={{load: () => import('mermaid')}}
            />
            <MarkdownRenderer content={'{% cut "Open cut" %}\n\nHidden text\n\n{% endcut %}'} />
            <MarkdownRenderer
                content={
                    '{% list tabs %}\n\n- One\n\n    Content A\n\n- Two\n\n    Content B\n\n{% endlist %}'
                }
            />
            <MarkdownRenderer content="Wide block {wide-content=true}" />
        </DiplodocProvider>
    </Provider>,
);
