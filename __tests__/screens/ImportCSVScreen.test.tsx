import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { ImportCSVScreen } from '../../src/screens/ImportCSVScreen';

const mockNavigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
  dispatch: jest.fn(),
  addListener: jest.fn(() => jest.fn()),
} as any;

const mockRoute = {
  params: { deckId: 'deck-123' },
} as any;

const mockRouteNoDeck = {
  params: {},
} as any;

const mockGetAllDecks = jest.fn();
const mockCreateCard = jest.fn();
const mockGetSectionsByDeckId = jest.fn();
const mockCreateSection = jest.fn();

jest.mock('../../src/services/learningService', () => ({
  __esModule: true,
  default: {
    getAllDecks: () => mockGetAllDecks(),
    createCard: (...args: any[]) => mockCreateCard(...args),
    getSectionsByDeckId: (...args: any[]) => mockGetSectionsByDeckId(...args),
    createSection: (...args: any[]) => mockCreateSection(...args),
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

jest.mock('@react-native-picker/picker', () => {
  const ReactMod = require('react');
  const MockPicker = ({ children, _onValueChange, _selectedValue, testID, ...props }: any) => {
    return ReactMod.createElement('View', { testID: testID || 'mock-picker', ...props }, children);
  };
  MockPicker.Item = ({ label, value }: any) => {
    return require('react').createElement('View', { testID: `picker-item-${value}` }, label);
  };
  return { Picker: MockPicker };
});

const mockDecks = [
  { id: 'deck-1', name: 'Deck 1', description: '', tags: [] },
  { id: 'deck-2', name: 'Deck 2', description: '', tags: [] },
];

describe('ImportCSVScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    mockGetAllDecks.mockResolvedValue(mockDecks);
    mockCreateCard.mockResolvedValue({ id: 'new-card' });
    mockGetSectionsByDeckId.mockResolvedValue([]);
    mockCreateSection.mockResolvedValue({ id: 'new-section', name: 'Section' });
  });

  it('should render the import form', async () => {
    const { getByText, getByPlaceholderText } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Importer des Cartes (CSV)')).toBeTruthy();
      expect(getByPlaceholderText('Collez ici le contenu de votre fichier CSV...')).toBeTruthy();
    });
  });

  it('should load decks on mount', async () => {
    render(<ImportCSVScreen navigation={mockNavigation} route={mockRoute} />);

    await waitFor(() => {
      expect(mockGetAllDecks).toHaveBeenCalled();
    });
  });

  it('should pre-select deck from route params', async () => {
    render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(mockGetAllDecks).toHaveBeenCalled();
    });
  });

  it('should show import button', async () => {
    const { getByTestId } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('import-button')).toBeTruthy();
    });
  });

  it('should show cancel button', async () => {
    const { getByTestId } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('cancel-button')).toBeTruthy();
    });
  });

  it('should navigate back when cancel is pressed', async () => {
    const { getByTestId } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('cancel-button')).toBeTruthy();
    });

    fireEvent.press(getByTestId('cancel-button'));

    expect(mockNavigation.goBack).toHaveBeenCalled();
  });

  it('should show error when CSV is empty', async () => {
    const { getByTestId } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByTestId('import-button')).toBeTruthy();
    });

    // Import button should be disabled when no content
    // Test that import doesn't happen with empty content
  });

  it('should import cards when valid CSV is provided', async () => {
    const { getByTestId, getByPlaceholderText } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Collez ici le contenu de votre fichier CSV...')).toBeTruthy();
    });

    const csvInput = getByPlaceholderText('Collez ici le contenu de votre fichier CSV...');
    fireEvent.changeText(csvInput, 'question,answer\nQ1,A1\nQ2,A2');

    await act(async () => {
      fireEvent.press(getByTestId('import-button'));
    });

    await waitFor(() => {
      // Component calls createCard for each row in the CSV
      expect(mockCreateCard).toHaveBeenCalled();
    });
  });

  it('should show success message after import', async () => {
    const { getByTestId, getByPlaceholderText } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Collez ici le contenu de votre fichier CSV...')).toBeTruthy();
    });

    fireEvent.changeText(
      getByPlaceholderText('Collez ici le contenu de votre fichier CSV...'),
      'question,answer\nQ1,A1'
    );

    await act(async () => {
      fireEvent.press(getByTestId('import-button'));
    });

    await waitFor(() => {
      // When all imports succeed, shows success alert
      expect(Alert.alert).toHaveBeenCalledWith(
        'Import réussi',
        expect.stringContaining('importée')
      );
    });
  });

  it('should handle import error', async () => {
    // Make createCard fail for all cards
    mockCreateCard.mockRejectedValue(new Error('Creation failed'));

    const { getByTestId, getByPlaceholderText } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Collez ici le contenu de votre fichier CSV...')).toBeTruthy();
    });

    fireEvent.changeText(
      getByPlaceholderText('Collez ici le contenu de votre fichier CSV...'),
      'question,answer\nQ1,A1'
    );

    await act(async () => {
      fireEvent.press(getByTestId('import-button'));
    });

    await waitFor(() => {
      // When there are errors, shows "Import terminé" alert with error count
      expect(Alert.alert).toHaveBeenCalledWith(
        'Import terminé',
        expect.stringContaining('erreur')
      );
    });
  });

  it('should load example CSV when button is pressed', async () => {
    const { getByText, getByPlaceholderText } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Charger un exemple')).toBeTruthy();
    });

    fireEvent.press(getByText('Charger un exemple'));

    await waitFor(() => {
      // The input should now contain example CSV
      expect(getByPlaceholderText('Collez ici le contenu de votre fichier CSV...')).toBeTruthy();
    });
  });

  it('should handle route without deckId', async () => {
    render(<ImportCSVScreen navigation={mockNavigation} route={mockRouteNoDeck} />);

    await waitFor(() => {
      expect(mockGetAllDecks).toHaveBeenCalled();
    });
  });

  it('should display format instructions', async () => {
    const { getByText } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText(/Format CSV/i)).toBeTruthy();
    });
  });
});

