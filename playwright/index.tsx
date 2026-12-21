import React from 'react';

import {Provider} from '@gravity-ui/uikit';
import {beforeMount} from '@playwright/experimental-ct-react/hooks';

import {DiplodocProvider} from '../src/markdown/diplodoc';

import './index.scss';

beforeMount(async ({App}) => {
    return (
        <Provider>
            <DiplodocProvider>
                <App />
            </DiplodocProvider>
        </Provider>
    );
});
