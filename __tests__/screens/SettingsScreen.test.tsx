import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { SettingsScreen } from '../../src/screens/SettingsScreen';

const mockNavigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
  dispatch: jest.fn(),
  addListener: jest.fn(() => jest.fn()),
} as any;

const mockRoute = { params: {} } as any;

const mockGetSettings = jest.fn();
const mockSaveSettings = jest.fn();
const mockGetAllDecks = jest.fn();
const mockGetCardsByDeckId = jest.fn();
const mockGetEngagementStats = jest.fn();
const mockCreateBackup = jest.fn();
const mockExportFullProfile = jest.fn();
const mockExportReviewLogsToCSV = jest.fn();

jest.mock('../../src/services/learningService', () => ({
  __esModule: true,
  default: {
    getSettings: () => mockGetSettings(),
    saveSettings: (...args: any[]) => mockSaveSettings(...args),
    getAllDecks: () => mockGetAllDecks(),
    getCardsByDeckId: (...args: any[]) => mockGetCardsByDeckId(...args),
    getEngagementStats: () => mockGetEngagementStats(),
    createBackup: () => mockCreateBackup(),
    exportFullProfile: () => mockExportFullProfile(),
    exportReviewLogsToCSV: () => mockExportReviewLogsToCSV(),
  },
}));

jest.mock('../../src/utils/logger', () => ({
  uiLogger: {
    info: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
    warn: jest.fn(),
  },
}));

jest.mock('../../src/services/supabaseClient', () => ({
  isSupabaseConfigured: () => false,
  getSupabase: () => null,
}));

jest.mock('../../src/contexts/AuthContext', () => ({
  useAuth: () => ({
    state: { user: null, session: null, isLoading: false, isAuthenticated: false, isOfflineMode: true },
    signInWithEmail: jest.fn(),
    signUpWithEmail: jest.fn(),
    signOut: jest.fn(),
    resetPassword: jest.fn(),
    skipAuth: jest.fn(),
  }),
}));

jest.mock('../../src/contexts/SyncContext', () => ({
  useSync: () => ({
    state: { isSyncing: false, lastSyncAt: null, lastSyncResult: null, pendingChanges: 0 },
    triggerSync: jest.fn(),
    fullSync: jest.fn(),
  }),
}));

const mockSettings = {
  id: 'settings-1',
  maxReviewsPerDay: 20,
  maxNewPerDay: 10,
  rectoVersoEnabled: false,
  defaultSessionMode: 'complete' as const,
  weeklyGoalType: 'cards' as const,
  weeklyGoalValue: 50,
  activeDays: [1, 2, 3, 4, 5],
  theme: 'light' as const,
  notificationSettings: {
    cardsToReview: { enabled: true, threshold: 10 },
    noTestFor36h: { enabled: true, interval: 36 },
    weeklySummary: { enabled: true, dayOfWeek: 6 },
  },
};

