import {Fragment} from 'react';

import {DOMProps, QAProps, useMobile} from '@gravity-ui/uikit';

import {DateLocaleConfig, useDateFormatter} from '../../../hooks';
import {block} from '../../../utils/cn';

import {i18n} from './i18n';

import './ChatDate.scss';

const b = block('chat-date');

export type ChatDateProps = QAProps &
    DOMProps & {
        /** Date value in string, Date, or number (timestamp) format */
        date: string | Date | number;
        /** Show time along with date */
        showTime?: boolean;
        /** Show a native tooltip with the full date and time (default: true). */
        showTooltip?: boolean;
        /** Custom format string (dayjs format) */
        format?: string;
        /** Locale for date formatting */
        locale?: string;
        /** Dayjs locale configuration for the provided locale */
        localeConfig?: DateLocaleConfig;
        /** Display relative dates (today, yesterday, two days ago, etc.) */
        relative?: boolean;
    };

/**
 * ChatDate component displays formatted dates with optional time
 *
 * @param props - Component props
 * @returns React component
 */
export function ChatDate(props: ChatDateProps) {
    const {t} = i18n.useTranslation();
    const {
        date,
        showTime = false,
        showTooltip = true,
        format,
        locale,
        localeConfig,
        className,
        qa,
        relative = false,
        style,
    } = props;

    const isMobile = useMobile();

    const {formattedDate, formattedTime, fullDate, dateObject, isValid, diffDays} =
        useDateFormatter({
            date,
            format,
            locale,
            localeConfig,
        });

    if (!isValid || !dateObject) {
        return t('invalid-date');
    }

    return (
        <time
            className={b({mobile: isMobile}, className)}
            dateTime={dateObject.toISOString()}
            title={showTooltip ? fullDate : undefined}
            data-qa={qa}
            style={style}
        >
            {relative && typeof diffDays === 'number' ? (
                <span>{t('ago', {count: diffDays})}</span>
            ) : (
                <Fragment>
                    <span>{formattedDate}</span>
                    <span>{showTime && formattedTime && ` ${formattedTime}`}</span>
                </Fragment>
            )}
        </time>
    );
}
