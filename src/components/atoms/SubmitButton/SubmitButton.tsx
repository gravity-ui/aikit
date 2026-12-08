import {useCallback} from 'react';

import {ArrowUp, CircleStop} from '@gravity-ui/icons';
import {ButtonButtonProps, Icon, Spin} from '@gravity-ui/uikit';

import {getControlIconSize, useMobileControlSize} from '../../../hooks/useMobileControlSize';
import {block} from '../../../utils/cn';
import {ActionButton} from '../ActionButton';

import {i18n} from './i18n';

import './SubmitButton.scss';

const b = block('submit-button');

export type SubmitButtonState = 'enabled' | 'disabled' | 'loading' | 'cancelable';

export interface SubmitButtonProps
    extends Pick<ButtonButtonProps, 'aria-label' | 'aria-labelledby'> {
    /**
     * Click handler
     */
    onClick: () => Promise<void>;
    /**
     * Button state
     */
    state: SubmitButtonState;
    /**
     * Additional CSS class
     */
    className?: string;
    /**
     * Button size. Defaults to `m`, or `xl` in mobile mode
     */
    size?: ButtonButtonProps['size'];
    /**
     * Force the button into a disabled state
     */
    disabled?: ButtonButtonProps['disabled'];
    /**
     * Custom tooltip for enabled state
     */
    tooltipSend?: string;
    /**
     * Custom tooltip for cancelable state
     */
    tooltipCancel?: string;
    /**
     * Custom cancelable text (if provided, will be shown in cancelable state)
     */
    cancelableText?: string;
    /**
     * QA/test identifier
     */
    qa?: string;
}

/**
 * Submit button component with state management through props
 *
 * States:
 * - disabled: disabled button state
 * - enabled: enabled button state
 * - loading: loading state
 * - cancelable: cancellation state (during loading)
 *
 * @returns Submit button component
 */
export function SubmitButton({
    onClick,
    state,
    className,
    size: sizeProp,
    disabled = false,
    tooltipSend,
    tooltipCancel,
    cancelableText,
    qa,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
}: SubmitButtonProps) {
    const {t} = i18n.useTranslation();
    const size = useMobileControlSize(sizeProp, 'm', 'xl');
    const iconSize = getControlIconSize(size);
    const isCancelable = state === 'cancelable';
    const isLoading = state === 'loading';
    const isDisabled = disabled || state === 'disabled';
    const handleClick = useCallback(async () => {
        if (!disabled && ['enabled', 'cancelable'].includes(state)) {
            return onClick();
        }

        return Promise.resolve();
    }, [disabled, state, onClick]);

    const actionTitle = isCancelable
        ? tooltipCancel || t('tooltip-cancel')
        : tooltipSend || t('tooltip-send');
    const label = (isCancelable && cancelableText) || actionTitle;

    const renderContent = () => {
        if (isLoading) {
            return (
                <div className={b('loader')}>
                    <Spin className={b('spinner')} size="xs" />
                </div>
            );
        }

        if (isCancelable) {
            return cancelableText ? (
                [<Icon key="icon" size={iconSize} data={CircleStop} />, cancelableText]
            ) : (
                <Icon size={iconSize} data={CircleStop} />
            );
        }

        return <Icon size={iconSize} data={ArrowUp} />;
    };

    return (
        <ActionButton
            view="action"
            size={size}
            color="brand"
            disabled={isDisabled}
            onClick={handleClick}
            className={b({size, loading: isLoading, cancelable: isCancelable}, className)}
            qa={qa}
            tooltipTitle={isDisabled || isLoading ? undefined : actionTitle}
            aria-label={ariaLabel ?? label}
            aria-labelledby={ariaLabelledBy}
            aria-disabled={isLoading || undefined}
            aria-busy={isLoading || undefined}
            data-state={state}
        >
            {renderContent()}
        </ActionButton>
    );
}
