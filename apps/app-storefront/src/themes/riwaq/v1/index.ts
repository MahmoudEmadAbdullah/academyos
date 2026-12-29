import type { ThemeLayout } from '@/types/theme';
import { Layout } from './Layout';
import { defaultTokens } from './tokens';
import { AccountView } from './views/AccountView';
import { CertificateView } from './views/CertificateView';
import { CheckoutView } from './views/CheckoutView';
import { CourseView } from './views/CourseView';
import { ExamView } from './views/ExamView';
import { ExamsView } from './views/ExamsView';
import { LessonView } from './views/LessonView';
import { AccountLoading, CheckoutLoading, CourseLoading, LessonLoading } from './views/LoadingViews';
import { LegalView } from './views/LegalView';
import { ProfileView } from './views/ProfileView';
import { ScheduleView } from './views/ScheduleView';
import { GuardianView } from './views/GuardianView';
import { OrderView } from './views/OrderView';
import { OrdersView } from './views/OrdersView';
import { PlansView } from './views/PlansView';
import { PracticeView } from './views/PracticeView';
import { AnnouncementBar } from './widgets/AnnouncementBar';
import { AuthForm } from './widgets/AuthForm';
import { ArticleBody, BlogFeed, BlogPosts } from './widgets/Blog';
import { Banner } from './widgets/Banner';
import { CallToAction } from './widgets/CallToAction';
import { Contact } from './widgets/Contact';
import { CategoryChips } from './widgets/CategoryChips';
import { CourseShelves } from './widgets/CourseShelves';
import { Courses } from './widgets/Courses';
import { DiscoveryBand } from './widgets/DiscoveryBand';
import { Faq } from './widgets/Faq';
import { Features } from './widgets/Features';
import { Gallery } from './widgets/Gallery';
import { Gates } from './widgets/Gates';
import { Hero } from './widgets/Hero';
import { Instructors } from './widgets/Instructors';
import { Timetable } from './widgets/Timetable';
import { CourseCategories } from './widgets/CourseCategories';
import { Logos } from './widgets/Logos';
import { Pricing } from './widgets/Pricing';
import { RichText } from './widgets/RichText';
import { SiteFooter } from './widgets/SiteFooter';
import { SiteHeader } from './widgets/SiteHeader';
import { Stats } from './widgets/Stats';
import { Steps } from './widgets/Steps';
import { Testimonials } from './widgets/Testimonials';
import { Video } from './widgets/Video';
import './theme.css';
import './pages.css';
import './identity.css';

const theme: ThemeLayout = {
  id: 'riwaq@v1',
  Layout,
  defaultTokens,
  views: {
    course: CourseView,
    courseLoading: CourseLoading,
    lesson: LessonView,
    lessonLoading: LessonLoading,
    accountLoading: AccountLoading,
    checkoutLoading: CheckoutLoading,
    profile: ProfileView,
    schedule: ScheduleView,
    guardian: GuardianView,
    legal: LegalView,
    account: AccountView,
    orders: OrdersView,
    order: OrderView,
    plans: PlansView,
    checkout: CheckoutView,
    exams: ExamsView,
    exam: ExamView,
    practice: PracticeView,
    certificate: CertificateView,
  },
  widgets: {
    hero: Hero as never,
    banner: Banner as never,
    stats: Stats as never,
    features: Features as never,
    courses: Courses as never,
    'course-shelves': CourseShelves as never,
    'discovery-band': DiscoveryBand as never,
    gates: Gates as never,
    'category-chips': CategoryChips as never,
    instructors: Instructors as never,
    'course-categories': CourseCategories as never,
    timetable: Timetable as never,
    testimonials: Testimonials as never,
    steps: Steps as never,
    pricing: Pricing as never,
    faq: Faq as never,
    gallery: Gallery as never,
    video: Video as never,
    logos: Logos as never,
    'rich-text': RichText as never,
    contact: Contact as never,
    cta: CallToAction as never,
    'auth-form': AuthForm as never,
    'blog-posts': BlogPosts as never,
    'blog-feed': BlogFeed as never,
    'article-body': ArticleBody as never,
    'announcement-bar': AnnouncementBar as never,
    'site-header': SiteHeader as never,
    'site-footer': SiteFooter as never,
  },
};

export default theme;
