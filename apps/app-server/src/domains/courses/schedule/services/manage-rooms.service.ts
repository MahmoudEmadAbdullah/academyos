import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { Room, RoomDocument } from '../schemas/room.schema';
import { ROOM_LIMITS } from '@academyos/constants';

export interface SaveRoomInput {
  id?: string | null;
  name: string;
  capacity?: number | null;
}

@Injectable()
export class ManageRoomsService implements OnModuleInit {
  private readonly logger = new Logger(ManageRoomsService.name);

  constructor(
    @InjectModel(Room.name) private readonly model: Model<RoomDocument>,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  async onModuleInit(): Promise<void> {
    try {
      const branches = await this.connection
        .collection('branches')
        .find({ deleted: { $ne: true } })
        .project<{
          _id: Types.ObjectId;
          platform: Types.ObjectId;
          name: string;
          rooms?: {
            _id: Types.ObjectId;
            name: string;
            capacity?: number | null;
          }[];
        }>({
          platform: 1,
          name: 1,
          rooms: 1,
        })
        .sort({ createdAt: 1 })
        .toArray();
      if (!branches.length) return;
      const perPlatform = new Map<string, number>();
      for (const branch of branches)
        perPlatform.set(
          String(branch.platform),
          (perPlatform.get(String(branch.platform)) ?? 0) + 1,
        );
      const order = new Map<string, number>();
      const ops = branches.flatMap((branch) =>
        (branch.rooms ?? []).map((room) => {
          const key = String(branch.platform);
          const next = order.get(key) ?? 0;
          order.set(key, next + 1);
          const name =
            (perPlatform.get(key) ?? 0) > 1
              ? `${room.name} — ${branch.name}`
              : room.name;
          return {
            updateOne: {
              filter: { _id: room._id },
              update: {
                $setOnInsert: {
                  platform: branch.platform,
                  name: name.slice(0, ROOM_LIMITS.name),
                  capacity: room.capacity ?? null,
                  order: next,
                  deleted: false,
                },
              },
              upsert: true,
            },
          };
        }),
      );
      if (!ops.length) return;
      const result = await this.model.bulkWrite(ops, { ordered: false });
      if (result.upsertedCount)
        this.logger.log(
          `نقلنا ${result.upsertedCount} قاعة من الفروع القديمة للمنصّات`,
        );
    } catch (error) {
      this.logger.warn(`نقل قاعات الفروع وقع: ${(error as Error).message}`);
    }
  }

  list(platformId: string): Promise<RoomDocument[]> {
    return this.model
      .find({ platform: new Types.ObjectId(platformId), deleted: false })
      .sort({ order: 1, createdAt: 1 })
      .exec();
  }

  async resolve(
    platformId: string,
    roomId: string | null | undefined,
  ): Promise<{ room: Types.ObjectId | null; place: string | null }> {
    if (!roomId) return { room: null, place: null };
    const room = Types.ObjectId.isValid(roomId)
      ? await this.model
          .findOne({
            _id: new Types.ObjectId(roomId),
            platform: new Types.ObjectId(platformId),
            deleted: false,
          })
          .lean()
      : null;
    if (!room) throw new NotFoundException('القاعة غير موجودة');
    return { room: room._id as Types.ObjectId, place: room.name };
  }

  async byId(
    platformId: string,
    ids?: (Types.ObjectId | string | null | undefined)[],
  ): Promise<Map<string, { name: string; capacity: number | null }>> {
    const filter: Record<string, unknown> = {
      platform: new Types.ObjectId(platformId),
    };
    if (ids) {
      const valid = [...new Set(ids.filter(Boolean).map(String))].filter((id) =>
        Types.ObjectId.isValid(id),
      );
      if (!valid.length) return new Map();
      filter._id = { $in: valid.map((id) => new Types.ObjectId(id)) };
    } else {
      filter.deleted = false;
    }
    const rows = await this.model.find(filter).select('name capacity').lean();
    return new Map(
      rows.map((row) => [
        String(row._id),
        { name: row.name, capacity: row.capacity ?? null },
      ]),
    );
  }

  async save(
    platformId: string,
    input: SaveRoomInput[],
  ): Promise<RoomDocument[]> {
    const platform = new Types.ObjectId(platformId);
    if (input.length > ROOM_LIMITS.perPlatform)
      throw new BadRequestException(
        `${ROOM_LIMITS.perPlatform} قاعة بحدّ أقصى للمنصّة`,
      );
    const rows = input
      .map((room) => ({
        id: room.id && Types.ObjectId.isValid(room.id) ? room.id : null,
        name: room.name.trim().slice(0, ROOM_LIMITS.name),
        capacity:
          room.capacity && room.capacity > 0 ? Math.floor(room.capacity) : null,
      }))
      .filter((room) => room.name);
    const names = new Set<string>();
    for (const row of rows) {
      const key = row.name.toLowerCase();
      if (names.has(key)) throw new BadRequestException('يوجد اسم قاعة مكرّر');
      names.add(key);
    }

    const current = await this.model
      .find({ platform, deleted: false })
      .select('_id')
      .lean();
    const known = new Set(current.map((row) => String(row._id)));
    const kept = new Set(
      rows
        .filter((row) => row.id && known.has(row.id))
        .map((row) => row.id as string),
    );
    const ops = [
      ...rows.map((row, order) =>
        row.id && known.has(row.id)
          ? {
              updateOne: {
                filter: { _id: new Types.ObjectId(row.id), platform },
                update: {
                  $set: { name: row.name, capacity: row.capacity, order },
                },
              },
            }
          : {
              insertOne: {
                document: {
                  platform,
                  name: row.name,
                  capacity: row.capacity,
                  order,
                  deleted: false,
                },
              },
            },
      ),
      ...[...known]
        .filter((id) => !kept.has(id))
        .map((id) => ({
          updateOne: {
            filter: { _id: new Types.ObjectId(id), platform },
            update: { $set: { deleted: true } },
          },
        })),
    ];
    if (ops.length) await this.model.bulkWrite(ops, { ordered: true });
    return this.list(platformId);
  }
}
