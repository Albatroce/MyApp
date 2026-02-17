import React, { createContext, useContext, useState, useEffect, ReactNode, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import learningService from '../services/learningService';

export interface ThemeColors {
  background: string;
  card: string;
  text: string;
  textSecondary: string;
  primary: string;
  danger: string;
  success: string;
  warning: string;
  border: string;
  inputBackground: string;
}

const lightTheme: ThemeColors = {
  background: '#f5f5f5',
  card: '#fff',
  text: '#333',
  textSecondary: '#666',
  primary: '#007AFF',
  danger: '#ff3b30',
  success: '#34c759',
  warning: '#ff9500',
  border: '#eee',
  inputBackground: '#fff',
};

const darkTheme: ThemeColors = {
  background: '#1c1c1e',
  card: '#2c2c2e',
  text: '#fff',
  textSecondary: '#8e8e93',
  primary: '#0a84ff',
  danger: '#ff453a',
  success: '#30d158',
  warning: '#ff9f0a',
  border: '#3a3a3c',
  inputBackground: '#3a3a3c',
};

interface ThemeContextType {
  colors: ThemeColors;
  isDark: boolean;
  themeSetting: 'light' | 'dark' | 'auto';
  setThemeSetting: (theme: 'light' | 'dark' | 'auto') => void;
}

const ThemeContext = createContext<ThemeContextType>({
  colors: lightTheme,
  isDark: false,
  themeSetting: 'auto',
  setThemeSetting: () => {},
});

export const useTheme = () => useContext(ThemeContext);

interface ThemeProviderProps {
  children: ReactNode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  const systemColorScheme = useColorScheme();
  const [themeSetting, setThemeSettingState] = useState<'light' | 'dark' | 'auto'>('auto');

  useEffect(() => {
    // Load theme setting from stored settings
    const loadTheme = async () => {
      try {
        const settings = await learningService.getSettings();
        if (settings.theme) {
          setThemeSettingState(settings.theme);
        }
      } catch {
        // Use default
      }
    };
    loadTheme();
  }, []);

  const setThemeSetting = (theme: 'light' | 'dark' | 'auto') => {
    setThemeSettingState(theme);
  };

  const isDark = useMemo(() => {
    if (themeSetting === 'auto') {
      return systemColorScheme === 'dark';
    }
    return themeSetting === 'dark';
  }, [themeSetting, systemColorScheme]);

  const colors = isDark ? darkTheme : lightTheme;

  const value = useMemo(
    () => ({
      colors,
      isDark,
      themeSetting,
      setThemeSetting,
    }),
    [colors, isDark, themeSetting]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};
