import {
  Alert, Avatar, Box, Button, ButtonBase, Chip, CircularProgress, Divider,
  MenuItem, Paper, Stack, TextField, Typography,
} from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import { GameBoard } from './GameBoard';
import {
  board, distanceBetween, isOnBoard, phases, type Character, type Declaration,
  type GameClient, type Phase, type Point, type Round,
} from './game';

interface ScreenProps {
  client: GameClient;
  gameId: string;
  gameName: string;
}

type GameData = { characters: Character[]; round: Round };
type LoadState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: GameData };
type Movement = {
  declaration: Declaration;
  status: 'pending' | 'executed';
  error?: string;
};
type Draft = { paceId: string; destination?: Point; picking: boolean };

export function TacticalScreen(props: ScreenProps) {
  return <GameLoader key={props.gameId} {...props} />;
}

function GameLoader({ client, gameId, gameName }: ScreenProps) {
  const [load, setLoad] = useState<LoadState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    let current = true;
    Promise.all([client.listCharacters(gameId), client.getInitialRound(gameId)])
      .then(([characters, round]) => {
        if (current) setLoad({ status: 'ready', data: { characters, round } });
      })
      .catch(() => {
        if (current) setLoad({ status: 'error' });
      });
    return () => { current = false; };
  }, [client, gameId, attempt]);

  return (
    <Box component="main" sx={{ display: 'flex', flexDirection: 'column', height: '100dvh', overflow: 'hidden' }}>
      <Stack component="header" direction="row" spacing={1.5}
        sx={{ alignItems: 'center', px: { xs: 1.5, sm: 2.5 }, py: 1, flexShrink: 0, borderBottom: 1, borderColor: 'divider' }}>
        <Box sx={{
          width: 34, height: 34, flexShrink: 0, display: { xs: 'none', sm: 'grid' }, placeItems: 'center',
          border: 1, borderColor: 'primary.main', borderRadius: 2, color: 'primary.main', fontSize: 20,
        }} aria-hidden>
          ◇
        </Box>
        <Typography component="h1" sx={{
          flex: 1, minWidth: 0, fontFamily: 'Georgia, serif', fontSize: { xs: '1.125rem', sm: '1.4rem' },
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}>
          {gameName}
        </Typography>
        {load.status === 'ready' && (
          <Button variant="outlined" aria-controls="round-sidebar" aria-expanded={sidebarOpen}
            sx={{ flexShrink: 0, minHeight: 44 }} onClick={() => setSidebarOpen((open) => !open)}>
            {sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
          </Button>
        )}
      </Stack>

      {load.status === 'loading' && (
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center', p: 2 }} role="status">
          <CircularProgress size={22} />
          <Typography>Loading game…</Typography>
        </Stack>
      )}
      {load.status === 'error' && (
        <Alert severity="error" sx={{ m: 2 }} action={<Button color="inherit" onClick={() => {
          setLoad({ status: 'loading' });
          setAttempt((value) => value + 1);
        }}>Retry</Button>}>
          The game could not be loaded.
        </Alert>
      )}
      {load.status === 'ready' && <GameSession {...load.data} client={client} gameId={gameId} sidebarOpen={sidebarOpen} />}
    </Box>
  );
}

function GameSession({ characters, round, client, gameId, sidebarOpen }:
  GameData & Pick<ScreenProps, 'client' | 'gameId'> & { sidebarOpen: boolean }) {
  const [phase, setPhase] = useState<Phase | null>(round.phase);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [participants, setParticipants] = useState(round.participants);
  const [movements, setMovements] = useState<Partial<Record<string, Movement>>>({});
  const [draft, setDraft] = useState<Draft | null>(null);
  const [executingId, setExecutingId] = useState<string | null>(null);
  const [phaseMessage, setPhaseMessage] = useState('');
  const execution = useRef(false);

  const initiativeById = new Map(participants.map((participant) => [participant.characterId, participant]));
  const tokens = characters.flatMap((character) => {
    const participant = initiativeById.get(character.id);
    return participant ? [{ ...participant, character }] : [];
  });
  const initiativeOrder = [...tokens].sort((a, b) => b.initiative - a.initiative);
  const selected = tokens.find(({ characterId }) => characterId === selectedId);
  const movement = selectedId ? movements[selectedId] : undefined;
  const pending = movement?.status === 'pending';
  const destination = draft?.destination ?? (pending ? movement.declaration.destination : undefined);
  const isExecuting = executingId !== null;

  function selectCharacter(id: string) {
    if (id === selectedId) return;
    setSelectedId(id);
    setDraft(null);
  }

  function beginDraft() {
    if (!selected) return;
    setDraft({
      paceId: pending ? movement.declaration.paceId : selected.character.paces[0]?.id ?? '',
      destination: pending ? movement.declaration.destination : undefined,
      picking: true,
    });
  }

  function declareMovement() {
    if (!phase || !selected || !draft?.paceId || !draft.destination || !isOnBoard(draft.destination) || execution.current) return;
    const declaration = {
      phase, characterId: selected.characterId, paceId: draft.paceId, destination: draft.destination,
    };
    setMovements((previous) => ({
      ...previous,
      [selected.characterId]: { declaration, status: 'pending' },
    }));
    setDraft(null);
    setPhaseMessage('');
  }

  function cancelMovement() {
    if (!selectedId || execution.current) return;
    setMovements((previous) => ({ ...previous, [selectedId]: undefined }));
    setDraft(null);
    setPhaseMessage('');
  }

  async function executeMovement() {
    if (!selected || !phase || !pending || execution.current || movement.declaration.phase !== phase) return;
    const { characterId, position } = selected;
    const { declaration } = movement;
    execution.current = true;
    setExecutingId(characterId);

    try {
      const result = await client.resolveMovement(gameId, declaration, position);
      if (result.ok) {
        setParticipants((previous) => previous.map((participant) =>
          participant.characterId === characterId ? { ...participant, position: result.position } : participant));
        setMovements((previous) => ({ ...previous, [characterId]: { declaration, status: 'executed' } }));
        setPhaseMessage('');
      } else {
        setMovements((previous) => ({
          ...previous,
          [characterId]: { declaration, status: 'pending', error: result.reason },
        }));
      }
    } catch {
      setMovements((previous) => ({
        ...previous,
        [characterId]: { declaration, status: 'pending', error: 'The move could not be resolved. Try again.' },
      }));
    } finally {
      execution.current = false;
      setExecutingId(null);
    }
  }

  function closePhase() {
    if (!phase || execution.current) return;
    if (Object.values(movements).some((entry) => entry?.status === 'pending')) {
      setPhaseMessage('Execute or cancel all pending moves before closing this phase.');
      return;
    }
    setPhase(phases[phase] ?? null);
    setMovements({});
    setDraft(null);
    setPhaseMessage('');
  }

  return (
    <Box sx={{
      flex: 1, minHeight: 0, position: 'relative', display: 'grid', gridTemplateRows: 'minmax(0, 1fr)',
      gridTemplateColumns: {
        xs: 'minmax(0, 1fr)',
        md: sidebarOpen ? 'minmax(0, 1fr) 320px' : 'minmax(0, 1fr)',
        lg: sidebarOpen ? 'minmax(0, 1fr) 360px' : 'minmax(0, 1fr)',
      },
    }}>
      <Box component="section" aria-label="Board viewport"
        sx={{ display: 'flex', position: 'relative', minWidth: 0, minHeight: 0 }}>
        <GameBoard
          tokens={tokens}
          characters={characters}
          selectedId={selectedId}
          destination={destination}
          pickingDestination={draft?.picking ?? false}
          onSelect={selectCharacter}
          onDestination={(point) => setDraft((current) => current && { ...current, destination: point })}
        />
        <Box sx={{
          position: 'absolute', top: 12, left: 12, maxWidth: 'calc(100% - 24px)', pointerEvents: 'none',
          bgcolor: 'background.paper', border: 1, borderColor: 'divider', borderRadius: 1, px: 1.25, py: 0.6,
        }}>
          <Typography variant="body2" color="text.secondary">
            {characters.length === 0 ? 'This game has no characters.' :
              draft?.picking ? 'Click the board or use its arrow keys to choose a destination.' :
              `${board.grid} m grid · Drag to pan`}
          </Typography>
        </Box>
      </Box>

      <Stack
        spacing={2}
        component="aside"
        id="round-sidebar"
        hidden={!sidebarOpen}
        aria-label="Round and actions"
        sx={{
          display: sidebarOpen ? 'flex' : 'none', minHeight: 0, overflowY: 'auto', overscrollBehavior: 'contain',
          position: { xs: 'absolute', md: 'static' }, right: 0, bottom: 0, zIndex: 1,
          width: { xs: 'min(320px, calc(100% - 68px))', md: 'auto' }, maxHeight: { xs: '42%', md: '100%' },
          bgcolor: 'background.default', p: { xs: 1, md: 1.5 },
          borderLeft: 1, borderTop: { xs: 1, md: 0 }, borderColor: 'divider',
          borderTopLeftRadius: { xs: 2, md: 0 },
        }}>
        <Paper component="section" variant="outlined" aria-labelledby="round-heading" sx={{ p: 2.25 }}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
            <Typography id="round-heading" component="h2" sx={{ fontFamily: 'Georgia, serif', fontSize: '1.55rem' }}>
              Round {round.number}
            </Typography>
            <Chip
              size="small"
              color={phase ? 'primary' : 'success'}
              variant="outlined"
              label={phase ? `Phase ${phase} of 4` : 'Round complete'}
              role="status"
            />
          </Stack>
          <Stack direction="row" spacing={0.75} sx={{ mt: 1.75 }} aria-label="Action phases">
            {phases.map((step) => (
              <Box key={step} aria-current={step === phase ? 'step' : undefined}
                sx={{
                  flex: 1, py: 0.65, textAlign: 'center', border: 1, borderColor: step === phase ? 'primary.main' : 'divider',
                  bgcolor: step === phase ? 'primary.main' : 'transparent',
                  color: step === phase ? 'primary.contrastText' : 'text.secondary',
                  borderRadius: 1, fontWeight: 700, fontSize: '0.875rem',
                }}>
                {step}
              </Box>
            ))}
          </Stack>

          <Divider sx={{ my: 2 }} />
          <Typography component="h3" variant="body2" color="text.secondary" sx={{ fontWeight: 700, mb: 0.75 }}>Initiative order</Typography>
          <Stack component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }} spacing={0.25}>
            {initiativeOrder.map(({ character, initiative }) => {
              const active = selectedId === character.id;
              const status = movements[character.id]?.status;
              return (
                <Box component="li" key={character.id}>
                  <ButtonBase onClick={() => selectCharacter(character.id)} aria-pressed={active}
                    sx={{
                      width: '100%', display: 'flex', justifyContent: 'flex-start', gap: 1.25, px: 1, py: 0.75, borderRadius: 1,
                      border: 1, borderColor: active ? 'primary.main' : 'transparent',
                      bgcolor: active ? '#e9bd7310' : 'transparent',
                      '&:hover, &.Mui-focusVisible': { bgcolor: 'action.hover' },
                    }}>
                    <Avatar src={character.imageUrl} alt="" sx={{ width: 30, height: 30, fontSize: '0.85rem' }}>
                      {character.name[0]}
                    </Avatar>
                    <Box sx={{ flex: 1, textAlign: 'left', minWidth: 0 }}>
                      <Typography variant="body2" sx={{ fontWeight: active ? 750 : 550, overflowWrap: 'anywhere' }}>{character.name}</Typography>
                      {status && <Typography variant="caption" color="text.secondary">{status === 'pending' ? 'Move pending' : 'Move executed'}</Typography>}
                    </Box>
                    <Typography variant="body2" sx={{ fontVariantNumeric: 'tabular-nums', color: active ? 'primary.main' : 'text.secondary' }}>{initiative}</Typography>
                  </ButtonBase>
                </Box>
              );
            })}
          </Stack>
          {phase && (
            <Button fullWidth variant="outlined" disabled={isExecuting} onClick={closePhase} sx={{ mt: 1.75 }}>
              {phase === 4 ? 'Finish round' : 'Close phase'}
            </Button>
          )}
          {phaseMessage && <Alert severity="warning" sx={{ mt: 1.5 }}>{phaseMessage}</Alert>}
        </Paper>

        <Paper component="section" variant="outlined" aria-labelledby="movement-heading" sx={{ p: 2.25 }}>
          <Typography id="movement-heading" component="h2" sx={{ fontWeight: 750, mb: 1 }}>Movement</Typography>
          {!selected ? (
            <Typography variant="body2" color="text.secondary">Select a character to view their paces and actions.</Typography>
          ) : (
            <Stack spacing={1.5}>
              <Typography variant="body2" color="text.secondary">{selected.character.name}</Typography>
              <Stack direction="row" sx={{ gap: 0.65, flexWrap: 'wrap' }}>
                {selected.character.paces.map((pace) => (
                  <Chip key={pace.id} size="small" variant="outlined" label={`${pace.label} · ${pace.metersPerPhase} m/phase`} />
                ))}
              </Stack>

              {phase && draft && (
                <>
                  <TextField select label="Pace" value={draft.paceId} size="small" fullWidth
                    onChange={(event) => {
                      const paceId = event.target.value;
                      setDraft((current) => current && { ...current, paceId });
                    }}>
                    {selected.character.paces.map((pace) => (
                      <MenuItem key={pace.id} value={pace.id}>{pace.label} · {pace.metersPerPhase} m/phase</MenuItem>
                    ))}
                  </TextField>
                  <Typography variant="body2" color="text.secondary" role="status">
                    {draft.destination
                      ? `Destination ${draft.destination.x.toFixed(1)}, ${draft.destination.y.toFixed(1)} m · ${distanceBetween(selected.position, draft.destination).toFixed(1)} m away`
                      : 'Choose a destination on the board.'}
                  </Typography>
                  <Button variant="contained" disabled={!draft.destination || !draft.paceId || isExecuting} onClick={declareMovement}>
                    {pending ? 'Update declaration' : 'Declare move'}
                  </Button>
                  <Button onClick={() => setDraft(null)}>Discard edits</Button>
                </>
              )}

              {phase && pending && !draft && (
                <>
                  <Typography variant="body2" color="text.secondary" role="status">
                    Pending · {selected.character.paces.find(({ id }) => id === movement.declaration.paceId)?.label} · Destination {movement.declaration.destination.x.toFixed(1)}, {movement.declaration.destination.y.toFixed(1)} m
                  </Typography>
                  {movement.error && <Alert severity="error">{movement.error}</Alert>}
                  <Button variant="contained" disabled={isExecuting} onClick={executeMovement}>
                    {executingId === selected.characterId ? 'Executing…' : 'Execute move'}
                  </Button>
                  <Stack direction="row" spacing={1}>
                    <Button disabled={isExecuting} onClick={beginDraft}>Edit move</Button>
                    <Button disabled={isExecuting} onClick={cancelMovement}>Cancel move</Button>
                  </Stack>
                </>
              )}

              {phase && !pending && !draft && selected.character.paces.length > 0 && (
                <>
                  {movement?.status === 'executed' && <Alert severity="success" icon={false}>Move executed.</Alert>}
                  <Button variant="contained" disabled={isExecuting} onClick={beginDraft}>Plan movement</Button>
                </>
              )}
            </Stack>
          )}
        </Paper>
      </Stack>
    </Box>
  );
}
