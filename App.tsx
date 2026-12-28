import './src/i18n';
import React, { useEffect } from 'react';
import { Provider as PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import AppNavigator from './src/AppNavigator';
import { AuthProvider } from './src/contexts/AuthContext';
import { DialogProvider } from './src/contexts/DialogContext';
import { ThemeProvider, useThemeMode } from './src/contexts/ThemeContext';
import { darkTheme, lightTheme } from './src/theme';
import { loadSavedCatalog } from './src/utils/catalogSync';

/** 묻는 창까지 앱의 색을 쓰도록 모든 화면을 감싼다 */
const ThemedApp = () => {
  const { isDarkMode } = useThemeMode();
  return (
    <SafeAreaProvider>
      <PaperProvider theme={isDarkMode ? darkTheme : lightTheme}>
        <DialogProvider>
          <AppNavigator />
        </DialogProvider>
      </PaperProvider>
    </SafeAreaProvider>
  );
};

const App = () => {
  useEffect(() => {
    loadSavedCatalog();
  }, []);
  return (
    <AuthProvider>
      <ThemeProvider>
        <ThemedApp />
      </ThemeProvider>
    </AuthProvider>
  );
};

export default App;
