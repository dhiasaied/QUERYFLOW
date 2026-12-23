import { createRoot } from 'react-dom/client';
import '@fontsource-variable/schibsted-grotesk';
import '@fontsource-variable/jetbrains-mono';
import './styles/base.css';
import './styles/workspace.css';
import './styles/home.css';
import App from './App.jsx';
import { startRouter } from './lib/router.js';

// The first route is applied before rendering, so no component ever sees an empty scene.
startRouter();
if (import.meta.env.DEV) import('./lib/debug.js');
createRoot(document.getElementById('root')).render(<App />);
