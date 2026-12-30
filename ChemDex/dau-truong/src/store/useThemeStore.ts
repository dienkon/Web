import { create } from 'zustand';

interface ThemeState {
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  setTheme: (theme: 'dark' | 'light') => void;
}

function readGlobalTheme(): 'dark' | 'light' {
  if (typeof document !== 'undefined') {
    const dt = document.documentElement.dataset.theme;
    if (dt === 'dark' || dt === 'light') return dt;
  }
  if (typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem('chemdex:theme');
      if (raw) {
        const parsed = raw.startsWith('"') ? JSON.parse(raw) : raw;
        if (parsed === 'dark' || parsed === 'light') return parsed;
      }
      const legacy = localStorage.getItem('chem_theme') || localStorage.getItem('chemdex_doc_theme');
      if (legacy === 'dark' || legacy === 'light') return legacy;
    } catch {
      // ignore storage errors
    }
  }
  return 'light';
}

function syncDocumentClasses(theme: 'dark' | 'light') {
  if (typeof document === 'undefined') return;
  const isLight = theme === 'light';
  document.documentElement.dataset.theme = theme;
  document.documentElement.classList.toggle('light-mode', isLight);
  document.documentElement.classList.toggle('cd-light-mode', isLight);
  document.documentElement.classList.toggle('dark', !isLight);
  if (document.body) {
    document.body.classList.toggle('light-mode', isLight);
  }
}

export const useThemeStore = create<ThemeState>((set, get) => {
  const initialTheme = readGlobalTheme();
  syncDocumentClasses(initialTheme);

  if (typeof window !== 'undefined') {
    window.addEventListener('chemdex:theme-change', (ev: Event) => {
      const detail = (ev as CustomEvent<{ theme?: 'dark' | 'light' }>).detail?.theme;
      const next = detail === 'light' || detail === 'dark' ? detail : readGlobalTheme();
      syncDocumentClasses(next);
      set({ theme: next });
    });
    window.addEventListener('storage', (ev: StorageEvent) => {
      if (ev.key === 'chemdex:theme') {
        const next = readGlobalTheme();
        syncDocumentClasses(next);
        set({ theme: next });
      }
    });
  }

  return {
    theme: initialTheme,
    toggleTheme: () => {
      const nextTheme = get().theme === 'dark' ? 'light' : 'dark';
      syncDocumentClasses(nextTheme);
      try {
        localStorage.setItem('chemdex:theme', JSON.stringify(nextTheme));
        localStorage.setItem('chem_theme', nextTheme);
      } catch {}
      window.dispatchEvent(new CustomEvent('chemdex:theme-change', { detail: { theme: nextTheme } }));
      set({ theme: nextTheme });
    },
    setTheme: (theme) => {
      syncDocumentClasses(theme);
      set({ theme });
    },
  };
});

