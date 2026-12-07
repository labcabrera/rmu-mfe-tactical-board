import type { GameNotice } from '@labcabrera-rmu/rmu-react-shared-lib';
import { describe, expect, it } from 'vitest';
import { reloadFor } from './live-updates';

const notice = (kind: string): GameNotice => ({
  event: `${kind}.updated`,
  gameId: 'g',
  at: '2026-12-06T10:00:00.000Z',
  by: null,
  client: null,
  entity: { kind, id: 'x' },
  summary: {},
});

describe('reloadFor', () => {
  it('reads again only what the notices touch', () => {
    expect(reloadFor([notice('board')])).toEqual({ board: true, round: false, game: false });
    expect(reloadFor([notice('action'), notice('actor-round')])).toEqual({ board: false, round: true, game: false });
    expect(reloadFor([notice('game'), notice('board')])).toEqual({ board: true, round: false, game: true });
    expect(reloadFor([])).toEqual({ board: false, round: false, game: false });
  });
});
