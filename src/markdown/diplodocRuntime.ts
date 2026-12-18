import '@diplodoc/transform/dist/js/yfm.js';

export function patchWideContent() {
    // Before load, Diplodoc's own load listener handles the first pass.
    if (
        document.readyState === 'complete' &&
        'patchAfterRender' in window &&
        typeof window.patchAfterRender === 'function'
    ) {
        window.patchAfterRender();
    }
}
