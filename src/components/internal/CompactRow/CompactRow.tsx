import {type ReactNode, useCallback, useContext, useEffect, useRef, useState} from 'react';

import {ChevronRight} from '@gravity-ui/icons';
import {Icon, Tooltip, useResizeObserver} from '@gravity-ui/uikit';

import {LayoutChangeContext} from '../../../utils/chatLayoutChange';
import {block} from '../../../utils/cn';
import {Shimmer} from '../../atoms/Shimmer';

import './CompactRow.scss';

const b = block('compact-row');

export function CompactRow({
    label,
    truncateLabel = false,
    icon,
    showIcon = true,
    context,
    active,
    expanded,
    onToggle,
    children,
    tooltip,
    persistentChevron = false,
    secondary = false,
    secondaryIcons = false,
}: {
    tooltip?: ReactNode;
    persistentChevron?: boolean;
    secondary?: boolean;
    secondaryIcons?: boolean;
    label: ReactNode;
    truncateLabel?: boolean;
    icon?: ReactNode;
    showIcon?: boolean;
    context?: ReactNode;
    active?: boolean;
    expanded: boolean;
    onToggle?: () => void;
    children?: ReactNode;
}) {
    const preserve = useContext(LayoutChangeContext);
    const Heading = onToggle ? 'button' : 'div';
    const shimmerRef = useRef<HTMLDivElement>(null);
    const plainLabelRef = useRef<HTMLSpanElement>(null);
    const labelRef = active ? shimmerRef : plainLabelRef;
    const [labelOverflows, setLabelOverflows] = useState(false);
    const measureLabel = useCallback(() => {
        const element = labelRef.current;
        setLabelOverflows(
            Boolean(truncateLabel && element && element.scrollWidth > element.clientWidth),
        );
    }, [labelRef, truncateLabel]);

    useResizeObserver({ref: truncateLabel ? labelRef : undefined, onResize: measureLabel});
    useEffect(() => {
        measureLabel();
    }, [label, measureLabel]);

    const labelClassName = truncateLabel ? b('label', {truncate: true}) : undefined;
    const showLabelTooltip = truncateLabel && labelOverflows && !tooltip;
    const tooltipContent = showLabelTooltip ? label : tooltip;
    return (
        <div className={b({'without-icon': !showIcon})}>
            <Tooltip
                placement="top"
                content={tooltipContent}
                disabled={!tooltipContent}
                className={showLabelTooltip ? b('label-tooltip') : undefined}
            >
                <Heading
                    type={onToggle ? 'button' : undefined}
                    className={b('toggle', {
                        persistent: persistentChevron,
                        secondary,
                        'secondary-icons': secondaryIcons,
                    })}
                    aria-label={typeof label === 'string' ? label : undefined}
                    aria-expanded={onToggle ? expanded : undefined}
                    onClick={onToggle ? () => preserve(onToggle) : undefined}
                >
                    {showIcon && (
                        <span className={b('icon')} aria-hidden="true">
                            {icon}
                        </span>
                    )}
                    {active ? (
                        <Shimmer ref={shimmerRef} className={labelClassName}>
                            {label}
                        </Shimmer>
                    ) : (
                        <span ref={plainLabelRef} className={labelClassName}>
                            {label}
                        </span>
                    )}
                    {context && <span className={b('context')}>{context}</span>}
                    {onToggle && (
                        <Icon
                            data={ChevronRight}
                            size={12}
                            className={expanded ? 'expanded' : ''}
                        />
                    )}
                </Heading>
            </Tooltip>
            <div hidden={!expanded} className={b('detail')}>
                {children}
            </div>
        </div>
    );
}
