/** Every item, 15 per map with 3 for each slot. */
import { MAP1 } from './map1';
import { MAP2 } from './map2';
import { MAP3 } from './map3';
import { MAP4 } from './map4';
import { MAP5 } from './map5';
import { MAP6 } from './map6';
import type { ItemDef } from './types';

export * from './types';

export const ITEMS: readonly ItemDef[] = [...MAP1, ...MAP2, ...MAP3, ...MAP4, ...MAP5, ...MAP6];

const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));

export const itemDef = (id: string | undefined): ItemDef | undefined => BY_ID.get(id ?? '');
