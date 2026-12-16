import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { STORAGE_KEYS, readStorage, writeStorage } from '../utils/storage.js';
import { useToast } from './ToastContext.jsx';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const { showToast } = useToast();
  const [theme, setTheme] = useState(() => {
    const saved = readStorage(STORAGE_KEYS.THEME, 'light');
    return saved === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    writeStorage(STORAGE_KEYS.THEME, theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      showToast(`Switched to ${next} mode.`, 'success', 2000);
      return next;
    });
  }, [showToast]);

  return (
    <ThemeContext.Provider value={{ theme, isDark: theme === 'dark', toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