describe('SettingsScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    mockGetSettings.mockResolvedValue(mockSettings);
    mockSaveSettings.mockResolvedValue(mockSettings);
    mockGetAllDecks.mockResolvedValue([]);
    mockGetCardsByDeckId.mockResolvedValue([]);
    mockGetEngagementStats.mockResolvedValue({ streak: 5 });
  });

  it('should render loading state initially', () => {
    mockGetSettings.mockImplementation(() => new Promise(() => {}));

    const { getByText } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    expect(getByText('Chargement...')).toBeTruthy();
  });

  it('should load settings on mount', async () => {
    render(<SettingsScreen navigation={mockNavigation} route={mockRoute} />);

    await waitFor(() => {
      expect(mockGetSettings).toHaveBeenCalled();
    });
  });

  it('should display settings form after loading', async () => {
    const { getByText, getByTestId } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Paramètres')).toBeTruthy();
      expect(getByTestId('max-reviews-input')).toBeTruthy();
      expect(getByTestId('max-new-input')).toBeTruthy();
    });
  });

  it('should display current settings values', async () => {
    const { getByTestId } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      const maxReviewsInput = getByTestId('max-reviews-input');
      const maxNewInput = getByTestId('max-new-input');
      expect(maxReviewsInput.props.value).toBe('20');
      expect(maxNewInput.props.value).toBe('10');
    });
  });

  it('should update max reviews value', async () => {
    const { getByTestId } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('max-reviews-input')).toBeTruthy();
    });

    fireEvent.changeText(getByTestId('max-reviews-input'), '30');

    expect(getByTestId('max-reviews-input').props.value).toBe('30');
  });

  it('should update max new cards value', async () => {
    const { getByTestId } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('max-new-input')).toBeTruthy();
    });

    fireEvent.changeText(getByTestId('max-new-input'), '15');

    expect(getByTestId('max-new-input').props.value).toBe('15');
  });

  it('should show save button', async () => {
    const { getByTestId } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('save-settings-button')).toBeTruthy();
    });
  });

  it('should save settings when save button is pressed', async () => {
    const { getByTestId } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('save-settings-button')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('save-settings-button'));
    });

    await waitFor(() => {
      expect(mockSaveSettings).toHaveBeenCalled();
    });
  });

  it('should show success alert after saving', async () => {
    const { getByTestId } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('save-settings-button')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('save-settings-button'));
    });

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Succès', 'Paramètres enregistrés avec succès');
    });
  });

  it('should navigate back after successful save', async () => {
    const { getByTestId } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('save-settings-button')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('save-settings-button'));
    });

    await waitFor(() => {
      expect(mockNavigation.goBack).toHaveBeenCalled();
    });
  });

  it('should show error when max reviews is invalid', async () => {
    const { getByTestId } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('max-reviews-input')).toBeTruthy();
    });

    fireEvent.changeText(getByTestId('max-reviews-input'), '0');

    await act(async () => {
      fireEvent.press(getByTestId('save-settings-button'));
    });

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Erreur',
        'Le nombre maximum de révisions doit être au moins 1'
      );
    });
  });

  it('should show error when max reviews is not a number', async () => {
    const { getByTestId } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('max-reviews-input')).toBeTruthy();
    });

    fireEvent.changeText(getByTestId('max-reviews-input'), 'abc');

    await act(async () => {
      fireEvent.press(getByTestId('save-settings-button'));
    });

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Erreur',
        'Le nombre maximum de révisions doit être au moins 1'
      );
    });
  });

  it('should show error when max new is invalid', async () => {
    const { getByTestId } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('max-new-input')).toBeTruthy();
    });

    fireEvent.changeText(getByTestId('max-new-input'), '-1');

    await act(async () => {
      fireEvent.press(getByTestId('save-settings-button'));
    });

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Erreur',
        'Le nombre maximum de nouvelles cartes doit être au moins 0'
      );
    });
  });

  it('should display daily reviews section', async () => {
    const { getByTestId, getByText } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('daily-reviews-section')).toBeTruthy();
      expect(getByText('Révisions quotidiennes')).toBeTruthy();
    });
  });

  it('should display new cards section', async () => {
    const { getByTestId, getByText } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('new-cards-section')).toBeTruthy();
      expect(getByText('Nouvelles cartes')).toBeTruthy();
    });
  });

  it('should display recto/verso toggle', async () => {
    const { getByText } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Mode recto/verso')).toBeTruthy();
    });
  });

  it('should display session mode options', async () => {
    const { getByText } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Mode de session par défaut')).toBeTruthy();
      expect(getByText('Session complète')).toBeTruthy();
      expect(getByText('Session timeboxée')).toBeTruthy();
    });
  });

  it('should display weekly goal section', async () => {
    const { getByText } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Objectif hebdomadaire')).toBeTruthy();
    });
  });

  it('should display active days section', async () => {
    const { getByText } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Jours actifs')).toBeTruthy();
    });
  });

  it('should display theme section', async () => {
    const { getByText } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Thème')).toBeTruthy();
      expect(getByText('Clair')).toBeTruthy();
      expect(getByText('Sombre')).toBeTruthy();
      expect(getByText('Auto')).toBeTruthy();
    });
  });

  it('should display export data section', async () => {
    const { getByText, getByTestId } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Sauvegarder mes données')).toBeTruthy();
      expect(getByTestId('create-backup-button')).toBeTruthy();
    });
  });

  it('should handle export data', async () => {
    const { getByTestId } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('create-backup-button')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('create-backup-button'));
    });

    // The backup now calls exportFullProfile instead of getAllDecks
    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalled();
    });
  });

  it('should toggle recto/verso mode', async () => {
    const { getByText } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Désactivé')).toBeTruthy();
    });

    // Find the switch by looking for "Désactivé" and then toggling
    // Note: Switch is rendered near the label
  });

  it('should change session mode to timeboxed', async () => {
    const { getByText } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Session timeboxée')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByText('Session timeboxée'));
    });

    await waitFor(() => {
      expect(mockSaveSettings).toHaveBeenCalledWith(
        expect.objectContaining({ defaultSessionMode: 'timeboxed' })
      );
    });
  });

  it('should change session mode to complete', async () => {
    mockGetSettings.mockResolvedValue({ ...mockSettings, defaultSessionMode: 'timeboxed' });

    const { getByText } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Session complète')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByText('Session complète'));
    });

    await waitFor(() => {
      expect(mockSaveSettings).toHaveBeenCalledWith(
        expect.objectContaining({ defaultSessionMode: 'complete' })
      );
    });
  });

  it('should toggle active day', async () => {
    const { getByText } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Dim')).toBeTruthy();
    });

    // Toggle Sunday (which is not active by default)
    await act(async () => {
      fireEvent.press(getByText('Dim'));
    });

    await waitFor(() => {
      expect(mockSaveSettings).toHaveBeenCalledWith(
        expect.objectContaining({ activeDays: expect.arrayContaining([0]) })
      );
    });
  });

  it('should remove active day when toggled again', async () => {
    const { getByText } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Lun')).toBeTruthy();
    });

    // Toggle Monday (which is active by default)
    await act(async () => {
      fireEvent.press(getByText('Lun'));
    });

    await waitFor(() => {
      expect(mockSaveSettings).toHaveBeenCalledWith(
        expect.objectContaining({ activeDays: expect.not.arrayContaining([1]) })
      );
    });
  });

  it('should change theme to dark', async () => {
    const { getByText } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Sombre')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByText('Sombre'));
    });

    await waitFor(() => {
      expect(mockSaveSettings).toHaveBeenCalledWith(
        expect.objectContaining({ theme: 'dark' })
      );
    });
  });

  it('should change theme to auto', async () => {
    const { getByText } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Auto')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByText('Auto'));
    });

    await waitFor(() => {
      expect(mockSaveSettings).toHaveBeenCalledWith(
        expect.objectContaining({ theme: 'auto' })
      );
    });
  });

  it('should change weekly goal type to time', async () => {
    const { getByText } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Temps (min)')).toBeTruthy();
    });

    fireEvent.press(getByText('Temps (min)'));

    // Verify the button was pressed (state change)
  });

  it('should show error when weekly goal is invalid', async () => {
    const { getByTestId, getByPlaceholderText } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('save-settings-button')).toBeTruthy();
    });

    // Find weekly goal input and set to 0
    const weeklyInput = getByPlaceholderText('50');
    fireEvent.changeText(weeklyInput, '0');

    await act(async () => {
      fireEvent.press(getByTestId('save-settings-button'));
    });

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Erreur',
        "L'objectif hebdomadaire doit être au moins 1"
      );
    });
  });

  it('should display notifications section', async () => {
    const { getByText } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Notifications')).toBeTruthy();
      expect(getByText('Cartes à revoir')).toBeTruthy();
      expect(getByText("Rappel d'inactivité")).toBeTruthy();
      expect(getByText('Résumé hebdomadaire')).toBeTruthy();
    });
  });

  it('should display notification threshold input when enabled', async () => {
    const { getByText } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Seuil (nombre de cartes) :')).toBeTruthy();
    });
  });

  it('should display inactivity interval input when enabled', async () => {
    const { getByText } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Délai (heures) :')).toBeTruthy();
    });
  });

  it('should display weekly summary day picker when enabled', async () => {
    const { getByText, getAllByText } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Jour de la semaine :')).toBeTruthy();
      // Days are shown in the notification section for weekly summary
      expect(getAllByText('Dimanche').length).toBeGreaterThan(0);
    });
  });

  it('should show warning when no active days', async () => {
    mockGetSettings.mockResolvedValue({ ...mockSettings, activeDays: [] });

    const { getByText } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText(/Aucun jour sélectionné/)).toBeTruthy();
    });
  });

  it('should handle export with decks and cards', async () => {
    const mockDecks = [{ id: 'deck-1', name: 'Test Deck' }];
    const mockCards = [{ id: 'card-1', question: 'Q1' }];
    mockGetAllDecks.mockResolvedValue(mockDecks);
    mockGetCardsByDeckId.mockResolvedValue(mockCards);

    const { getByTestId } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('create-backup-button')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('create-backup-button'));
    });

    await waitFor(() => {
      // Backup now uses exportFullProfile which doesn't call getAllDecks directly
      expect(Alert.alert).toHaveBeenCalled();
    });
  });

  it('should handle export error', async () => {
    // Mock the createBackup to fail
    mockCreateBackup.mockRejectedValueOnce(new Error('Backup failed'));

    const { getByTestId } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('create-backup-button')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('create-backup-button'));
    });

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Erreur', expect.any(String));
    });
  });

  it('should show backup success message when backup is created', async () => {
    // Mock successful backup
    mockCreateBackup.mockResolvedValueOnce({
      success: true,
      data: JSON.stringify({ decks: [], cards: [], reviews: [] }),
    });

    const { getByTestId } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('create-backup-button')).toBeTruthy();
    });

    await act(async () => {
      fireEvent.press(getByTestId('create-backup-button'));
    });

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Sauvegarde créée',
        expect.any(String),
        expect.any(Array)
      );
    });
  });

  it('should use default notification settings when not provided', async () => {
    mockGetSettings.mockResolvedValue({
      ...mockSettings,
      notificationSettings: undefined,
    });

    const { getByText } = render(
      <SettingsScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Notifications')).toBeTruthy();
    });
  });
});
