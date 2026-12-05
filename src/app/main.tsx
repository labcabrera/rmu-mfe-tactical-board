import { CssBaseline, ThemeProvider, createTheme } from '@mui/material';
import { createRoot } from 'react-dom/client';
import { TacticalScreen } from '../features/tactical/TacticalScreen';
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

createRoot(document.getElementById('root')!).render(
  <ThemeProvider theme={theme}>
    <CssBaseline />
    <TacticalScreen client={mockGameClient} gameId={demoGameId} gameName="The Old Gatehouse" />
  </ThemeProvider>,
);
