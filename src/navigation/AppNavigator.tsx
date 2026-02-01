import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// Import screens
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

export type RootStackParamList = {
  Home: undefined;
  CreateDeck: undefined;
  DeckDetail: { deckId: string };
  CreateCard: { deckId: string };
  EditCard: { cardId: string; deckId: string };
  CardDetail: { cardId: string };
  Session: { mode?: 'complete' | 'timeboxed'; maxCards?: number };
  SessionSummary: {
    stats: { again: number; hard: number; good: number; easy: number; totalCards: number };
  };
  Settings: undefined;
  ImportCSV: { deckId: string };
  Engagement: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export const AppNavigator: React.FC = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Home"
        screenOptions={{
          headerShown: false,
        }}>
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
      </Stack.Navigator>
    </NavigationContainer>
  );
};
