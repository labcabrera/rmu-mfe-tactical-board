import { normalizeEffectStatus, type ActorEffect } from '@labcabrera-rmu/rmu-react-shared-lib';
import { tokenRadius } from './tokenMarks';

const drop = 'M0-4.6C2-1.8 3.4-.2 3.4 1.5A3.4 3.4 0 0 1-3.4 1.5C-3.4-.2-2-1.8 0-4.6Z';
const star = 'M0-5 1.4-1.6 5-1.5 2.2.8 3.1 4.3 0 2.3-3.1 4.3-2.2.8-5-1.5-1.4-1.6Z';
const bolt = 'M1.2-5-3.4.8H-.4L-1.2 5 3.4-.9H.4Z';
const arrowDown = 'M-1.3-4.6H1.3V0H4L0 4.8-4 0H-1.3Z';
const arrowsAside = 'M-5 0-1.8-3.2V-1.1H1.8V-3.2L5 0 1.8 3.2V1.1H-1.8V3.2Z';
const links =
  'M-4.4-1.6A2.9 2.9 0 0 1 1-2.6L-.6-1.4A1.2 1.2 0 1 0-.6.9L.8 2A2.9 2.9 0 0 1-4.4 1.6ZM4.4 1.6A2.9 2.9 0 0 1-1 2.6L.6 1.4A1.2 1.2 0 1 0 .6-.9L-.8-2A2.9 2.9 0 0 1 4.4-1.6Z';
const exclamation = 'M-1.2-4.8H1.2L.8 1.4H-.8ZM-1.2 2.4H1.2V4.7H-1.2Z';
const moon = 'M1.6-4.6A4.7 4.7 0 1 0 4.6 1.8 3.9 3.9 0 0 1 1.6-4.6Z';
const battery = 'M-1.2-5H1.2V-4H2.8V4.8H-2.8V-4H-1.2ZM-1.6-2.8V1.4H1.6V-2.8Z';
const diamond = 'M0-4.8 4.2 0 0 4.8-4.2 0Z';

/**
 * The effects a token is marked with, the gravest first: the ones that keep its actor from fighting as usual, then the
 * ones that go on taking from it. Penalties and minor effects have no mark, or nearly every token would carry one. Each
 * has its shape (centred on the origin, 10 wide) and its color, which are not the ones of the action discs.
 */
const effectMarks: readonly { status: string; shape: string; color: string }[] = [
  { status: 'permanent-unconscious', shape: moon, color: '#c58bff' },
  { status: 'stunned', shape: star, color: '#c58bff' },
  { status: 'spasm', shape: bolt, color: '#c58bff' },
  { status: 'prone', shape: arrowDown, color: '#ffb02e' },
  { status: 'grappled', shape: links, color: '#5cc8ff' },
  { status: 'staggered', shape: arrowsAside, color: '#ffb02e' },
  { status: 'flatfooted', shape: exclamation, color: '#ffe14d' },
  { status: 'surprised', shape: exclamation, color: '#ffe14d' },
  { status: 'bleeding', shape: drop, color: '#ff5a5f' },
  { status: 'fatigue', shape: battery, color: '#c9cfd6' },
  { status: 'concentrating', shape: diamond, color: '#5fe0c8' },
];

export type TokenEffect = {
  shape: string;
  color: string;
  /** The actor has other effects that deserve a mark. */
  more: boolean;
};

/** The one mark of the effects of an actor: its gravest one. Undefined when none deserves it. */
export function tokenEffect(effects: ActorEffect[]): TokenEffect | undefined {
  const statuses = new Set(effects.map((effect) => normalizeEffectStatus(effect.status)));
  const marks = effectMarks.filter(({ status }) => statuses.has(status));
  if (marks.length === 0) return undefined;
  const [{ shape, color }] = marks;
  return { shape, color, more: marks.length > 1 };
}

export const effectDiscRadius = 8;

/**
 * Where the mark goes, from the center of the token: on its upper left edge, or on the lower left one when the
 * arrowhead of its facing (in degrees, clockwise from the right) is up there.
 */
export function effectPosition(facing: number | undefined): { x: number; y: number } {
  const offset = (tokenRadius + 1.5) * Math.SQRT1_2;
  const turned = facing === undefined ? 180 : Math.abs(((((facing - 225) % 360) + 540) % 360) - 180);
  return { x: -offset, y: turned < 42 ? offset : -offset };
}
