import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from 'react-oidc-context';
import { useNavigate, useParams } from 'react-router-dom';
import { Alert, Box, Button, Stack } from '@mui/material';
import { LoadingState, useNotify } from '@labcabrera-rmu/rmu-react-shared-lib';
import { fetchBoard, fetchGameSides, updateBoard } from '../api/board.api';
import type { Board, BoardGame, GameSide } from '../api/board.dto';
import { deployActors } from '../board/deployment';
import { useBoardText } from '../i18n';
import BoardSession from './BoardSession';

type Loaded = { game: BoardGame; board: Board; sides: GameSide[] };
type LoadState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: Loaded };

/** Whether the user may change the layout: who manages the game, while it is not finished. */
const canEdit = (game: BoardGame) => game.access === 'manage' && game.status !== 'finished';

/**
 * The board of a tactical game (workspace spec 105). It loads the layout the API stores; for a game without a board,
 * who manages it gets one created with every actor deployed by sides.
 */
const BoardPage = () => {
  const { gameId = '' } = useParams();
  const auth = useAuth();
  const authRef = useRef(auth);
  authRef.current = auth;
  const navigate = useNavigate();
  const notify = useNotify();
  const t = useBoardText();
  const [load, setLoad] = useState<LoadState>({ status: 'loading' });
  // Bumped by every load: an answer of an older one is dropped.
  const request = useRef(0);

  const reload = useCallback(
    async (silent = false) => {
      const current = ++request.current;
      if (!silent) setLoad({ status: 'loading' });
      try {
        const [{ game, board }, sides] = await Promise.all([
          fetchBoard(gameId, authRef.current),
          // The sides only group and color the tokens: the board still works without them.
          fetchGameSides(gameId, authRef.current).catch(() => [] as GameSide[]),
        ]);
        let stored = board;
        if (board.version === 0 && canEdit(game) && game.actors.length > 0) {
          const actorPositions = deployActors(game.actors, sides, board.dimensions);
          stored = await updateBoard(gameId, { actorPositions }, authRef.current);
        }
        if (current === request.current) setLoad({ status: 'ready', data: { game, board: stored, sides } });
      } catch (error) {
        if (current !== request.current) return;
        // A background refresh that fails keeps what is on screen.
        if (silent) return;
        console.error('[tactical-board] The board could not be loaded', error);
        setLoad({ status: 'error' });
      }
    },
    [gameId]
  );

  useEffect(() => {
    void reload();
    return () => {
      // Drops the answer of a load still on its way.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      request.current++;
    };
  }, [reload]);

  const backToGame = () => navigate(`/tactical/combat/${gameId}`);

  if (load.status === 'loading') {
    return <LoadingState />;
  }
  if (load.status === 'error') {
    return (
      <Box sx={{ p: 3 }}>
        <Alert
          severity="error"
          action={
            <Stack direction="row" spacing={1}>
              <Button color="inherit" onClick={() => void reload()}>
                {t('board-retry')}
              </Button>
              <Button color="inherit" onClick={backToGame}>
                {t('board-back-to-game')}
              </Button>
            </Stack>
          }
        >
          {t('board-load-error')}
        </Alert>
      </Box>
    );
  }

  const { game, board, sides } = load.data;
  if (board.version === 0 && !canEdit(game)) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert
          severity="info"
          action={
            <Button color="inherit" onClick={backToGame}>
              {t('board-back-to-game')}
            </Button>
          }
        >
          {t('board-not-created', { game: game.name })}
        </Alert>
      </Box>
    );
  }

  return (
    <BoardSession
      // A new version (saved here or by another session) starts from the stored layout again.
      key={`${game.id}:${board.version}`}
      game={game}
      board={board}
      sides={sides}
      canEdit={canEdit(game)}
      onBack={backToGame}
      onRefresh={(silent) => reload(silent)}
      onSaved={(saved) => setLoad({ status: 'ready', data: { game, board: saved, sides } })}
      onConflict={() => {
        notify.warning(t('board-version-conflict'));
        void reload();
      }}
    />
  );
};

export default BoardPage;
