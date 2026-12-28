import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { go, keepFocus, watchHand } from './router';
import { checkInvite } from './tester';
import './styles.css';

keepFocus();
watchHand();
checkInvite(() => go('invite'));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
