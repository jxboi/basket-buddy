import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { startAccount } from './account';
import { App } from './App';
import { go, keepFocus, watchHand } from './router';
import { subscribe } from './store';
import { checkInvite } from './tester';
import './styles.css';

keepFocus();
watchHand();
checkInvite(() => go('invite'));
startAccount(subscribe);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
