import React from 'react';
import { useTheme } from '../hooks/useTheme';

const ThemeManager: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    // This hook contains the logic to inject styles and set the theme on load.
    // By calling it here at the top level, we ensure the theme is applied once
    // as the application mounts.
    useTheme();
    
    return <>{children}</>;
};

export default ThemeManager;