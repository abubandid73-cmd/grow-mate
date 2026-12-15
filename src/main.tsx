import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { endSplash } from './splash';
import './index.css';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Two frames: React has drawn by then. Also runs when the app failed to start, so the error is not hidden.
requestAnimationFrame(() => requestAnimationFrame(endSplash));
