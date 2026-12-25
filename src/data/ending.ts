/** The credits: one page after another while the Maw closes and the town comes back. */
import type { DistrictId, PlaceId } from './town';

export const ENDING = {
  /** Seconds per page. */
  page: 3.6,
  /** Seconds before a press counts, so one press does not skip two pages. */
  arm: 0.3,
};

export interface CreditsPage {
  title: string;
  lines: readonly string[];
  /** What the Maw gives back as this page opens. */
  returns?: readonly (DistrictId | PlaceId)[];
}

/** In turn, the last thing swallowed comes back first. `YOU` is filled in from the save. */
export const CREDITS: readonly CreditsPage[] = [
  { title: 'MAWBOUND', lines: ['THE MAW IS GIVING IT ALL BACK'] },
  { title: 'OLD THRESHER', lines: ['BACK IN THE FIELDS', 'THE CROWS HAVE COMPLAINED'], returns: ['woods'] },
  { title: 'LANTERNMAW', lines: ['BACK DOWN THE MINE', 'STILL SINGS'], returns: ['quarry'] },
  { title: 'THE TWIN GARDENERS', lines: ['BOTH OF THEM', 'NOT SPEAKING, OVER A ROSE'], returns: ['garden'] },
  { title: 'YOUR SHADOW', lines: ['FOLLOWS YOU AROUND', 'AT A POLITE DISTANCE'], returns: ['yard'] },
  { title: 'THE TAVERN', lines: ['EVERYONE WHO CARRIED SOMETHING', 'AND THE ALCHEMIST, WHO CARRIED A TAB'], returns: ['tavern', 'alchemist'] },
  { title: 'THE METRONOME', lines: ['MENDS CLOCKS NOW', 'NEVER LATE'], returns: ['houses'] },
  { title: 'THE BELLOWS', lines: ['HIRED BY THE SMITH', 'WARM, BUT NO CONVERSATION'], returns: ['forge'] },
  { title: 'THE MERCHANT', lines: ['OUT OF THE TENT', 'PRICES UNCHANGED'], returns: ['market', 'merchant'] },
  { title: 'KING ALDREN', lines: ['WRITING LETTERS', 'EVERY ONE OF THEM BEGINS WITH SORRY'], returns: ['fountain'] },
  { title: 'VAEL', lines: ['HOLLOW TO THE END'] },
  { title: 'YOU', lines: [] },
  { title: 'THANK YOU FOR PLAYING', lines: ['MADE WITH PHASER'] },
];
