import { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [isDarkMode, setIsDarkMode] = useState(true);

  const toggleTheme = () => setIsDarkMode(prev => !prev);

  // Apply CSS variables to document root
  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) {
      document.body.setAttribute('data-theme', 'dark');
      root.setAttribute('data-theme', 'dark');
      root.style.setProperty('--rms-bg', '#0f172a');
      root.style.setProperty('--rms-surface', '#1e293b');
      root.style.setProperty('--rms-surface-2', '#334155');
      root.style.setProperty('--rms-text', '#f1f5f9');
      root.style.setProperty('--rms-text-muted', '#cbd5e1');
      root.style.setProperty('--rms-border', '#475569');
      root.style.setProperty('--rms-primary', '#6366f1');
      root.style.setProperty('--rms-secondary', '#a855f7');
      root.style.setProperty('--rms-accent', '#06d6a0');
    } else {
      document.body.setAttribute('data-theme', 'light');
      root.setAttribute('data-theme', 'light');
      root.style.setProperty('--rms-bg', '#f8fafc');
      root.style.setProperty('--rms-surface', '#ffffff');
      root.style.setProperty('--rms-surface-2', '#f1f5f9');
      root.style.setProperty('--rms-text', '#0f172a');
      root.style.setProperty('--rms-text-muted', '#475569');
      root.style.setProperty('--rms-border', '#e2e8f0');
      root.style.setProperty('--rms-primary', '#6366f1');
      root.style.setProperty('--rms-secondary', '#a855f7');
      root.style.setProperty('--rms-accent', '#06d6a0');
    }
  }, [isDarkMode]);

  return (
    <ThemeContext.Provider value={{ isDarkMode, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
