import React from 'react';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from './types';
import { useAuth } from '../contexts/AuthContext';

// Auth screens
import { LoginScreen } from '../screens/auth/LoginScreen';
import { SignUpScreen } from '../screens/auth/SignUpScreen';
import { ForgotPasswordScreen } from '../screens/auth/ForgotPasswordScreen';

// App screens
import { HomeScreen } from '../screens/HomeScreen';
import { CreateDeckScreen } from '../screens/CreateDeckScreen';
import { DeckDetailScreen } from '../screens/DeckDetailScreen';
import { CreateCardScreen } from '../screens/CreateCardScreen';
import { EditCardScreen } from '../screens/EditCardScreen';
import { CardDetailScreen } from '../screens/CardDetailScreen';
import { SessionScreen } from '../screens/SessionScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { ImportCSVScreen } from '../screens/ImportCSVScreen';
import { EngagementScreen } from '../screens/EngagementScreen';
import { SessionSummaryScreen } from '../screens/SessionSummaryScreen';
import { LeechesScreen } from '../screens/LeechesScreen';
import { CardSearchScreen } from '../screens/CardSearchScreen';

// Re-export for backwards compatibility
export type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

export const AppNavigator: React.FC = () => {
  const { state } = useAuth();

  if (state.isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  const showAuth = !state.isAuthenticated && !state.isOfflineMode;

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName={showAuth ? 'Login' : 'Home'}
        screenOptions={{
          headerShown: false,
        }}>
        {showAuth ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="SignUp" component={SignUpScreen} />
            <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
            {/* Home is accessible via "Continue without account" */}
            <Stack.Screen name="Home" component={HomeScreen} />
          </>
        ) : (
          <>
            <Stack.Screen name="Home" component={HomeScreen} />
            <Stack.Screen name="CreateDeck" component={CreateDeckScreen} />
            <Stack.Screen name="DeckDetail" component={DeckDetailScreen} />
            <Stack.Screen name="CreateCard" component={CreateCardScreen} />
            <Stack.Screen name="EditCard" component={EditCardScreen} />
            <Stack.Screen name="CardDetail" component={CardDetailScreen} />
            <Stack.Screen name="Session" component={SessionScreen} />
            <Stack.Screen name="SessionSummary" component={SessionSummaryScreen} />
            <Stack.Screen name="Settings" component={SettingsScreen} />
            <Stack.Screen name="ImportCSV" component={ImportCSVScreen} />
            <Stack.Screen name="Engagement" component={EngagementScreen} />
            <Stack.Screen name="Leeches" component={LeechesScreen} />
            <Stack.Screen name="CardSearch" component={CardSearchScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
});
