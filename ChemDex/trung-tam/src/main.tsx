import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.tsx';
import './index.css';

  try {
    const raw = localStorage.getItem('chemdex:theme');
    const parsed = raw ? (raw.startsWith('"') ? JSON.parse(raw) : raw) : localStorage.getItem('chemdex_doc_theme');
    const isLight = parsed === 'light';
    document.documentElement.dataset.theme = isLight ? 'light' : 'dark';
    document.documentElement.classList.toggle('dark', !isLight);
    document.body.classList.toggle('light-mode', isLight);
  } catch {}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename="/trung-tam">
      <App />
    </BrowserRouter>
  </StrictMode>,
);
