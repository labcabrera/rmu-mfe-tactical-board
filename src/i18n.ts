import { useTranslation } from 'react-i18next';

/** Locale namespace of this MFE: `rmu-mfe-assets/locales/tactical-board_<lang>.json` (workspace spec 086). */
export const NAMESPACE = 'tactical-board';

/** `t` bound to the namespace of the board, so it also works outside the shell's fallback chain. */
export const useBoardText = () => useTranslation(NAMESPACE).t;
