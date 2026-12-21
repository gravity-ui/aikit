import {MarkdownEditorView, useMarkdownEditor} from '@gravity-ui/markdown-editor';
import {Provider, Toaster, ToasterProvider} from '@gravity-ui/uikit';
import {createRoot} from 'react-dom/client';

import {AssistantMessage} from '@gravity-ui/aikit';
import {DiplodocProvider} from '@gravity-ui/aikit/markdown/diplodoc';

// Editor owns the Transform base and YFM handlers on this page.
function Editor() {
    const editor = useMarkdownEditor({allowHTML: false});
    return <MarkdownEditorView editor={editor} />;
}

createRoot(document.getElementById('root')).render(
    <Provider>
        <ToasterProvider toaster={new Toaster()}>
            <Editor />
        </ToasterProvider>
        <DiplodocProvider runtime="external">
            <AssistantMessage id="term" content={'[Term](*example)\n\n[*example]: Definition'} />
        </DiplodocProvider>
    </Provider>,
);
