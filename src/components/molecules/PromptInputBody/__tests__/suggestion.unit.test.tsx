import {useState} from 'react';

import {fireEvent, render, screen} from '@testing-library/react';

import {PromptInputBody} from '../PromptInputBody';

const SUGGESTION = 'Create the simplest VM for testing';

function ControlledBody({
    initialValue = '',
    suggestion = SUGGESTION,
    onKeyDown,
    onSuggestionAccept,
}: {
    initialValue?: string;
    suggestion?: string;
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

    it('shows the suffix after the suggestion but does not insert it', () => {
        render(<PromptInputBody suggestion={SUGGESTION} suggestionSuffix=">" />);
        const input = screen.getByRole<HTMLTextAreaElement>('textbox');

        expect(input.getAttribute('placeholder')).toBe(`${SUGGESTION}\u00A0>`);

        fireEvent.keyDown(input, {key: 'ArrowRight'});

        expect(input.value).toBe(SUGGESTION);
    });

    describe('key hint', () => {
        const originalMatchMedia = window.matchMedia;

        afterEach(() => {
            window.matchMedia = originalMatchMedia;
        });

        it.each([
            {name: 'the arrow with a mouse', isCoarse: false, hint: 'Press → to apply'},
            {name: 'Space on touch devices', isCoarse: true, hint: 'Press Space to apply'},
        ])('shows $name until the input has text', ({isCoarse, hint}) => {
            mockPointer(isCoarse);
            render(
                <PromptInputBody suggestion={SUGGESTION} suggestionSuffix=">" showSuggestionHint />,
            );
            const input = screen.getByRole<HTMLTextAreaElement>('textbox');

            expect(screen.queryByText(hint)).not.toBeNull();
            expect(input.getAttribute('placeholder')).toBe(SUGGESTION);

            fireEvent.keyDown(input, {key: 'Tab'});

            expect(input.value).toBe(SUGGESTION);
            expect(screen.queryByText(hint)).toBeNull();
        });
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

        it.each(['insertFromPaste', 'insertFromDrop'])('keeps a space from %s', (inputType) => {
            mockPointer(true);
            const onSuggestionAccept = jest.fn();
            render(<ControlledBody onSuggestionAccept={onSuggestionAccept} />);
            const input = screen.getByRole<HTMLTextAreaElement>('textbox');

            fireEvent.input(input, {target: {value: ' '}, inputType});

            expect(input.value).toBe(' ');
            expect(onSuggestionAccept).not.toHaveBeenCalled();
        });
    });

    it.each([
        {name: 'longer than maxLength', props: {suggestion: SUGGESTION, maxLength: 5}},
        {name: 'blank', props: {suggestion: '   '}},
    ])('ignores a suggestion that is $name', ({props}) => {
        const onChange = jest.fn();
        const onSuggestionAccept = jest.fn();
        render(
            <PromptInputBody
                {...props}
                value=""
                placeholder="Ask anything"
                onChange={onChange}
                onSuggestionAccept={onSuggestionAccept}
            />,
        );
        const input = screen.getByRole('textbox');

        expect(input.getAttribute('placeholder')).toBe('Ask anything');
        expect(fireEvent.keyDown(input, {key: 'Tab'})).toBe(true);
        expect(onChange).not.toHaveBeenCalled();
        expect(onSuggestionAccept).not.toHaveBeenCalled();
    });

    it('keeps Tab native in a read-only input', () => {
        const onChange = jest.fn();
        render(
            <PromptInputBody
                value=""
                suggestion={SUGGESTION}
                controlProps={{readOnly: true}}
                onChange={onChange}
            />,
        );

        expect(fireEvent.keyDown(screen.getByRole('textbox'), {key: 'Tab'})).toBe(true);
        expect(onChange).not.toHaveBeenCalled();
    });

    it.each(['Tab', 'ArrowRight'])('inserts the suggestion once without a value on %s', (key) => {
        const onSuggestionAccept = jest.fn();
        render(<PromptInputBody suggestion={SUGGESTION} onSuggestionAccept={onSuggestionAccept} />);
        const input = screen.getByRole<HTMLTextAreaElement>('textbox');

        expect(fireEvent.keyDown(input, {key})).toBe(false);
        expect(input.value).toBe(SUGGESTION);
        expect(fireEvent.keyDown(input, {key})).toBe(true);
        expect(onSuggestionAccept).toHaveBeenCalledTimes(1);
    });

    it('keeps ArrowRight native after typing into an uncontrolled input', () => {
        const onSuggestionAccept = jest.fn();
        render(<PromptInputBody suggestion={SUGGESTION} onSuggestionAccept={onSuggestionAccept} />);
        const input = screen.getByRole('textbox');

        fireEvent.change(input, {target: {value: 'my text'}});

        expect(fireEvent.keyDown(input, {key: 'ArrowRight'})).toBe(true);
        expect(onSuggestionAccept).not.toHaveBeenCalled();
    });

    it.each([
        {placeholder: 'Ask anything', suggestion: SUGGESTION, title: 'Ask anything'},
        {placeholder: '', suggestion: SUGGESTION, title: 'Message'},
        {placeholder: 'Ask anything', suggestion: '', title: null},
    ])(
        'names the field "$title" for placeholder "$placeholder" and suggestion "$suggestion"',
        ({placeholder, suggestion, title}) => {
            render(<PromptInputBody value="" placeholder={placeholder} suggestion={suggestion} />);

            expect(screen.getByRole('textbox').getAttribute('title')).toBe(title);
        },
    );
});
