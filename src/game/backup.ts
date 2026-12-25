/** The save as text, offered after a boss win: browsers can delete saved data. */
import type * as Phaser from 'phaser';
import { openSaveDialog } from '../ui/save-dialog';
import { session } from './session';

export const BACKUP_LABEL = 'BACK UP SAVE';
export const BACKUP_REMINDER = 'BROWSERS CAN DELETE SAVES. KEEP A COPY.';

export const backupSave = (scene: Phaser.Scene, onClose: () => void): (() => void) => openSaveDialog(scene, {
  title: 'Browsers can delete saved data. Copy this text and keep it somewhere safe.',
  text: session.export(),
  onClose,
});
