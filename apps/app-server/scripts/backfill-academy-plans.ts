import 'dotenv/config';
import mongoose from 'mongoose';
import { ulid } from 'ulid';
import { ACADEMY_CATALOG } from '../src/domains/themes/themes/seeds/academy-catalog.seed';
import { MenuItemType } from '@academyos/enums';

const APPLY = process.argv.includes('--apply');
const PLANS_PATH = '/plans';

type Section = { id: string; widget: string; visible: boolean; settings: Record<string, unknown>; blocks: unknown[] };
type MenuItem = { id: string; title: string; type: string; value: string | null; newTab: boolean; children: MenuItem[] };

function pricingTemplate() {
  const home = ACADEMY_CATALOG.pages.find((page) => page.key === 'home');
  const section = home?.sections.find((item) => item.widget === 'pricing');
  if (!section) throw new Error('قسم الباقات مش موجود في رئيسية كتالوج الأكاديمية');
  return section;
}

function insertAt(sections: Section[]): number {
  for (const widget of ['cta', 'testimonials', 'faq', 'contact']) {
    const index = sections.findIndex((section) => section.widget === widget);
    if (index >= 0) return index;
  }
  return sections.length;
}

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set');
  await mongoose.connect(uri);

  const db = mongoose.connection;
  const platforms = db.collection('platforms');
  const installs = db.collection('platformthemes');
  const pages = db.collection('themepages');
  const menus = db.collection('menus');

  const template = pricingTemplate();
  const subdomain = async (id: unknown) =>
    String((await platforms.findOne({ _id: id as never }, { projection: { subdomain: 1 } }))?.subdomain ?? id);

  console.log(APPLY ? '✍️  كتابة فعلية\n' : '👀 معاينة — مفيش كتابة (ضيف --apply)\n');

  let sectionsAdded = 0;
  const academy = await installs.find({ layoutKey: 'academy', deleted: { $ne: true } }).toArray();

  for (const install of academy) {
    const homes = await pages.find({ platformTheme: install._id, key: 'home', deleted: { $ne: true } }).toArray();
    for (const home of homes) {
      const sections = (home.sections ?? []) as Section[];
      if (sections.some((section) => section.widget === 'pricing')) continue;

      const position = insertAt(sections);
      console.log(
        `  + قسم الباقات · ${await subdomain(install.platform)} · ${install.isActive ? 'المنشورة' : 'نسخة في المكتبة'} · ${home.state} · الموضع ${position}`,
      );
      sectionsAdded++;
      if (!APPLY) continue;

      const section: Section = {
        id: `sec_${ulid()}`,
        widget: 'pricing',
        visible: true,
        settings: structuredClone(template.settings) as Record<string, unknown>,
        blocks: [],
      };
      await pages.updateOne(
        { _id: home._id, 'sections.widget': { $ne: 'pricing' } },
        { $push: { sections: { $each: [section], $position: position } } as never, $set: { updatedAt: new Date() } },
      );
    }
  }

  let linksAdded = 0;
  const saved = await menus.find({ handle: 'main-menu', deleted: { $ne: true } }).toArray();

  for (const menu of saved) {
    const items = (menu.items ?? []) as MenuItem[];
    if (items.some((item) => item.value === PLANS_PATH)) continue;

    const courses = items.findIndex((item) => item.type === MenuItemType.COURSES);
    const position = courses >= 0 ? courses + 1 : items.length;
    console.log(`  + رابط الباقات · ${await subdomain(menu.platform)} · الموضع ${position}`);
    linksAdded++;
    if (!APPLY) continue;

    const item: MenuItem = {
      id: `mi_${ulid()}`,
      title: 'الباقات',
      type: MenuItemType.URL,
      value: PLANS_PATH,
      newTab: false,
      children: [],
    };
    await menus.updateOne(
      { _id: menu._id, 'items.value': { $ne: PLANS_PATH } },
      { $push: { items: { $each: [item], $position: position } } as never, $set: { updatedAt: new Date() } },
    );
  }

  console.log(`\nأقسام: ${sectionsAdded} · روابط: ${linksAdded}${APPLY ? '' : ' (معاينة)'}`);
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect();
  process.exit(1);
});
