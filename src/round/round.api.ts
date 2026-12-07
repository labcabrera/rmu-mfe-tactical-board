import type { AuthContextProps } from 'react-oidc-context';
import type { ActorEffect } from '@labcabrera-rmu/rmu-react-shared-lib';
import {
  callApi,
  fetchAllPages,
  fetchCharacters,
  fetchNpcs,
  type Character,
  type Npc,
} from '@labcabrera-rmu/rmu-react-shared-lib';
import type { BoardActor } from '../api/board.dto';
import {
  engagementRange,
  weaponRanges,
  type ActorProfile,
  type RoundAction,
  type RoundActor,
  type RoundAttack,
} from './round';

const apiTacticalUrl = process.env.RMU_API_TACTICAL_URI;

/** Skills whose specialization is a spell list. */
const spellListSkills = [
  'base-spell-list',
  'open-spell-list',
  'closed-spell-list',
  'arcane-spell-list',
  'restricted-spell-list',
];

type ActorRoundDto = {
  actorId: string;
  npcId?: string;
  imageUrl?: string;
  initiative?: { roll?: number; total?: number };
  effects?: ActorEffect[];
  /** Hit points lost each round through its injuries: the total of the API, or the injuries to add up. */
  bleeding?: number;
  injuries?: { status?: string; bleeding?: number }[];
  penalty?: { modifiers?: { source: string; value: number }[] };
  apCapacity?: number[];
  hp?: { current: number; max: number };
  apLedger?: { phase: number; ap: number; kind?: string }[];
  movement?: { bmr?: number };
  attacks?: RoundAttack[];
};

/**
 * The effects of an actor round as the combat dashboard lists them: the stored ones and, while it is not dead, its
 * bleeding, which comes from the injuries and is not stored as an effect.
 */
export function roundEffects(actorRound: Pick<ActorRoundDto, 'effects' | 'bleeding' | 'injuries'>): ActorEffect[] {
  const effects = actorRound.effects ?? [];
  if (effects.some((effect) => effect.status === 'dead')) return effects;
  const bleeding =
    typeof actorRound.bleeding === 'number'
      ? actorRound.bleeding
      : (actorRound.injuries ?? [])
          .filter((injury) => injury.status !== 'healed')
          .reduce((sum, injury) => sum + Math.max(0, injury.bleeding ?? 0), 0);
  return bleeding > 0 ? [...effects, { status: 'bleeding', value: bleeding }] : effects;
}

/** Every action of a round of the game: the board reads the phases they take and, of the movements, their result. */
export async function fetchRoundActions(gameId: string, round: number, auth: AuthContextProps): Promise<RoundAction[]> {
  const url = `${apiTacticalUrl}/actions?q=gameId==${encodeURIComponent(gameId)};round==${round}&size=1000`;
  const page = (await callApi(auth, url)) as { content?: RoundAction[] };
  return page.content ?? [];
}

/** Deletes an action of the round in Tactical, which checks who may and whether it still can be deleted. */
export async function deleteRoundAction(actionId: string, auth: AuthContextProps): Promise<void> {
  await callApi(auth, `${apiTacticalUrl}/actions/${encodeURIComponent(actionId)}`, { method: 'DELETE' });
}

/** What the board reads of every actor in the round: initiative, what keeps it from acting and its movement rate. */
export async function fetchRoundActors(gameId: string, round: number, auth: AuthContextProps): Promise<RoundActor[]> {
  const url = `${apiTacticalUrl}/actor-rounds?q=gameId==${encodeURIComponent(gameId)};round==${round}&page=0&size=100`;
  const page = (await callApi(auth, url)) as { content?: ActorRoundDto[] };
  return (page.content ?? []).map((actorRound) => ({
    actorId: actorRound.actorId,
    npcId: actorRound.npcId,
    imageUrl: actorRound.imageUrl,
    // Without a roll the total is only the base: the actor has not declared its initiative.
    initiative: actorRound.initiative?.roll ? (actorRound.initiative.total ?? null) : null,
    effects: roundEffects(actorRound),
    penalties: actorRound.penalty?.modifiers ?? [],
    apCapacity: actorRound.apCapacity,
    hp: actorRound.hp,
    apLedger: actorRound.apLedger,
    bmr: actorRound.movement?.bmr,
    engagementRange: engagementRange(actorRound.attacks ?? []),
    weaponRanges: weaponRanges(actorRound.attacks ?? []),
    melee: (actorRound.attacks ?? []).some((attack) => attack.type === 'melee'),
    ranged: (actorRound.attacks ?? []).some((attack) => attack.type === 'ranged'),
  }));
}

/**
 * Level, profession and race of the characters, and category and level of the NPCs. Whoever cannot read a sheet gets
 * no profile for it: the list falls back to the faction.
 */
export async function fetchActorProfiles(
  actors: BoardActor[],
  roundActors: RoundActor[],
  auth: AuthContextProps
): Promise<Map<string, ActorProfile>> {
  const characterIds = actors.filter((actor) => actor.type !== 'npc').map((actor) => actor.id);
  const npcIdByActor = new Map(roundActors.flatMap(({ actorId, npcId }) => (npcId ? [[actorId, npcId] as const] : [])));
  const npcIds = [...new Set(npcIdByActor.values())];
  const [characters, npcs] = await Promise.all([
    characterIds.length === 0
      ? Promise.resolve<Character[]>([])
      : fetchAllPages(
          (rsql, page, size) => fetchCharacters(rsql, page, size, auth),
          `id=in=(${characterIds.join(',')})`
        ).catch(() => [] as Character[]),
    npcIds.length === 0
      ? Promise.resolve<Npc[]>([])
      : fetchAllPages((rsql, page, size) => fetchNpcs(rsql, page, size, auth), `id=in=(${npcIds.join(',')})`).catch(
          () => [] as Npc[]
        ),
  ]);
  const profiles = new Map<string, ActorProfile>();
  for (const character of characters) {
    profiles.set(character.id, {
      kind: 'character',
      level: character.experience.level,
      professionId: character.info.professionId,
      race: character.info.race?.name ?? null,
      // As the combat dashboard tells a caster: power points or a spell list.
      caster:
        !!character.power ||
        character.skills.some((skill) => spellListSkills.includes(skill.skillId) && !!skill.specialization),
    });
  }
  const npcById = new Map(npcs.map((npc) => [npc.id, npc]));
  for (const [actorId, npcId] of npcIdByActor) {
    const npc = npcById.get(npcId);
    if (npc) profiles.set(actorId, { kind: 'npc', level: npc.level, category: npc.category });
  }
  return profiles;
}
