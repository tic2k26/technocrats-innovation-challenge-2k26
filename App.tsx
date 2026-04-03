import React from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import AppNavigator from './src/navigation/AppNavigator';
import { SafetyProvider } from './src/context/SafetyContext';
import { ThemeProvider } from './src/theme/ThemeContext';

function App(): JSX.Element {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <SafetyProvider>
          <NavigationContainer>
            <AppNavigator />
          </NavigationContainer>
        </SafetyProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

export default App;
