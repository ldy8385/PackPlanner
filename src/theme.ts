import { MD3DarkTheme, MD3LightTheme } from 'react-native-paper';

/** 밝은 화면의 색. 남색을 기본으로 하고 초록과 호박색을 곁들인다. */
export const lightTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#4F46E5', // Indigo 600
    onPrimary: '#FFFFFF',
    primaryContainer: '#E0E7FF', // Indigo 100
    onPrimaryContainer: '#3730A3', // Indigo 800
    secondary: '#10B981', // Emerald 500
    onSecondary: '#FFFFFF',
    secondaryContainer: '#D1FAE5', // Emerald 100
    onSecondaryContainer: '#065F46', // Emerald 800
    tertiary: '#F59E0B', // Amber 500 (Accents)
    onTertiary: '#FFFFFF',
    tertiaryContainer: '#FEF3C7', // Amber 100
    onTertiaryContainer: '#92400E', // Amber 800
    background: '#F9FAFB', // Gray 50 (Cleaner background)
    onBackground: '#111827', // Gray 900
    surface: '#FFFFFF',
    onSurface: '#1F2937', // Gray 800
    surfaceVariant: '#F3F4F6', // Gray 100
    onSurfaceVariant: '#4B5563', // Gray 600
    outline: '#9CA3AF', // Gray 400
    outlineVariant: '#E5E7EB', // Gray 200
    error: '#EF4444', // Red 500
    onError: '#FFFFFF',
    errorContainer: '#FEE2E2', // Red 100
    onErrorContainer: '#991B1B', // Red 800
    elevation: {
      level0: 'transparent',
      level1: '#FFFFFF', // Clean cards
      level2: '#F9FAFB',
      level3: '#F3F4F6',
      level4: '#E5E7EB',
      level5: '#D1D5DB',
    },
  },
  roundness: 3,
};

/** 어두운 화면의 색 */
export const darkTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#818CF8', // Indigo 400
    onPrimary: '#1E1B4B', // Indigo 950
    primaryContainer: '#3730A3', // Indigo 800
    onPrimaryContainer: '#E0E7FF', // Indigo 100
    secondary: '#34D399', // Emerald 400
    onSecondary: '#022C22', // Emerald 950
    secondaryContainer: '#065F46', // Emerald 800
    onSecondaryContainer: '#D1FAE5', // Emerald 100
    tertiary: '#FBBF24', // Amber 400
    onTertiary: '#451A03', // Amber 950
    tertiaryContainer: '#92400E', // Amber 800
    onTertiaryContainer: '#FEF3C7', // Amber 100
    background: '#111827', // Gray 900
    onBackground: '#F9FAFB', // Gray 50
    surface: '#1F2937', // Gray 800
    onSurface: '#F3F4F6', // Gray 100
    surfaceVariant: '#374151', // Gray 700
    onSurfaceVariant: '#D1D5DB', // Gray 300
    outline: '#6B7280', // Gray 500
    outlineVariant: '#4B5563', // Gray 600
    error: '#F87171', // Red 400
    onError: '#450A0A', // Red 950
    errorContainer: '#991B1B', // Red 800
    onErrorContainer: '#FEE2E2', // Red 100
    elevation: {
      level0: 'transparent',
      level1: '#1F2937', // Gray 800
      level2: '#374151', // Gray 700
      level3: '#4B5563', // Gray 600
      level4: '#6B7280', // Gray 500
      level5: '#9CA3AF', // Gray 400
    },
  },
  roundness: 3,
};
