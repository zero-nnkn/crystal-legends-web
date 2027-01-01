import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';
import '@fontsource/be-vietnam-pro/800.css';
import './index.css';
import App from './App';
import { applyTheme, readStoredTheme } from './lib/theme';

// Resolve and apply the stored theme (or "system" -> prefers-color-scheme)
// synchronously before React mounts so the first paint already matches the
// effective palette. This avoids any inline script (strict CSP).
const initialTheme = readStoredTheme();
applyTheme(initialTheme);

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
