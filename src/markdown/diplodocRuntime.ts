import '@diplodoc/transform/dist/js/yfm.js';

// The lazy runtime may have missed the load event that initializes wide content.
if (
    document.readyState === 'complete' &&
    'patchAfterRender' in window &&
    typeof window.patchAfterRender === 'function'
) {
    window.patchAfterRender();
}
