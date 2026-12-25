/** A key hint in the words of whatever is in use: keys, a gamepad or the touch screen. */
import { fillKeys } from '../../core/bindings';
import { touchWords } from '../../core/touch';
import { settings } from '../settings';
import { touchMode } from './mode';

export const keyWords = (template: string, pad = false): string =>
  (touchMode ? touchWords(template) : fillKeys(template, settings.current.bindings, pad));
