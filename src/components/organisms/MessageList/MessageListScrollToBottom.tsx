import {type RefObject, useEffect, useState} from 'react';

import {useChatViewActivity} from '../../../hooks/ChatViewActivity';
import {block} from '../../../utils/cn';
import {observeScrollContent} from '../../../utils/observeScrollContent';
import {ScrollToBottomButton} from '../../atoms/ScrollToBottomButton';

const b = block('message-list');
const SCROLL_BUTTON_THRESHOLD = 24;

export function MessageListScrollToBottom({
    viewport,
    streaming,
    onScrollToLatest,
}: {
    viewport: HTMLElement | RefObject<HTMLElement>;
    streaming: boolean;
    onScrollToLatest: () => void;
}) {
    const {active} = useChatViewActivity();
    const [awayFromBottom, setAwayFromBottom] = useState(false);

    useEffect(() => {
        const element = 'current' in viewport ? viewport.current : viewport;
        if (!element || !active) {
            return undefined;
        }

        const update = () => {
            const {scrollHeight, clientHeight, scrollTop} = element;
            setAwayFromBottom(
                clientHeight > 0 &&
                    scrollHeight - clientHeight - scrollTop > SCROLL_BUTTON_THRESHOLD,
            );
        };
        update();
        element.addEventListener('scroll', update, {passive: true});
        const stopObserving =
            typeof ResizeObserver === 'undefined'
                ? undefined
                : observeScrollContent(element, update);

        return () => {
            stopObserving?.();
            element.removeEventListener('scroll', update);
        };
    }, [active, viewport]);

    if (!active || !awayFromBottom) {
        return null;
    }

    return (
        <ScrollToBottomButton
            className={b('scroll-to-bottom')}
            streaming={streaming}
            onClick={(event) => {
                if (event.detail === 0) {
                    const element = 'current' in viewport ? viewport.current : viewport;
                    element?.focus({preventScroll: true});
                }
                onScrollToLatest();
            }}
        />
    );
}
