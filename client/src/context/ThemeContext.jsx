import { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext(null);

function getSystemScheme() {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getStoredOverride() {
  try {
    const val = localStorage.getItem('color-scheme');
    return val === 'light' || val === 'dark' ? val : null;
  } catch {
    return null;
  }
}

export function ThemeProvider({ children }) {
  const [override, setOverride] = useState(getStoredOverride);
  const [systemScheme, setSystemScheme] = useState(getSystemScheme);

  const resolvedTheme = override ?? systemScheme;

  useEffect(() => {
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.content = override ?? 'light dark';
    }
    document.documentElement.dataset.theme = resolvedTheme;
  }, [override, resolvedTheme]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSystemScheme(e.matches ? 'dark' : 'light');
    mq.addEventListener('change', onChange);

    const onStorage = (e) => {
      if (e.key === 'color-scheme') {
        setOverride(e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : null);
      }
    };
    window.addEventListener('storage', onStorage);

    return () => {
      mq.removeEventListener('change', onChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const toggleTheme = () => {
    const target = resolvedTheme === 'dark' ? 'light' : 'dark';
    try {
      if (target === systemScheme) {
        localStorage.removeItem('color-scheme');
        setOverride(null);
      } else {
        localStorage.setItem('color-scheme', target);
        setOverride(target);
      }
    } catch {
      setOverride(target);
    }
  };

  return (
    <ThemeContext.Provider value={{ theme: resolvedTheme, override, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
