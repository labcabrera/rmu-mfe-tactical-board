import { lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { MfeRoot, NotFound } from '@labcabrera-rmu/rmu-react-shared-lib';
import { NAMESPACE } from './i18n';

const BoardPage = lazy(() => import('./pages/BoardPage'));

// Mounted by the shell under /tactical-board/* (workspace spec 105). The board fills the window: no padding.
const App = () => (
  <MfeRoot namespace={NAMESPACE}>
    <Routes>
      <Route path="/games/:gameId" element={<BoardPage />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  </MfeRoot>
);

export default App;
