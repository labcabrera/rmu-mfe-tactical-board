import i18next from 'i18next';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import { CssBaseline, ThemeProvider, createTheme } from '@mui/material';
import { NAMESPACE } from '../src/i18n';
import { createRoot } from 'react-dom/client';
import { TacticalScreen } from './TacticalScreen';
import { demoGameId, mockGameClient } from './mockGameClient';

const theme = createTheme({
  palette: {
    mode: 'dark',
    background: { default: '#111412', paper: '#191d19' },
    primary: { main: '#e9bd73', contrastText: '#1e190e' },
    text: { primary: '#f1ede0', secondary: '#b3b6a8' },
    divider: '#353b32',
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: 'system-ui, sans-serif',
    button: { textTransform: 'none', fontWeight: 700 },
  },
});

// The canvas and the editor panel take their texts from the locales of rmu-mfe-assets, like inside the shell. Without
// them (assets not running) the prototype still works and shows the keys.
async function start() {
  const base = process.env.RMU_MFE_ASSETS_URI || 'http://localhost/mfe/assets/';
  const texts = await fetch(`${base}locales/${NAMESPACE}_en.json`)
    .then((response) => (response.ok ? response.json() : {}))
    .catch(() => ({}));
  const i18n = i18next.createInstance();
  await i18n.use(initReactI18next).init({
    lng: 'en',
    defaultNS: NAMESPACE,
    resources: { en: { [NAMESPACE]: texts } },
    interpolation: { escapeValue: false },
  });

  createRoot(document.getElementById('root')!).render(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <TacticalScreen client={mockGameClient} gameId={demoGameId} gameName="The Old Gatehouse" />
      </ThemeProvider>
    </I18nextProvider>
  );
}

void start();