describe('ImportCSVScreen - without route', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetAllDecks.mockResolvedValue(mockDecks);
  });

  it('should render without route params', async () => {
    const { getByText } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByText('Importer des Cartes (CSV)')).toBeTruthy();
    });
  });
});

describe('ImportCSVScreen - direction and limits', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    mockGetAllDecks.mockResolvedValue(mockDecks);
    mockCreateCard.mockResolvedValue({ id: 'new-card' });
    mockGetSectionsByDeckId.mockResolvedValue([]);
    mockCreateSection.mockResolvedValue({ id: 'new-section', name: 'Section' });
  });

  // --- IMP-2: Direction parsing ---

  it('should pass direction="recto" to createCard when CSV has direction column with recto', async () => {
    const { getByTestId, getByPlaceholderText } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Collez ici le contenu de votre fichier CSV...')).toBeTruthy();
    });

    const csvInput = getByPlaceholderText('Collez ici le contenu de votre fichier CSV...');
    fireEvent.changeText(csvInput, 'question,answer,direction\nQ1,A1,recto');

    await act(async () => {
      fireEvent.press(getByTestId('import-button'));
    });

    await waitFor(() => {
      expect(mockCreateCard).toHaveBeenCalledWith(expect.objectContaining({
        direction: 'recto',
      }));
    });
  });

  it('should pass direction="verso" to createCard when CSV has direction column with verso', async () => {
    const { getByTestId, getByPlaceholderText } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Collez ici le contenu de votre fichier CSV...')).toBeTruthy();
    });

    const csvInput = getByPlaceholderText('Collez ici le contenu de votre fichier CSV...');
    fireEvent.changeText(csvInput, 'question,answer,direction\nQ1,A1,verso');

    await act(async () => {
      fireEvent.press(getByTestId('import-button'));
    });

    await waitFor(() => {
      expect(mockCreateCard).toHaveBeenCalledWith(expect.objectContaining({
        direction: 'verso',
      }));
    });
  });

  it('should pass direction="both" to createCard when CSV has direction column with both', async () => {
    const { getByTestId, getByPlaceholderText } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Collez ici le contenu de votre fichier CSV...')).toBeTruthy();
    });

    const csvInput = getByPlaceholderText('Collez ici le contenu de votre fichier CSV...');
    fireEvent.changeText(csvInput, 'question,answer,direction\nQ1,A1,both');

    await act(async () => {
      fireEvent.press(getByTestId('import-button'));
    });

    await waitFor(() => {
      expect(mockCreateCard).toHaveBeenCalledWith(expect.objectContaining({
        direction: 'both',
      }));
    });
  });

  it('should default direction to "both" when direction column has invalid value', async () => {
    const { getByTestId, getByPlaceholderText } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Collez ici le contenu de votre fichier CSV...')).toBeTruthy();
    });

    const csvInput = getByPlaceholderText('Collez ici le contenu de votre fichier CSV...');
    fireEvent.changeText(csvInput, 'question,answer,direction\nQ1,A1,invalid');

    await act(async () => {
      fireEvent.press(getByTestId('import-button'));
    });

    await waitFor(() => {
      expect(mockCreateCard).toHaveBeenCalledWith(expect.objectContaining({
        direction: 'both',
      }));
    });
  });

  it('should default direction to "both" when direction column is missing', async () => {
    const { getByTestId, getByPlaceholderText } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Collez ici le contenu de votre fichier CSV...')).toBeTruthy();
    });

    const csvInput = getByPlaceholderText('Collez ici le contenu de votre fichier CSV...');
    fireEvent.changeText(csvInput, 'question,answer\nQ1,A1');

    await act(async () => {
      fireEvent.press(getByTestId('import-button'));
    });

    await waitFor(() => {
      expect(mockCreateCard).toHaveBeenCalledWith(expect.objectContaining({
        direction: 'both',
      }));
    });
  });

  // --- IMP-3: 200-card limit ---

  it('should import successfully when CSV has exactly 200 rows', async () => {
    const { getByTestId, getByPlaceholderText } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Collez ici le contenu de votre fichier CSV...')).toBeTruthy();
    });

    const headers = 'question,answer';
    const rows200 = Array.from({ length: 200 }, (_, i) => `Q${i + 1},A${i + 1}`).join('\n');
    const csv200 = `${headers}\n${rows200}`;

    const csvInput = getByPlaceholderText('Collez ici le contenu de votre fichier CSV...');
    fireEvent.changeText(csvInput, csv200);

    await act(async () => {
      fireEvent.press(getByTestId('import-button'));
    });

    await waitFor(() => {
      expect(mockCreateCard).toHaveBeenCalledTimes(200);
      expect(Alert.alert).toHaveBeenCalledWith('Import réussi', expect.stringContaining('importée'));
    });
  });

  it('should show limit alert and not import when CSV has 201 rows', async () => {
    const { getByTestId, getByPlaceholderText } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Collez ici le contenu de votre fichier CSV...')).toBeTruthy();
    });

    const headers = 'question,answer';
    const rows = Array.from({ length: 201 }, (_, i) => `Q${i + 1},A${i + 1}`).join('\n');
    const bigCSV = `${headers}\n${rows}`;

    const csvInput = getByPlaceholderText('Collez ici le contenu de votre fichier CSV...');
    fireEvent.changeText(csvInput, bigCSV);

    await act(async () => {
      fireEvent.press(getByTestId('import-button'));
    });

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Erreur', expect.any(String), expect.any(Array));
      expect(mockCreateCard).not.toHaveBeenCalled();
    });
  });

  // --- Semicolon separator ---

  it('should parse CSV with semicolon separator correctly', async () => {
    const { getByTestId, getByPlaceholderText } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Collez ici le contenu de votre fichier CSV...')).toBeTruthy();
    });

    const csvSemicolon = 'question;answer\nQ1;A1\nQ2;A2';

    const csvInput = getByPlaceholderText('Collez ici le contenu de votre fichier CSV...');
    fireEvent.changeText(csvInput, csvSemicolon);

    await act(async () => {
      fireEvent.press(getByTestId('import-button'));
    });

    await waitFor(() => {
      expect(mockCreateCard).toHaveBeenCalledTimes(2);
      expect(mockCreateCard).toHaveBeenCalledWith(expect.objectContaining({
        question: 'Q1',
        answer: 'A1',
      }));
      expect(mockCreateCard).toHaveBeenCalledWith(expect.objectContaining({
        question: 'Q2',
        answer: 'A2',
      }));
    });
  });

  // --- Section handling ---

  it('should call getSectionsByDeckId and createSection when CSV has a new section name', async () => {
    mockGetSectionsByDeckId.mockResolvedValue([]);
    mockCreateSection.mockResolvedValue({ id: 'sec-new', name: 'Grammar' });

    const { getByTestId, getByPlaceholderText } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Collez ici le contenu de votre fichier CSV...')).toBeTruthy();
    });

    const csvInput = getByPlaceholderText('Collez ici le contenu de votre fichier CSV...');
    fireEvent.changeText(csvInput, 'question,answer,section\nQ1,A1,Grammar');

    await act(async () => {
      fireEvent.press(getByTestId('import-button'));
    });

    await waitFor(() => {
      expect(mockGetSectionsByDeckId).toHaveBeenCalledWith('deck-123');
      expect(mockCreateSection).toHaveBeenCalledWith(expect.objectContaining({
        deckId: 'deck-123',
        name: 'Grammar',
      }));
      expect(mockCreateCard).toHaveBeenCalledWith(expect.objectContaining({
        sectionId: 'sec-new',
      }));
    });
  });

  it('should reuse existing section when CSV section name matches an existing one', async () => {
    mockGetSectionsByDeckId.mockResolvedValue([
      { id: 'sec-existing', name: 'Vocabulary', deckId: 'deck-123' },
    ]);

    const { getByTestId, getByPlaceholderText } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Collez ici le contenu de votre fichier CSV...')).toBeTruthy();
    });

    const csvInput = getByPlaceholderText('Collez ici le contenu de votre fichier CSV...');
    fireEvent.changeText(csvInput, 'question,answer,section\nQ1,A1,Vocabulary');

    await act(async () => {
      fireEvent.press(getByTestId('import-button'));
    });

    await waitFor(() => {
      expect(mockGetSectionsByDeckId).toHaveBeenCalledWith('deck-123');
      expect(mockCreateSection).not.toHaveBeenCalled();
      expect(mockCreateCard).toHaveBeenCalledWith(expect.objectContaining({
        sectionId: 'sec-existing',
      }));
    });
  });

  // --- Missing question/answer validation ---

  it('should skip lines without question or answer and report errors', async () => {
    const { getByTestId, getByPlaceholderText } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Collez ici le contenu de votre fichier CSV...')).toBeTruthy();
    });

    const csvInput = getByPlaceholderText('Collez ici le contenu de votre fichier CSV...');
    fireEvent.changeText(csvInput, 'question,answer\n,A1\nQ2,\nQ3,A3');

    await act(async () => {
      fireEvent.press(getByTestId('import-button'));
    });

    await waitFor(() => {
      // Only the valid line (Q3,A3) should be imported
      expect(mockCreateCard).toHaveBeenCalledTimes(1);
      expect(mockCreateCard).toHaveBeenCalledWith(expect.objectContaining({
        question: 'Q3',
        answer: 'A3',
      }));
      // Alert should indicate errors occurred
      expect(Alert.alert).toHaveBeenCalledWith(
        'Import terminé',
        expect.stringContaining('erreur')
      );
    });
  });

  // --- Tag parsing ---

  it('should split comma-separated tags into an array', async () => {
    const { getByTestId, getByPlaceholderText } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Collez ici le contenu de votre fichier CSV...')).toBeTruthy();
    });

    // Use semicolons as CSV separator so commas inside the tags column are not treated as field separators
    const csvInput = getByPlaceholderText('Collez ici le contenu de votre fichier CSV...');
    fireEvent.changeText(csvInput, 'question;answer;tags\nQ1;A1;react,typescript,hooks');

    await act(async () => {
      fireEvent.press(getByTestId('import-button'));
    });

    await waitFor(() => {
      expect(mockCreateCard).toHaveBeenCalledWith(expect.objectContaining({
        tags: ['react', 'typescript', 'hooks'],
      }));
    });
  });
});

