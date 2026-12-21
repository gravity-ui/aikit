import '@diplodoc/transform/dist/js/_yfm-only.js';
import '@diplodoc/transform/dist/js/base.js';

import {DiplodocProvider} from '../../../../markdown/diplodoc';
import {MarkdownRenderer} from '../MarkdownRenderer';

export function ExternalRuntime() {
    return (
        <DiplodocProvider runtime="external">
            <DiplodocProvider>
                <MarkdownRenderer content="**Host runtime**" />
            </DiplodocProvider>
        </DiplodocProvider>
    );
}
