import { Connection, Types } from 'mongoose';
import { CenterFeature } from '@academyos/enums';

export const centerFeatureOn = (platform: { disabledFeatures?: readonly string[] | null } | null | undefined, feature: CenterFeature): boolean =>
  !(platform?.disabledFeatures ?? []).includes(feature);

export async function isCenterFeatureOn(connection: Connection, platformId: string | Types.ObjectId, feature: CenterFeature): Promise<boolean> {
  const row = await connection
    .model<{ disabledFeatures?: string[] }>('Platform')
    .findById(new Types.ObjectId(String(platformId)))
    .select('disabledFeatures')
    .lean();
  return centerFeatureOn(row, feature);
}

export async function platformsWithout(connection: Connection, feature: CenterFeature): Promise<Set<string>> {
  const rows = await connection.model('Platform').find({ disabledFeatures: feature }).select('_id').lean();
  return new Set(rows.map((row) => String(row._id)));
}