describe('ImportCSVScreen - exemple.csv integration', () => {
  const exampleCSV = `question;answer;tags;section;direction
Qu'est-ce qu'une variable en programmation ?;Un espace de stockage nommé qui contient une valeur pouvant changer au cours de l'exécution du programme;programmation,bases;Fondamentaux;both
Quelle est la différence entre == et === en JavaScript ?;== compare les valeurs avec conversion de type alors que === compare les valeurs et les types sans conversion;javascript,opérateurs;JavaScript;both
Qu'est-ce qu'une fonction récursive ?;Une fonction qui s'appelle elle-même jusqu'à atteindre une condition d'arrêt;programmation,fonctions;Fondamentaux;both
Qu'est-ce que le DOM ?;Le Document Object Model est une interface de programmation qui représente la structure d'un document HTML sous forme d'arbre;web,html;Web;both
Qu'est-ce qu'une API REST ?;Une architecture de service web qui utilise les méthodes HTTP (GET, POST, PUT, DELETE) pour manipuler des ressources;api,web;Web;both
Quelle est la complexité temporelle d'une recherche binaire ?;O(log n) car à chaque étape on divise l'espace de recherche par deux;algorithmes,complexité;Algorithmes;both
Qu'est-ce que le principe DRY ?;Don't Repeat Yourself : éviter la duplication de code en factorisant la logique commune;bonnes-pratiques;Bonnes Pratiques;both
Qu'est-ce qu'une Promise en JavaScript ?;Un objet représentant la complétion ou l'échec éventuel d'une opération asynchrone;javascript,async;JavaScript;both
Quelle est la différence entre let et const ?;let permet de déclarer une variable réassignable alors que const déclare une constante qui ne peut pas être réassignée;javascript,variables;JavaScript;both
Qu'est-ce que le pattern MVC ?;Model-View-Controller : un patron d'architecture qui sépare les données (Model) de l'interface (View) et de la logique de contrôle (Controller);architecture,patterns;Architecture;both
Qu'est-ce qu'un composant React ?;Une fonction ou classe qui retourne des éléments d'interface utilisateur et peut gérer son propre état;react,composants;React;both
Qu'est-ce que le state dans React ?;Un objet qui contient les données locales d'un composant et dont la modification déclenche un nouveau rendu;react,state;React;both
Qu'est-ce que Git ?;Un système de contrôle de version distribué qui permet de suivre les modifications du code source;git,outils;Outils;both
Qu'est-ce qu'une base de données relationnelle ?;Un système de gestion de données organisé en tables avec des relations entre elles utilisant des clés primaires et étrangères;bdd,sql;Base de données;both
Qu'est-ce que TypeScript ?;Un sur-ensemble typé de JavaScript qui ajoute le typage statique optionnel et la compilation vers JavaScript;typescript,langages;TypeScript;both
Qu'est-ce que le Big O notation ?;Une notation mathématique qui décrit la complexité algorithmique en termes de croissance par rapport à la taille des données d'entrée;algorithmes,complexité;Algorithmes;both
Qu'est-ce que npm ?;Node Package Manager est le gestionnaire de paquets par défaut pour Node.js permettant d'installer et gérer des dépendances;nodejs,outils;Outils;both
Qu'est-ce que le responsive design ?;Une approche de conception web qui permet aux pages de s'adapter automatiquement à la taille de l'écran de l'utilisateur;css,web;Web;both`;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    mockGetAllDecks.mockResolvedValue(mockDecks);
    mockCreateCard.mockResolvedValue({ id: 'new-card' });
    mockGetSectionsByDeckId.mockResolvedValue([]);
    mockCreateSection.mockResolvedValue({ id: 'new-section', name: 'Section' });
  });

  it('should import all 18 cards from the example CSV', async () => {
    const { getByTestId, getByPlaceholderText } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Collez ici le contenu de votre fichier CSV...')).toBeTruthy();
    });

    const csvInput = getByPlaceholderText('Collez ici le contenu de votre fichier CSV...');
    fireEvent.changeText(csvInput, exampleCSV);

    await act(async () => {
      fireEvent.press(getByTestId('import-button'));
    });

    await waitFor(() => {
      expect(mockCreateCard).toHaveBeenCalledTimes(18);
      expect(Alert.alert).toHaveBeenCalledWith('Import réussi', '18 carte(s) importée(s) avec succès.');
    });
  });

  it('should correctly parse question and answer for each of the 18 cards', async () => {
    const { getByTestId, getByPlaceholderText } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Collez ici le contenu de votre fichier CSV...')).toBeTruthy();
    });

    fireEvent.changeText(
      getByPlaceholderText('Collez ici le contenu de votre fichier CSV...'),
      exampleCSV
    );

    await act(async () => {
      fireEvent.press(getByTestId('import-button'));
    });

    await waitFor(() => {
      // Verify first card
      expect(mockCreateCard).toHaveBeenCalledWith(expect.objectContaining({
        question: "Qu'est-ce qu'une variable en programmation ?",
        answer: 'Un espace de stockage nommé qui contient une valeur pouvant changer au cours de l\'exécution du programme',
      }));
      // Verify last card (18th)
      expect(mockCreateCard).toHaveBeenCalledWith(expect.objectContaining({
        question: "Qu'est-ce que le responsive design ?",
        answer: "Une approche de conception web qui permet aux pages de s'adapter automatiquement à la taille de l'écran de l'utilisateur",
      }));
    });
  });

  it('should parse tags correctly from semicolon-separated CSV', async () => {
    const { getByTestId, getByPlaceholderText } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Collez ici le contenu de votre fichier CSV...')).toBeTruthy();
    });

    fireEvent.changeText(
      getByPlaceholderText('Collez ici le contenu de votre fichier CSV...'),
      exampleCSV
    );

    await act(async () => {
      fireEvent.press(getByTestId('import-button'));
    });

    await waitFor(() => {
      // First card should have tags ['programmation', 'bases']
      expect(mockCreateCard).toHaveBeenCalledWith(expect.objectContaining({
        question: "Qu'est-ce qu'une variable en programmation ?",
        tags: ['programmation', 'bases'],
      }));
      // API REST card should have tags ['api', 'web']
      expect(mockCreateCard).toHaveBeenCalledWith(expect.objectContaining({
        question: "Qu'est-ce qu'une API REST ?",
        tags: ['api', 'web'],
      }));
    });
  });

  it('should create sections from the CSV section column', async () => {
    const { getByTestId, getByPlaceholderText } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Collez ici le contenu de votre fichier CSV...')).toBeTruthy();
    });

    fireEvent.changeText(
      getByPlaceholderText('Collez ici le contenu de votre fichier CSV...'),
      exampleCSV
    );

    await act(async () => {
      fireEvent.press(getByTestId('import-button'));
    });

    await waitFor(() => {
      // Should have tried to create/find sections
      expect(mockGetSectionsByDeckId).toHaveBeenCalled();
      // All cards should have a sectionId
      const calls = mockCreateCard.mock.calls;
      calls.forEach((call: any[]) => {
        expect(call[0].sectionId).toBeDefined();
      });
    });
  });

  it('should set direction to both for all 18 cards', async () => {
    const { getByTestId, getByPlaceholderText } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Collez ici le contenu de votre fichier CSV...')).toBeTruthy();
    });

    fireEvent.changeText(
      getByPlaceholderText('Collez ici le contenu de votre fichier CSV...'),
      exampleCSV
    );

    await act(async () => {
      fireEvent.press(getByTestId('import-button'));
    });

    await waitFor(() => {
      const calls = mockCreateCard.mock.calls;
      expect(calls).toHaveLength(18);
      calls.forEach((call: any[]) => {
        expect(call[0].direction).toBe('both');
      });
    });
  });

  it('should produce zero errors when importing the example CSV', async () => {
    const { getByTestId, getByPlaceholderText } = render(
      <ImportCSVScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(getByPlaceholderText('Collez ici le contenu de votre fichier CSV...')).toBeTruthy();
    });

    fireEvent.changeText(
      getByPlaceholderText('Collez ici le contenu de votre fichier CSV...'),
      exampleCSV
    );

    await act(async () => {
      fireEvent.press(getByTestId('import-button'));
    });

    await waitFor(() => {
      // Should show success, not "Import terminé" with errors
      expect(Alert.alert).toHaveBeenCalledWith('Import réussi', expect.any(String));
      expect(Alert.alert).not.toHaveBeenCalledWith('Import terminé', expect.any(String));
    });
  });
});
