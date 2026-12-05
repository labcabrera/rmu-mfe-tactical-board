import bren from '../assets/bren.webp';
import kael from '../assets/kael.webp';
import mira from '../assets/mira.webp';
import rowan from '../assets/rowan.webp';
import vesh from '../assets/vesh.webp';
import {
  distanceBetween,
  gatehouseOrigin,
  isOnBoard,
  type Character,
  type GameClient,
  type Pace,
  type Point,
  type Round,
} from '../features/tactical/game';

export const demoGameId = 'gatehouse';

function paces(walk: number, jog: number, run: number): Pace[] {
  return [
    { id: 'walk', label: 'Walk', metersPerPhase: walk },
    { id: 'jog', label: 'Jog', metersPerPhase: jog },
    { id: 'run', label: 'Run', metersPerPhase: run },
  ];
}

const characters: Character[] = [
  { id: 'mira', name: 'Mira Ashford', imageUrl: mira, paces: paces(4, 8, 12) },
  { id: 'rowan', name: 'Rowan Vale', imageUrl: rowan, paces: paces(5, 10, 15) },
  { id: 'bren', name: 'Bren Stonehand', imageUrl: bren, paces: paces(3, 6, 9) },
  { id: 'kael', name: 'Kael Flint', imageUrl: kael, paces: paces(4, 7, 11) },
  { id: 'vesh', name: 'Vesh Blackthorn', imageUrl: vesh, paces: paces(4, 8, 13) },
];

function gatehousePosition(x: number, y: number): Point {
  return { x: gatehouseOrigin.x + x, y: gatehouseOrigin.y + y };
}

const round: Round = {
  number: 1,
  phase: 1,
  participants: [
    { characterId: 'mira', initiative: 18, position: gatehousePosition(14, 17) },
    { characterId: 'rowan', initiative: 15, position: gatehousePosition(10, 12) },
    { characterId: 'bren', initiative: 12, position: gatehousePosition(9, 21) },
    { characterId: 'kael', initiative: 12, position: gatehousePosition(19, 20) },
    { characterId: 'vesh', initiative: 9, position: gatehousePosition(31, 10) },
  ],
};

async function loadDemo(gameId: string) {
  await new Promise<void>((resolve) => setTimeout(resolve, 180));
  if (gameId !== demoGameId) throw new Error('The game could not be found.');
}

export const mockGameClient: GameClient = {
  async listCharacters(gameId) {
    await loadDemo(gameId);
    return structuredClone(characters);
  },
  async getInitialRound(gameId) {
    await loadDemo(gameId);
    return structuredClone(round);
  },
  async resolveMovement(gameId, move, origin) {
    await loadDemo(gameId);
    const character = characters.find(({ id }) => id === move.characterId);
    const pace = character?.paces.find(({ id }) => id === move.paceId);
    if (!pace) return { ok: false, reason: 'That pace is unavailable for this character.' };
    if (!isOnBoard(move.destination)) return { ok: false, reason: 'Choose a destination on the board.' };

    const distance = distanceBetween(origin, move.destination);
    if (distance > pace.metersPerPhase) {
      return {
        ok: false,
        reason: `${pace.label} allows ${pace.metersPerPhase} m per phase. This destination is ${distance.toFixed(1)} m away.`,
      };
    }

    return { ok: true, position: move.destination };
  },
};
