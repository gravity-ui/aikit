import {ThemeProvider} from '@gravity-ui/uikit';
import {act, fireEvent, render, screen, waitFor} from '@testing-library/react';

import type {PromptCommandSource} from '../../../../types';
import {PromptInput} from '../PromptInput';

function renderInput(suggestion: string, maxLength?: number) {
    const getItems = jest.fn().mockResolvedValue([{id: 'review', title: 'Review'}]);
    const source: PromptCommandSource = {id: 'commands', title: 'Commands', trigger: '/', getItems};
    const onSend = jest.fn().mockResolvedValue(undefined);
    const onSuggestionAccept = jest.fn();
    render(
        <PromptInput
            commands={{sources: [source]}}
            maxLength={maxLength}
            onSend={onSend}
            bodyProps={{placeholder: 'Ask anything', suggestion, onSuggestionAccept}}
        />,
        {wrapper: ThemeProvider},
    );
    const input = screen.getByRole<HTMLTextAreaElement>('combobox');
    act(() => input.focus());

    return {getItems, input, onSend, onSuggestionAccept};
}

describe('PromptInput suggestion', () => {
    const originalMatchMedia = window.matchMedia;

    afterEach(() => {
        window.matchMedia = originalMatchMedia;
    });

    it('ignores a suggestion longer than maxLength', () => {
        const {input, onSuggestionAccept} = renderInput('Create the simplest VM', 5);

        expect(input.placeholder).toBe('Ask anything');
        expect(fireEvent.keyDown(input, {key: 'Tab'})).toBe(true);
        expect(onSuggestionAccept).not.toHaveBeenCalled();
    });

    it('sends an accepted suggestion that ends with a command trigger', async () => {
        const {getItems, input, onSend, onSuggestionAccept} = renderInput('Run /review');

        fireEvent.keyDown(input, {key: 'Tab'});
        input.setSelectionRange(input.value.length, input.value.length);
        fireEvent.select(input);
        fireEvent.keyDown(input, {key: 'Enter', code: 'Enter'});

        await waitFor(() => expect(onSend).toHaveBeenCalledWith({content: 'Run /review'}));
        expect(getItems).not.toHaveBeenCalled();
        expect(onSuggestionAccept.mock.calls).toEqual([['Tab']]);
    });

    it('does not search commands when Space inserts a suggestion on touch devices', () => {
        window.matchMedia = jest.fn().mockReturnValue({
            matches: true,
            addEventListener: jest.fn(),
            removeEventListener: jest.fn(),
        });
        const {getItems, input} = renderInput('/review the code');

        fireEvent.change(input, {target: {value: ' '}});

        expect(input.value).toBe('/review the code');
        expect(getItems).not.toHaveBeenCalled();
    });

    it('opens the commands list again after the accepted suggestion is edited', async () => {
        const {getItems, input} = renderInput('Run');

        fireEvent.keyDown(input, {key: 'Tab'});
        fireEvent.change(input, {target: {value: 'Run /re'}});

        await waitFor(() => expect(getItems).toHaveBeenCalledWith('re', expect.anything()));
    });
});
