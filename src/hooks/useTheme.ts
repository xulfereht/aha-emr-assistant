import { useState, useEffect, useCallback } from 'react';
import { themes } from '../styles/themes';

const THEME_STORAGE_KEY = 'aha-emr-theme';

// This function generates the CSS string for all themes.
const generateThemeCss = () => {
    let allThemesCss = '';
    themes.forEach(theme => {
        allThemesCss += `[data-theme="${theme.id}"] {\n`;
        for (const [key, value] of Object.entries(theme.colors)) {
            allThemesCss += `  ${key}: ${value};\n`;
        }
        allThemesCss += '}\n';
    });
    return allThemesCss;
};

export const useTheme = () => {
    const [themeId, setThemeId] = useState<string>(() => {
        try {
            return window.localStorage.getItem(THEME_STORAGE_KEY) || 'aha-light';
        } catch {
            // In case localStorage is not available (e.g., SSR or security settings)
            return 'aha-light';
        }
    });

    // Effect to inject all theme styles into the head. Runs only once on mount.
    useEffect(() => {
        const styleElement = document.getElementById('app-themes');
        // Check if styles are not already injected to prevent duplication on HMR
        if (styleElement && !styleElement.innerHTML) {
            styleElement.innerHTML = generateThemeCss();
        }
    }, []);

    // Effect to apply the data-theme attribute whenever themeId changes.
    useEffect(() => {
        document.documentElement.setAttribute('data-theme', themeId);
    }, [themeId]);

    const setTheme = useCallback((id: string) => {
        try {
            window.localStorage.setItem(THEME_STORAGE_KEY, id);
        } catch (error) {
            console.warn('Could not save theme to localStorage.', error);
        }
        setThemeId(id);
    }, []);
    
    return { themeId, setTheme, themes };
};