import type {PromptDraftSelection, PromptSelection} from '../../../types';

type TextEdit = {start: number; end: number; delta: number};

export type TextRange = Pick<TextEdit, 'start' | 'end'>;

export function findTextEdit(
    previous: string,
    value: string,
    caret = value.length,
    replacedRange?: TextRange,
): TextEdit {
    const delta = value.length - previous.length;
    if (replacedRange) {
        const {start, end} = replacedRange;
        // A selection is authoritative only if the browser preserved the text outside it.
        if (
            end > start &&
            end + delta >= start &&
            value.slice(0, start) === previous.slice(0, start) &&
            value.slice(end + delta) === previous.slice(end)
        ) {
            return {start, end, delta};
        }
    }
    let end = previous.length;
    let newEnd = value.length;
    // Prefer a suffix after the native edit's caret when repeated text makes the edit ambiguous.
    while (end > 0 && newEnd > caret && previous[end - 1] === value[newEnd - 1]) {
        end--;
        newEnd--;
    }
    let start = 0;
    while (start < end && start < newEnd && previous[start] === value[start]) {
        start++;
    }
    while (end > start && newEnd > start && previous[end - 1] === value[newEnd - 1]) {
        end--;
        newEnd--;
    }
    return {start, end, delta};
}

export function moveInlineSelections(selections: readonly PromptDraftSelection[], edit: TextEdit) {
    if (edit.start === edit.end && edit.delta === 0) {
        return selections;
    }
    return selections.flatMap((selection) => {
        const {inline} = selection;
        if (!inline || edit.start >= inline.end) {
            return [selection];
        }
        if (edit.end <= inline.start) {
            return edit.delta
                ? [
                      {
                          ...selection,
                          inline: {
                              ...inline,
                              start: inline.start + edit.delta,
                              end: inline.end + edit.delta,
                          },
                      },
                  ]
                : [selection];
        }
        return [];
    });
}

export function matchesInlineContext(
    value: string,
    {start, end, text}: NonNullable<PromptDraftSelection['inline']>,
) {
    return (
        Number.isInteger(start) &&
        start >= 0 &&
        end <= value.length &&
        text.length > 0 &&
        end === start + text.length &&
        value.slice(start, end) === text
    );
}

export function serializeSelections(
    selections: readonly PromptDraftSelection[],
    draft: string,
    content: string,
) {
    if (!selections.some(({inline}) => inline)) {
        return [...selections];
    }
    const matchesDraft = content === draft.trim();
    const offset = draft.length - draft.trimStart().length;
    const unique = new Map<string, PromptSelection>();
    for (const {inline, ...selection} of selections) {
        if (
            !inline ||
            (matchesDraft &&
                matchesInlineContext(content, {
                    ...inline,
                    start: inline.start - offset,
                    end: inline.end - offset,
                }))
        ) {
            unique.set(JSON.stringify([selection.sourceId, selection.id]), selection);
        }
    }
    return [...unique.values()];
}
