import { Types } from 'mongoose';
import { FindMediaByIdsService } from 'src/domains/media/media/services';
import { ResolveMediaUrlsService } from './resolve-media-urls.service';

const service = (found: Record<string, string>) =>
  new ResolveMediaUrlsService({
    execute: (ids: string[]) =>
      Promise.resolve(ids.filter((id) => found[id]).map((scid) => ({ scid, fileUrl: found[scid] }))),
  } as unknown as FindMediaByIdsService);

describe('ResolveMediaUrlsService', () => {
  it('بيحلّ media:// في أي عمق، والمحذوف بيرجع null', async () => {
    const out = await service({ a: 'https://cdn/a.png' }).execute({
      cover: 'media://a',
      list: [{ image: 'media://gone' }, 'asset://hero'],
    });
    expect(out).toEqual({ cover: 'https://cdn/a.png', list: [{ image: null }, 'asset://hero'] });
  });

  it('التاريخ والمعرّف بيعدّوا زي ما هم جنب مرجع بيتحلّ', async () => {
    const endsAt = new Date('2026-11-07T20:16:01.979Z');
    const id = new Types.ObjectId();
    const [row] = await service({ a: 'https://cdn/a.png' }).execute([{ course: { cover: 'media://a', id }, endsAt }]);

    expect(row.endsAt).toBe(endsAt);
    expect(row.course.id).toBe(id);
    expect(row.course.cover).toBe('https://cdn/a.png');
  });

  it('من غير مراجع بيرجّع نفس القيمة', async () => {
    const value = { title: 'x', endsAt: new Date() };
    expect(await service({}).execute(value)).toBe(value);
  });
});
