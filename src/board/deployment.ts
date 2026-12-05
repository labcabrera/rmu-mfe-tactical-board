import type { ActorPosition, BoardActor, GameSide } from '../api/board.dto';
import type { BoardDimensions, Point } from './geometry';
import { clampToBoard } from './geometry';

/** Colors of the sides, in the order the game lists them. */
export const sideColors = ['#3d6fa8', '#a8483d', '#4f8a4a', '#8a5aa8', '#a8843d', '#3d8f96'];

const neutralColor = '#5d5a4c';
/** Meters from the center of the board to the front line of a side. */
const frontDistance = 12;
const lineSize = 5;

/**
 * The actors of the game grouped by side, in the order of `sides`. An actor whose faction is in no side goes to a
 * group of its own faction, after the sides.
 */
export function groupBySide(actors: BoardActor[], sides: GameSide[]): BoardActor[][] {
  const sideByFaction = new Map<string, string>();
  for (const side of sides) for (const factionId of side.factionIds) sideByFaction.set(factionId, side.id);

  const groups = new Map<string, BoardActor[]>(sides.map((side) => [side.id, []]));
  for (const actor of actors) {
    const key = sideByFaction.get(actor.faction.id) ?? `faction:${actor.faction.id}`;
    const group = groups.get(key) ?? [];
    group.push(actor);
    groups.set(key, group);
  }
  return [...groups.values()].filter((group) => group.length > 0);
}

/** Color of every actor: the one of its side. */
export function actorColors(actors: BoardActor[], sides: GameSide[]): Map<string, string> {
  const colors = new Map<string, string>();
  groupBySide(actors, sides).forEach((group, index) => {
    for (const actor of group) colors.set(actor.id, sideColors[index] ?? neutralColor);
  });
  return colors;
}

const round = (value: number) => Math.round(value * 10) / 10;

function firstFreeCell(taken: ReadonlySet<string>, board: BoardDimensions): Point | undefined {
  for (let y = 0; y <= board.height; y = round(y + board.grid)) {
    for (let x = 0; x <= board.width; x = round(x + board.grid)) {
      if (!taken.has(`${x},${y}`)) return { x, y };
    }
  }
  return undefined;
}

/**
 * First layout of a game without a board (workspace spec 105): every side forms up around the center of the board,
 * facing it, in lines of five. Two sides face each other on the horizontal axis.
 */
export function deployActors(actors: BoardActor[], sides: GameSide[], board: BoardDimensions): ActorPosition[] {
  const groups = groupBySide(actors, sides);
  const center: Point = { x: board.width / 2, y: board.height / 2 };
  const spacing = Math.max(board.grid, 3);
  const positions: ActorPosition[] = [];
  const taken = new Set<string>();

  groups.forEach((group, groupIndex) => {
    const angle = groups.length === 1 ? Math.PI / 2 : Math.PI + (groupIndex * 2 * Math.PI) / groups.length;
    // Away from the center, and along the line the side forms.
    const out = groups.length === 1 ? { x: 0, y: 0 } : { x: Math.cos(angle), y: Math.sin(angle) };
    const along = groups.length === 1 ? { x: 1, y: 0 } : { x: -out.y, y: out.x };
    const back = groups.length === 1 ? { x: 0, y: 1 } : out;

    group.forEach((actor, index) => {
      const line = Math.floor(index / lineSize);
      const inLine = Math.min(lineSize, group.length - line * lineSize);
      const offset = ((index % lineSize) - (inLine - 1) / 2) * spacing;
      let position = clampToBoard(
        {
          x: round(center.x + out.x * frontDistance + back.x * line * spacing + along.x * offset),
          y: round(center.y + out.y * frontDistance + back.y * line * spacing + along.y * offset),
        },
        board
      );
      // A small board can push two actors to the same clamped point: take the first free cell of the grid instead.
      if (taken.has(`${position.x},${position.y}`)) position = firstFreeCell(taken, board) ?? position;
      taken.add(`${position.x},${position.y}`);
      positions.push({ actorId: actor.id, position });
    });
  });
  return positions;
}
