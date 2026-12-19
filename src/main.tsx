import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { App } from './App';
import { runSync } from './lib/runner';
import { queue } from './lib/queue';
import './styles.css';

registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// Au lancement : nouvelles parties puis analyse en tâche de fond.
void runSync().then(() => queue.start());
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') void runSync();
});
