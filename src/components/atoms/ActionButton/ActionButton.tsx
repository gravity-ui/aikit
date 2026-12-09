import React from 'react';

import {
    ActionTooltip,
    ActionTooltipProps,
    Button,
    ButtonButtonProps,
    Icon,
} from '@gravity-ui/uikit';

export interface ActionButtonProps extends Omit<ButtonButtonProps, 'className'> {
    /**
     * Button content (icon, text, or any ReactNode)
     */
    children?: React.ReactNode;
    /**
     * Additional CSS class for the button
     */
    className?: string;
    /**
     * Tooltip title text
     */
    tooltipTitle?: ActionTooltipProps['title'];
    /**
     * Tooltip placement
     */
    tooltipPlacement?: ActionTooltipProps['placement'];
    /**
     * Tooltip disabled state
     */
    tooltipDisabled?: ActionTooltipProps['disabled'];
    /**
     * Tooltip open delay in ms
     */
    tooltipOpenDelay?: ActionTooltipProps['openDelay'];
    /**
     * Tooltip close delay in ms
     */
    tooltipCloseDelay?: ActionTooltipProps['closeDelay'];
    /**
     * Additional CSS class for the wrapper
     */
    wrapperClassName?: string;
}

/**
 * ActionButton component combines Button with ActionTooltip
 *
 * This component wraps a Button inside an ActionTooltip, providing
 * a convenient way to add tooltips to action buttons throughout the application.
 *
 * @param props - Component props
 * @param ref - Forwarded ref to the button element
 * @returns ActionButton component
 */
export const ActionButton = React.forwardRef<HTMLButtonElement, ActionButtonProps>(
    (
        {
            tooltipTitle,
            tooltipPlacement,
            tooltipDisabled,
            tooltipOpenDelay,
            tooltipCloseDelay,
            wrapperClassName,
            className,
            children,
            onClick,
            onMouseLeave,
            onBlur,
            ...buttonProps
        },
        ref,
    ) => {
        const [tooltipDismissed, setTooltipDismissed] = React.useState(false);

        const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
            setTooltipDismissed(true);
            onClick?.(event);
        };

        const handleMouseLeave = (event: React.MouseEvent<HTMLButtonElement>) => {
            setTooltipDismissed(false);
            onMouseLeave?.(event);
        };

        const handleBlur = (event: React.FocusEvent<HTMLButtonElement>) => {
            setTooltipDismissed(false);
            onBlur?.(event);
        };

        const child = React.isValidElement<React.HTMLAttributes<HTMLElement>>(children)
            ? children
            : undefined;
        const decorative =
            child?.type === Icon ||
            child?.props.hidden ||
            child?.props['aria-hidden'] === true ||
            child?.props['aria-hidden'] === 'true';
        const ariaLabel = buttonProps['aria-label'] ?? (decorative ? tooltipTitle : undefined);
        const content = child && typeof child.type === 'string' ? child.props.children : children;
        const hasText =
            typeof content === 'number' || (typeof content === 'string' && content.trim() !== '');

        const hasNamedChild = child?.props['aria-label'] || child?.props['aria-labelledby'];

        const button = (
            <Button
                {...buttonProps}
                aria-label={ariaLabel}
                // ActionTooltip labels its trigger when open. Keep the button's own name.
                {...((ariaLabel || hasText || hasNamedChild) && {
                    'aria-labelledby': buttonProps['aria-labelledby'],
                })}
                ref={ref}
                className={className}
                onClick={handleClick}
                onMouseLeave={handleMouseLeave}
                onBlur={handleBlur}
            >
                {children}
            </Button>
        );

        // If no tooltip props provided, return button without tooltip
        if (!tooltipTitle) {
            return button;
        }

        return (
            <ActionTooltip
                title={tooltipTitle}
                placement={tooltipPlacement}
                disabled={tooltipDisabled || tooltipDismissed}
                openDelay={tooltipOpenDelay}
                closeDelay={tooltipCloseDelay}
                className={wrapperClassName}
            >
                {button}
            </ActionTooltip>
        );
    },
);

ActionButton.displayName = 'ActionButton';
