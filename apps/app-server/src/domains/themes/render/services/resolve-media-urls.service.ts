import { Injectable } from '@nestjs/common';
import { FindMediaByIdsService } from 'src/domains/media/media/services';

const MEDIA_PREFIX = 'media://';

@Injectable()
export class ResolveMediaUrlsService {
  constructor(private readonly findMediaByIdsService: FindMediaByIdsService) {}

  async execute<T>(value: T): Promise<T> {
    const refs = new Set<string>();
    this.collect(value, refs);
    if (!refs.size) return value;

    const media = await this.findMediaByIdsService.execute([...refs]);
    const urls = new Map(media.map((item) => [item.scid, (item as never as { fileUrl: string }).fileUrl]));

    return this.replace(value, urls) as T;
  }

  private collect(value: unknown, refs: Set<string>): void {
    if (typeof value === 'string') {
      if (value.startsWith(MEDIA_PREFIX)) refs.add(value.slice(MEDIA_PREFIX.length));
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((item) => this.collect(item, refs));
      return;
    }
    if (value && typeof value === 'object') {
      Object.values(value).forEach((item) => this.collect(item, refs));
    }
  }

  private replace(value: unknown, urls: Map<string, string>): unknown {
    if (typeof value === 'string') {
      if (!value.startsWith(MEDIA_PREFIX)) return value;
      return urls.get(value.slice(MEDIA_PREFIX.length)) ?? null;
    }
    if (Array.isArray(value)) return value.map((item) => this.replace(item, urls));
    if (isLeaf(value)) return value;
    if (value && typeof value === 'object') {
      return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [key, this.replace(item, urls)]),
      );
    }
    return value;
  }
}

function isLeaf(value: unknown): boolean {
  return (
    value instanceof Date ||
    Buffer.isBuffer(value) ||
    Boolean(value && typeof value === 'object' && '_bsontype' in value)
  );
}
