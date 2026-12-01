import {useState} from 'react';

import {fireEvent, render, screen} from '@testing-library/react';

import {PromptInputBody} from '../PromptInputBody';

const SUGGESTION = 'Create the simplest VM for testing';

function ControlledBody({
    initialValue = '',
    suggestion = SUGGESTION,
    onKeyDown,
}: {
    initialValue?: string;
    suggestion?: string;
    onKeyDown?: jest.Mock;
}) {
    const [value, setValue] = useState(initialValue);

    return (
        <PromptInputBody
            value={value}
            placeholder="Ask anything"
            suggestion={suggestion}
            onChange={setValue}
            onKeyDown={onKeyDown}
        />
    );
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
});
