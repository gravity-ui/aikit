import {useState} from 'react';

import {fireEvent, render, screen} from '@testing-library/react';

import {PromptInputBody} from '../PromptInputBody';

const SUGGESTION = 'Create the simplest VM for testing';

function ControlledBody({
    initialValue = '',
    suggestion = SUGGESTION,
    suggestionHint,
    onKeyDown,
    onSuggestionAccept,
}: {
    initialValue?: string;
    suggestion?: string;
    suggestionHint?: string;
    onKeyDown?: jest.Mock;
    onSuggestionAccept?: jest.Mock;
}) {
    const [value, setValue] = useState(initialValue);

    return (
        <PromptInputBody
            value={value}
            placeholder="Ask anything"
            suggestion={suggestion}
            onChange={setValue}
            onKeyDown={onKeyDown}
            suggestionHint={suggestionHint}
            onSuggestionAccept={onSuggestionAccept}
        />
    );
}

function mockPointer(isCoarse: boolean) {
    window.matchMedia = jest.fn().mockReturnValue({matches: isCoarse});
}

describe('PromptInputBody suggestion', () => {
    it('shows the suggestion instead of the placeholder', () => {
        render(<ControlledBody />);

        expect(screen.getByRole('textbox').getAttribute('placeholder')).toBe(SUGGESTION);
    });

    it.each(['Tab', 'ArrowRight'])('inserts the suggestion into the empty input on %s', (key) => {
        const onKeyDown = jest.fn();
        render(<ControlledBody onKeyDown={onKeyDown} />);
        const input = screen.getByRole<HTMLTextAreaElement>('textbox');

        fireEvent.keyDown(input, {key});

        expect(input.value).toBe(SUGGESTION);
        expect(onKeyDown).not.toHaveBeenCalled();
    });

    it.each([
        {name: 'typed text', initialValue: 'my text', event: {key: 'Tab'}},
        {name: 'Shift+Tab', initialValue: '', event: {key: 'Tab', shiftKey: true}},
        {name: 'other key', initialValue: '', event: {key: 'ArrowLeft'}},
    ])('keeps the default behavior for $name', ({initialValue, event}) => {
        const onKeyDown = jest.fn();
        render(<ControlledBody initialValue={initialValue} onKeyDown={onKeyDown} />);
        const input = screen.getByRole<HTMLTextAreaElement>('textbox');

        fireEvent.keyDown(input, event);

        expect(input.value).toBe(initialValue);
        expect(onKeyDown).toHaveBeenCalledTimes(1);
    });

    it('keeps the placeholder and Tab without a suggestion', () => {
        const onKeyDown = jest.fn();
        render(<ControlledBody suggestion="" onKeyDown={onKeyDown} />);
        const input = screen.getByRole<HTMLTextAreaElement>('textbox');

        fireEvent.keyDown(input, {key: 'Tab'});

        expect(input.getAttribute('placeholder')).toBe('Ask anything');
        expect(input.value).toBe('');
        expect(onKeyDown).toHaveBeenCalledTimes(1);
    });

    describe('Space', () => {
        const originalMatchMedia = window.matchMedia;

        afterEach(() => {
            window.matchMedia = originalMatchMedia;
        });

        it.each([
            {name: 'inserts the suggestion on touch devices', isCoarse: true, expected: SUGGESTION},
            {name: 'stays a regular space with a mouse', isCoarse: false, expected: ' '},
        ])('$name', ({isCoarse, expected}) => {
            mockPointer(isCoarse);
            const onSuggestionAccept = jest.fn();
            render(<ControlledBody onSuggestionAccept={onSuggestionAccept} />);
            const input = screen.getByRole<HTMLTextAreaElement>('textbox');

            fireEvent.change(input, {target: {value: ' '}});

            expect(input.value).toBe(expected);
            expect(onSuggestionAccept.mock.calls).toEqual(isCoarse ? [['Space']] : []);
        });
    });

    it('shows the hint only together with the suggestion', () => {
        const {rerender} = render(<ControlledBody suggestionHint="Press Space to insert" />);
        const input = screen.getByRole('textbox');

        expect(input.getAttribute('placeholder')).toBe(`${SUGGESTION}\nPress Space to insert`);

        rerender(<ControlledBody suggestion="" suggestionHint="Press Space to insert" />);

        expect(input.getAttribute('placeholder')).toBe('Ask anything');
    });
});
