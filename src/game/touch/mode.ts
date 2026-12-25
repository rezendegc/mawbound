/** Whether this is a phone or tablet. Decided here, once, for the whole game. */
import { isTouchDevice } from '../../core/touch';

export const touchMode = typeof window !== 'undefined' && !!window.matchMedia
  && isTouchDevice({ coarsePointer: window.matchMedia('(pointer: coarse)').matches });
