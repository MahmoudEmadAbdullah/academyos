import type { Locale } from '../config';
import { account } from './account';
import { auth } from './auth';
import { blog } from './blog';
import { categories } from './categories';
import { checkout } from './checkout';
import { common } from './common';
import { course } from './course';
import { errors } from './errors';
import { exams } from './exams';
import { guardian } from './guardian';
import { instructors } from './instructors';
import { legal } from './legal';
import { lesson } from './lesson';
import { notifications } from './notifications';
import { orders } from './orders';
import { pages } from './pages';
import { plans } from './plans';
import { practice } from './practice';
import { profile } from './profile';
import { reviews } from './reviews';
import { sale } from './sale';
import { schedule } from './schedule';
import { system } from './system';
import { theme } from './theme';

const sections = {
  auth,
  blog,
  common,
  errors,
  checkout,
  course,
  exams,
  account,
  orders,
  pages,
  plans,
  practice,
  lesson,
  theme,
  system,
  reviews,
  sale,
  profile,
  schedule,
  legal,
  notifications,
  instructors,
  categories,
  guardian,
};

type Sections = typeof sections;
export type Messages = { [K in keyof Sections]: Sections[K]['ar'] };

const build = (locale: Locale): Messages => Object.fromEntries(Object.entries(sections).map(([key, value]) => [key, value[locale]])) as Messages;

const dictionaries: Record<Locale, Messages> = {
  ar: build('ar'),
  en: build('en'),
};

export function getMessages(locale: string | null | undefined): Messages {
  return locale === 'en' ? dictionaries.en : dictionaries.ar;
}
