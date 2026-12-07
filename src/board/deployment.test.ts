import { describe, expect, it } from 'vitest';
import type { BoardActor, GameSide } from '../api/board.dto';
import { actorColors, deployActors, groupBySide, sideColors } from './deployment';
import { defaultDimensions, isOnBoard } from './geometry';

const actor = (id: string, factionId: string): BoardActor => ({
  id,
  name: id,
  type: 'character',
  faction: { id: factionId, name: factionId },
});
const side = (id: string, ...factionIds: string[]): GameSide => ({ id, name: null, factionIds });

describe('groupBySide', () => {
  it('groups the factions of a side together and keeps the order of the sides', () => {
    const actors = [actor('a', 'f1'), actor('b', 'f2'), actor('c', 'f3'), actor('d', 'f1')];
    const groups = groupBySide(actors, [side('s1', 'f1', 'f3'), side('s2', 'f2')]);
    expect(groups.map((group) => group.map(({ id }) => id))).toEqual([['a', 'c', 'd'], ['b']]);
  });

  it('puts an actor of a faction without side in a group of its faction', () => {
    const groups = groupBySide([actor('a', 'f1'), actor('b', 'f9'), actor('c', 'f9')], [side('s1', 'f1')]);
    expect(groups.map((group) => group.map(({ id }) => id))).toEqual([['a'], ['b', 'c']]);
  });
});

describe('deployActors', () => {
  const sides = [side('s1', 'f1'), side('s2', 'f2')];

  it('places every actor once, inside the board and on its own point', () => {
    const actors = [
      ...Array.from({ length: 7 }, (_, index) => actor(`a${index}`, 'f1')),
      ...Array.from({ length: 12 }, (_, index) => actor(`b${index}`, 'f2')),
    ];
    const positions = deployActors(actors, sides, defaultDimensions);
    expect(positions.map(({ actorId }) => actorId).sort()).toEqual(actors.map(({ id }) => id).sort());
    expect(positions.every(({ position }) => isOnBoard(position, defaultDimensions))).toBe(true);
    expect(new Set(positions.map(({ position }) => `${position.x},${position.y}`)).size).toBe(actors.length);
  });

  it('puts two sides on opposite halves of the board, facing each other', () => {
    const positions = deployActors([actor('a', 'f1'), actor('b', 'f1'), actor('c', 'f2')], sides, defaultDimensions);
    const x = (id: string) => positions.find(({ actorId }) => actorId === id)!.position.x;
    const center = defaultDimensions.width / 2;
    expect(x('a')).toBeLessThan(center);
    expect(x('b')).toBeLessThan(center);
    expect(x('c')).toBeGreaterThan(center);
  });

  it('keeps the actors apart on a board smaller than the formation', () => {
    const actors = Array.from({ length: 12 }, (_, index) => actor(`a${index}`, index % 2 ? 'f1' : 'f2'));
    const board = { width: 10, height: 10, grid: 1 };
    const positions = deployActors(actors, sides, board);
    expect(positions.every(({ position }) => isOnBoard(position, board))).toBe(true);
    expect(new Set(positions.map(({ position }) => `${position.x},${position.y}`)).size).toBe(actors.length);
  });

  it('returns nothing for a game without actors', () => {
    expect(deployActors([], sides, defaultDimensions)).toEqual([]);
  });
});

describe('actorColors', () => {
  it('gives every actor the color of its side', () => {
    const colors = actorColors([actor('a', 'f1'), actor('b', 'f2')], [side('s1', 'f1'), side('s2', 'f2')]);
    expect(colors.get('a')).toBe(sideColors[0]);
    expect(colors.get('b')).toBe(sideColors[1]);
  });
});
