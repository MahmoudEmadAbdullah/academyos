import { Connection, Types } from 'mongoose';

export interface InternalScope {
  platforms: Types.ObjectId[];
  users: Types.ObjectId[];
}

export const EMPTY_INTERNAL_SCOPE: InternalScope = { platforms: [], users: [] };

export async function loadInternalScope(connection: Connection): Promise<InternalScope> {
  const ids = async (collection: string) =>
    (await connection.collection(collection).find({ internal: true }, { projection: { _id: 1 } }).toArray()).map(
      (row) => row._id as Types.ObjectId,
    );
  const [platforms, users] = await Promise.all([ids('platforms'), ids('users')]);
  return { platforms, users };
}

export function notIn(field: string | undefined, ids: Types.ObjectId[]): Record<string, unknown> {
  return field && ids.length ? { [field]: { $nin: ids } } : {};
}
