export const isTouchDevice = () => Boolean(window.matchMedia?.('(pointer: coarse)').matches);
