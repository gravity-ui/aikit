import type {ReactNode} from 'react';

import {useMobileControlSize} from '../../../hooks/useMobileControlSize';
import {block} from '../../../utils/cn';
import {PromptInputBody, type PromptInputBodyProps} from '../../molecules/PromptInputBody';
import {PromptInputFooter} from '../../molecules/PromptInputFooter';

import {PromptInputBodyConfig, PromptInputFooterConfig} from './types';
import {UsePromptInputReturn} from './usePromptInput';

const b = block('prompt-input');

/**
 * Props for the PromptInputSimple component
 */
export type PromptInputSimpleProps = {
    commandsContent?: ReactNode;
    inlineContextRanges?: PromptInputBodyProps['inlineContextRanges'];
    /** Hook return value with state and handlers */
    hookState: UsePromptInputReturn;
    /** Body/textarea-related props */
    bodyProps?: PromptInputBodyConfig;
    /** Footer-related props */
    footerProps?: PromptInputFooterConfig;
    /** Additional CSS class */
    className?: string;
    /** QA/test identifier */
    qa?: string;
};

/**
 * PromptInputSimple component - simple view with just body and footer
 *
 * @param props - Component props
 * @returns React component
 */
export function PromptInputSimple(props: PromptInputSimpleProps) {
    const {
        commandsContent,
        inlineContextRanges,
        hookState,
        bodyProps = {},
        footerProps = {},
        className,
        qa,
    } = props;

    const {
        placeholder = 'Plan, code, build and test anything',
        suggestion,
        suggestionSuffix,
        showSuggestionHint,
        onSuggestionAccept,
        size: bodySize,
        minRows = 1,
        maxRows = 15,
        autoFocus = false,
        disabledInput = false,
        inputRef,
        controlProps,
        qa: bodyQa,
    } = bodyProps;

    const {
        bottomContent,
        className: footerClassName,
        contentClassName,
        buttonSize,
        submitButtonProps,
        showAttachment = false,
        onAttachmentClick,
        attachmentContent,
        showMicrophone = false,
        onMicrophoneClick,
        submitButtonTooltipSend,
        submitButtonTooltipCancel,
        submitButtonCancelableText,
        submitButtonQa,
        qa: footerQa,
    } = footerProps;

    const {value, submitButtonState, isInputDisabled, handleChange, handleKeyDown, handleSubmit} =
        hookState;
    const resolvedButtonSize = useMobileControlSize(buttonSize, 'l', 'xl');

    return (
        <div className={b({view: 'simple'}, className)} data-qa={qa}>
            {commandsContent}
            <div className={b('content')}>
                <PromptInputBody
                    value={value}
                    inlineContextRanges={inlineContextRanges}
                    placeholder={placeholder}
                    suggestion={suggestion}
                    suggestionSuffix={suggestionSuffix}
                    showSuggestionHint={showSuggestionHint}
                    onSuggestionAccept={onSuggestionAccept}
                    size={bodySize}
                    minRows={minRows}
                    maxRows={maxRows}
                    autoFocus={autoFocus}
                    disabledInput={isInputDisabled || disabledInput}
                    ref={inputRef}
                    controlProps={controlProps}
                    onChange={handleChange}
                    onKeyDown={handleKeyDown}
                    qa={bodyQa}
                />
                <PromptInputFooter
                    qa={footerQa}
                    className={footerClassName}
                    contentClassName={contentClassName}
                    submitButton={{
                        ...submitButtonProps,
                        onClick: handleSubmit,
                        state: submitButtonState,
                        tooltipSend: submitButtonProps?.tooltipSend ?? submitButtonTooltipSend,
                        tooltipCancel:
                            submitButtonProps?.tooltipCancel ?? submitButtonTooltipCancel,
                        cancelableText:
                            submitButtonProps?.cancelableText ?? submitButtonCancelableText,
                        qa: submitButtonProps?.qa ?? submitButtonQa ?? 'submit-button-simple',
                    }}
                    showAttachment={showAttachment}
                    onAttachmentClick={onAttachmentClick}
                    attachmentContent={attachmentContent}
                    showMicrophone={showMicrophone}
                    onMicrophoneClick={onMicrophoneClick}
                    buttonSize={resolvedButtonSize}
                >
                    {bottomContent}
                </PromptInputFooter>
            </div>
        </div>
    );
}
