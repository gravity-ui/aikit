import {Button, Text} from '@gravity-ui/uikit';

import {block} from '../../../utils/cn';
import {Loader} from '../../atoms/Loader';

import {i18n} from './i18n';
import {findMessageMatch, type useMessageSearch} from './useMessageSearch';

const b = block('history');

export function MessageMatch({name, text, query}: {name: string; text: string; query: string}) {
    const match = findMessageMatch(text, query.toLowerCase());
    const index = match?.start ?? 0;
    const start = Math.max(0, index - 12);
    const boundary = text.slice(start, index).search(/\s/);
    const from = index <= 16 ? 0 : start + (boundary < 0 ? 0 : boundary + 1);
    const to = (match?.end ?? query.length) + 80;
    const excerpt = text.slice(from, to);
    return (
        <div className={b('message-match')}>
            <Text variant="subheader-1" ellipsis>
                {name}
            </Text>
            <Text variant="body-1" color="secondary" ellipsis>
                {from > 0 && '…'}
                {!match ? (
                    excerpt
                ) : (
                    <>
                        {excerpt.slice(0, index - from)}
                        <mark>{excerpt.slice(index - from, match.end - from)}</mark>
                        {excerpt.slice(match.end - from)}
                    </>
                )}
                {to < text.length && '…'}
            </Text>
        </div>
    );
}

export function MessageSearchStatus({
    search,
    focusSearch,
}: {
    focusSearch: () => void;
    search: NonNullable<ReturnType<typeof useMessageSearch>>;
}) {
    const {t} = i18n.useTranslation();
    if (search.loading) {
        return (
            <div role="status" aria-label={t('search-loading')} className={b('loader-wrapper')}>
                <Loader view="loading" />
            </div>
        );
    }
    if (!search.more && !search.error) {
        return null;
    }
    return (
        <div className={b('search-status')}>
            {search.error && <div role="alert">{t('search-error')}</div>}
            <Button
                view="flat-action"
                width="max"
                size="m"
                onClick={() => {
                    focusSearch();
                    search.load();
                }}
            >
                {search.error ? t('search-retry') : t('search-more')}
            </Button>
        </div>
    );
}
