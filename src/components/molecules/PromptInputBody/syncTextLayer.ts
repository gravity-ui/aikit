// Mirror text metrics while leaving editing, selection and assistive technology to the textarea.
const TEXT_LAYOUT_PROPERTIES = [
    'direction',
    'font',
    'font-kerning',
    'font-feature-settings',
    'font-variation-settings',
    'letter-spacing',
    'word-spacing',
    'tab-size',
    'text-align',
    'text-indent',
    'text-transform',
    'line-height',
    'white-space',
    'overflow-wrap',
    'word-break',
    'padding',
] as const;

/** Aligns the text of an absolutely positioned layer with the text of the textarea. */
export function syncTextLayer(layer: HTMLElement, input: HTMLTextAreaElement) {
    const container = layer.parentElement;
    const browser = input.ownerDocument.defaultView;
    if (!container || !browser) {
        return;
    }
    const style = browser.getComputedStyle(input);
    for (const property of TEXT_LAYOUT_PROPERTIES) {
        layer.style.setProperty(property, style.getPropertyValue(property));
    }
    const bounds = input.getBoundingClientRect();
    const parentBounds = container.getBoundingClientRect();
    layer.style.setProperty('left', `${bounds.left - parentBounds.left + input.clientLeft}px`);
    layer.style.setProperty('top', `${bounds.top - parentBounds.top + input.clientTop}px`);
    layer.style.setProperty('width', `${input.clientWidth}px`);
}
