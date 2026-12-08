import {forwardRef} from 'react';

import {block} from '../../../utils/cn';

import './Shimmer.scss';

export type ShimmerProps = React.PropsWithChildren<{
    className?: string;
    qa?: string;
}>;

const b = block('shimmer');

export const Shimmer = forwardRef<HTMLDivElement, ShimmerProps>(function Shimmer(props, ref) {
    const {className, qa, children} = props;

    return (
        <div ref={ref} className={b('container', className)} data-qa={qa}>
            {children}
        </div>
    );
});
