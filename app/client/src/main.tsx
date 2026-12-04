import '@fontsource/alata/400.css';
import '@fontsource/instrument-sans/400.css';
import '@fontsource/instrument-sans/500.css';
import '@fontsource/instrument-sans/600.css';
import '@fontsource/red-hat-mono/500.css';

import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { registerPwa } from './pwa/register';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

registerPwa();
