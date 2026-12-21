import '@diplodoc/transform/dist/js/_yfm-only.js';
import '@diplodoc/transform/dist/js/base.js';

import {MarkdownProvider} from '../../../../markdown/MarkdownProvider';
import {MarkdownRenderer} from '../MarkdownRenderer';

export function ExternalRuntime({content}: {content: string}) {
    return (
        <MarkdownProvider renderer={MarkdownRenderer} diplodocRuntime="external">
            <MarkdownProvider renderer={MarkdownRenderer}>
                <MarkdownRenderer content={content} />
            </MarkdownProvider>
        </MarkdownProvider>
    );
}
