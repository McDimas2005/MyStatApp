// App.tsx (root file at project root)

import React from 'react';
import { StatusBar } from 'react-native';

import { StatProvider } from './src/context/StatContext';
import RootNavigator from './src/navigation';
import { colors } from './src/theme';

function App() {
  return (
    <StatProvider>
      <StatusBar barStyle="dark-content" backgroundColor={colors.surface} />
      <RootNavigator />
    </StatProvider>
  );
}

export default App;
