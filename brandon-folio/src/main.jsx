import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles/global.css';

import { isShareLink } from './routes.js';

// Every visit / refresh starts at the very top, on the 3D cover:
// stop the browser restoring the old scroll position, and drop any #section from the URL.
// Exception: a shared project link (#/projects/...) keeps its address and goes straight to that work.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
// The address follows you down the page (#/about …), so a plain refresh would land mid-page:
// on refresh, always go back to the cover. Opening a copied link (not a refresh) still goes to its spot.
const isReload = performance.getEntriesByType?.('navigation')?.[0]?.type === 'reload';
if (isReload || !isShareLink()) {
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  window.scrollTo(0, 0);
  window.addEventListener('load', () => { if (!isShareLink()) window.scrollTo(0, 0); });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
