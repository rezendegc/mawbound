/** The tavern: helpers, sites and traits. See docs/design/town.md. */
import type { Slot } from './equipment';
import type { DistrictId } from './town';

export const RESOURCES = ['wood', 'ore', 'herbs', 'essence'] as const;
export type Resource = (typeof RESOURCES)[number];
export type Resources = Record<Resource, number>;

export type SiteId = 'woods' | 'quarry' | 'garden' | 'ruins';
export type StaffId = 'forge' | 'alchemist' | 'merchant' | 'gate';
export type PlaceId = SiteId | StaffId;
export type JobId = 'woodcutter' | 'miner' | 'herbalist' | 'scholar';

export interface SiteDef {
  id: SiteId;
  name: string;
  resource: Resource;
  /** The job that works here with its full skill. */
  job: JobId;
  /** Frays when this district does. */
  district?: DistrictId;
  /** Bosses to beat before it can be worked. */
  after: number;
}

export const SITES: readonly SiteDef[] = [
  { id: 'woods', name: 'OLD WOODS', resource: 'wood', job: 'woodcutter', district: 'woods', after: 1 },
  { id: 'quarry', name: 'QUARRY', resource: 'ore', job: 'miner', district: 'quarry', after: 1 },
  { id: 'garden', name: 'GARDEN', resource: 'herbs', job: 'herbalist', district: 'garden', after: 1 },
  { id: 'ruins', name: 'RUINS', resource: 'essence', job: 'scholar', after: 3 },
];

export const STAFF: readonly { id: StaffId; name: string; bonus: string; after: number }[] = [
  { id: 'forge', name: 'FORGE', bonus: 'FORGING COSTS 10% LESS', after: 1 },
  { id: 'alchemist', name: 'ALCHEMIST', bonus: 'ONE MORE FLASK USE', after: 2 },
  { id: 'merchant', name: 'MERCHANT', bonus: 'ONE MORE BOX IN STOCK', after: 1 },
  { id: 'gate', name: 'STAND WITH YOU', bonus: 'WAITS AT THE LAST GATE', after: 6 },
];

/** What each job does once in the last fight. Only one of each can come along. Times in seconds, distances in px. */
export const ASSISTS: Readonly<Record<JobId, { text: string; cry: string }>> = {
  woodcutter: { text: 'BLOCKS A VOLLEY FOR YOU, ONCE', cry: 'BLOCKS IT' },
  miner: { text: 'BREAKS THE WALLS THAT CLOSE IN, ONCE', cry: 'BREAKS THE WALL' },
  herbalist: { text: 'DROPS A HEART WHEN YOU ARE HURT, ONCE', cry: 'DROPS A HEART' },
  scholar: { text: 'SLOWS ALL BULLETS FOR 3 SECONDS, ONCE', cry: 'SLOWS THEM' },
};

export const ASSIST = {
  /** Before the first one, and between two. */
  gap: 5,
  /** This many bullets this close call for the woodcutter, who wipes a circle around the player. */
  block: { count: 5, near: 45, radius: 90 },
  /** This many bullets in the room call for the scholar. */
  slow: { count: 60, time: 3, part: 0.5 },
};

/** What forging and crafting each slot takes. */
export const SLOT_RESOURCE: Readonly<Record<Slot, Resource>> = {
  weapon: 'wood', armor: 'ore', boots: 'wood', charm: 'herbs', relic: 'essence',
};

export const JOBS: readonly JobId[] = SITES.map((s) => s.job);

export const HELPERS = {
  max: 8,
  /** Gold for the first, and the growth for each after it. */
  price: 100,
  priceGrowth: 1.35,
  /** Helpers at one site, and at one building. */
  siteSize: 4,
  staffSize: 1,
  /** At the last gate: one of each job. */
  gateSize: 4,
  /** Yield per shift is this plus the skill level. Away from their own job, the level counts as 1. */
  baseYield: 2,
  maxSkill: 5,
  shiftsPerLevel: 10,
  /** Frayed sites: yield factor, and the chance per shift that one helper there is pulled in. */
  frayedYield: 1.5,
  frayedRisk: 0.15,
  forgeDiscount: 0.1,
  /** One shift per this long away, and the most that are kept. */
  awayMinutes: 10,
  awayCap: 12,
};

export const HELPER_NAMES: readonly string[] = [
  'ADA', 'BRAM', 'CORA', 'DUNN', 'ELSA', 'FENN', 'GILA', 'HOB', 'IVY', 'JOSS', 'KIT', 'LUTZ', 'MAB', 'NED', 'ODA', 'PIP',
];

export type TraitId =
  | 'lumberjack' | 'prospector' | 'gardener' | 'antiquarian' | 'careful' | 'quick' | 'lucky' | 'cheerful'
  | 'fearless' | 'tireless' | 'mentor' | 'mawsight';

export interface TraitDef {
  name: string;
  text: string;
  /** Only learned by coming back from the Maw. */
  rescued?: boolean;
  /** Extra yield at this site, or everywhere. */
  site?: SiteId;
  yield?: number;
  /** Extra yield at a frayed site. */
  frayed?: number;
  /** Extra yield for the others at the same site. */
  others?: number;
  /** Chance to not be pulled in. */
  resist?: number;
  /** Chance of double yield. */
  double?: number;
  /** Extra skill practice per shift, for oneself or for the others at the same place. */
  practice?: number;
  teaches?: number;
}

export const TRAITS: Readonly<Record<TraitId, TraitDef>> = {
  lumberjack: { name: 'LUMBERJACK', text: '+2 IN THE OLD WOODS', site: 'woods', yield: 2 },
  prospector: { name: 'PROSPECTOR', text: '+2 IN THE QUARRY', site: 'quarry', yield: 2 },
  gardener: { name: 'GREEN THUMB', text: '+2 IN THE GARDEN', site: 'garden', yield: 2 },
  antiquarian: { name: 'ANTIQUARIAN', text: '+2 IN THE RUINS', site: 'ruins', yield: 2 },
  careful: { name: 'CAREFUL', text: 'PULLED IN HALF AS OFTEN', resist: 0.5 },
  quick: { name: 'QUICK STUDY', text: 'SKILL GROWS TWICE AS FAST', practice: 1 },
  lucky: { name: 'LUCKY', text: '1 SHIFT IN 10 YIELDS DOUBLE', double: 0.1 },
  cheerful: { name: 'CHEERFUL', text: '+1 FOR EVERYONE ELSE AT THE SITE', others: 1 },
  fearless: { name: 'FEARLESS', text: 'HAS SEEN IT. NEVER PULLED IN AGAIN', rescued: true, resist: 1 },
  tireless: { name: 'TIRELESS', text: '+3 EVERYWHERE', rescued: true, yield: 3 },
  mentor: { name: 'MENTOR', text: 'OTHERS AT THE SITE LEARN TWICE AS FAST', rescued: true, teaches: 1 },
  mawsight: { name: 'MAW SIGHT', text: '+5 AT FRAYED SITES', rescued: true, frayed: 5 },
};
