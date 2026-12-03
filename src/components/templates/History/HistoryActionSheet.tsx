import type {TouchEvent} from 'react';

import {Sheet, type SheetProps} from '@gravity-ui/uikit';

function stopTouchPropagation(event: TouchEvent) {
    event.stopPropagation();
}

export function HistoryActionSheet(props: SheetProps) {
    return (
        <div
            style={{display: 'contents'}}
            onTouchStart={stopTouchPropagation}
            onTouchMove={stopTouchPropagation}
            onTouchEnd={stopTouchPropagation}
            onTouchCancel={stopTouchPropagation}
        >
            <Sheet {...props} />
        </div>
    );
}
