import { Schema } from 'mongoose';
import { ScidType } from 'src/shared/constants/scid-constants';
import { createScid } from 'src/shared/utils/scid.util';

export function scidPlugin(schema: Schema, options: { type: ScidType }): void {
  schema.add({
    scid: { type: String, default: () => createScid(options.type), immutable: true },
  });
  schema.index({ scid: 1 }, { unique: true });
}
