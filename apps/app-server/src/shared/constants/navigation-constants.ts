import { MenuItemType } from '@academyos/enums';

export const MENU_LIMITS = {
  menus: 20,
  items: 60,
  title: 60,
  depth: 2,
} as const;

export interface DefaultMenuItem {
  title: string;
  type: MenuItemType;
  value?: string | null;
  children?: DefaultMenuItem[];
}

export const DEFAULT_MENUS: { handle: string; title: string; items: DefaultMenuItem[] }[] = [
  {
    handle: 'main-menu',
    title: 'القائمة الرئيسية',
    items: [
      { title: 'الكورسات', type: MenuItemType.COURSES },
      { title: 'الباقات', type: MenuItemType.URL, value: '/plans' },
      { title: 'عن المنصة', type: MenuItemType.PAGE, value: 'about' },
      { title: 'تواصل معنا', type: MenuItemType.PAGE, value: 'contact' },
    ],
  },
  {
    handle: 'footer-menu',
    title: 'روابط الفوتر',
    items: [
      { title: 'الكورسات', type: MenuItemType.COURSES },
      { title: 'الباقات', type: MenuItemType.URL, value: '/plans' },
      { title: 'عن المنصة', type: MenuItemType.PAGE, value: 'about' },
      { title: 'تواصل معنا', type: MenuItemType.PAGE, value: 'contact' },
    ],
  },
  {
    handle: 'account-menu',
    title: 'الحساب',
    items: [
      { title: 'الدخول', type: MenuItemType.URL, value: '/account/login' },
      { title: 'حسابي', type: MenuItemType.ACCOUNT },
    ],
  },
];
