import {useState} from 'react';

import {composeStories} from '@storybook/react';

import * as DefaultHeaderStories from '../__stories__/Header.stories';

export const HeaderStories = composeStories(DefaultHeaderStories);

export function DynamicMobileMenu() {
    const [available, setAvailable] = useState(0);
    const [selected, setSelected] = useState('');
    const items = ['Settings', 'Export', 'Share'].map((label, index) => ({
        id: label,
        label,
        disabled: available === 0 || (available === 1 && index === 0),
        onClick: () => setSelected(label),
    }));

    return (
        <>
            <button data-qa="update-items" onClick={() => setAvailable((value) => value + 1)}>
                Update items
            </button>
            <HeaderStories.MobileMenuItems menuItems={items} />
            <output>{selected}</output>
        </>
    );
}
