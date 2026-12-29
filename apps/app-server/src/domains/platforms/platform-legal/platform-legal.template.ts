import { PlatformLegalKey } from '@academyos/constants';

export interface PlatformLegalDraft {
  title: string;
  headline: string;
  lead: string;
  sections: { title: string; body: string }[];
}

type Locale = 'ar' | 'en';
type Copy = (name: string) => PlatformLegalDraft;

const PRIVACY: Record<Locale, Copy> = {
  ar: (name) => ({
    title: 'سياسة الخصوصية',
    headline: `خصوصيتك على ${name}`,
    lead: `توضّح هذه السياسة البيانات التي نجمعها عند استخدامك ${name}، وكيف نستخدمها ونحميها، والخيارات المتاحة لك.`,
    sections: [
      {
        title: 'من نحن',
        body: `${name} منصّة تعليمية يديرها صاحبها، وتعمل على خدمة أكاديمي أو إس بصفتها مزوّدًا تقنيًا للاستضافة والتشغيل.\n\nصاحب المنصّة هو المسؤول عن المحتوى التعليمي وعن بياناتك على المنصّة.`,
      },
      {
        title: 'البيانات التي نجمعها',
        body: '- بيانات الحساب: الاسم والبريد الإلكتروني ورقم الهاتف.\n- بيانات التعلّم: الكورسات التي تشترك فيها، وتقدّمك في الدروس، ونتائج الامتحانات والتدريب، والشهادات.\n- بيانات الطلبات: الباقات التي تطلبها، وطريقة الدفع، وإثبات التحويل إن وُجد.\n- بيانات الدخول: نوع الجهاز، ومعرّف مميّز للمتصفّح، والمدينة التقريبية عند توفّرها.\n- آراؤك في الكورسات إن كتبت رأيًا.',
      },
      {
        title: 'كيف نستخدم بياناتك',
        body: '- لإنشاء حسابك وتسجيل دخولك برمز يصل إلى بريدك.\n- لإتاحة الكورسات التي اشتركت فيها وحفظ تقدّمك وإصدار الشهادات.\n- لإرسال رسائل بريد تخصّ تعلّمك، مثل تذكير الحصص والتدريب اليومي والطلبات غير المكتملة.\n- لحماية المحتوى التعليمي من النسخ والمشاركة غير المسموح بها.',
      },
      {
        title: 'حماية المحتوى',
        body: 'يظهر رقم هاتفك علامةً مائية على الفيديوهات والملفات أثناء مشاهدتك لها، حتى يمكن التعرّف على مصدر أي نسخة تُنشر دون إذن.\n\nنسجّل الأجهزة والمدن التي يُستخدم منها حسابك، وقد تنبّه المنصّة إلى الاستخدام من أكثر من جهاز أو مدينة في اليوم نفسه. يراجع صاحب المنصّة هذا التنبيه قبل اتخاذ أي إجراء.',
      },
      {
        title: 'المدفوعات',
        body: 'تتم المدفوعات الإلكترونية عن طريق بوابات دفع خارجية، ولا نحتفظ ببيانات بطاقتك. وعند الدفع بالتحويل نحتفظ بإثبات التحويل الذي ترفعه لمراجعة الطلب.',
      },
      {
        title: 'مشاركة البيانات',
        body: 'لا نبيع بياناتك. نشاركها فقط مع مزوّدي الخدمة اللازمين لتشغيل المنصّة، مثل الاستضافة وإرسال البريد وبوابات الدفع.\n\nملف إنجازك مغلق افتراضيًا، ولا يراه أحد إلا إذا أنشأت رابط مشاركة بنفسك، ويمكنك إلغاء الرابط في أي وقت.',
      },
      {
        title: 'ملفات تعريف الارتباط',
        body: 'نستخدم ملفات تعريف الارتباط للإبقاء على تسجيل دخولك، وتذكّر اللغة التي اخترتها، وتمييز جهازك لحماية حسابك.',
      },
      {
        title: 'مدة الاحتفاظ بالبيانات',
        body: 'نحتفظ بسجلّ الأجهزة والمدن ثلاثين يومًا ثم يُحذف تلقائيًا. ونحتفظ ببيانات حسابك وتعلّمك ما دام حسابك قائمًا، ويمكنك طلب حذفها بالتواصل معنا.',
      },
      {
        title: 'حقوقك',
        body: '- الاطّلاع على بياناتك وتصحيحها.\n- طلب حذف حسابك وبياناتك.\n- إلغاء رابط مشاركة ملف إنجازك في أي وقت.',
      },
      {
        title: 'التعديلات على هذه السياسة',
        body: 'قد نحدّث هذه السياسة عند تغيّر خدماتنا، ويظهر تاريخ آخر تحديث في أعلى الصفحة.',
      },
      {
        title: 'التواصل معنا',
        body: `لأي سؤال عن خصوصيتك أو لطلب حذف بياناتك، يُرجى التواصل مع ${name} عبر وسائل التواصل الموجودة في الموقع.`,
      },
    ],
  }),
  en: (name) => ({
    title: 'Privacy Policy',
    headline: `Your privacy on ${name}`,
    lead: `This policy explains the data we collect when you use ${name}, how we use and protect it, and the choices available to you.`,
    sections: [
      {
        title: 'Who we are',
        body: `${name} is a learning platform run by its owner, built on AcademyOS, which acts as the technical provider for hosting and operation.\n\nThe platform owner is responsible for the learning content and for your data on the platform.`,
      },
      {
        title: 'Data we collect',
        body: '- Account data: your name, email address and phone number.\n- Learning data: the courses you join, your lesson progress, exam and practice results, and certificates.\n- Order data: the plans you order, the payment method, and any transfer proof you upload.\n- Sign-in data: device type, a browser identifier, and your approximate city when available.\n- Your course reviews, if you write one.',
      },
      {
        title: 'How we use your data',
        body: '- To create your account and sign you in with a code sent to your email.\n- To give you access to the courses you joined, save your progress and issue certificates.\n- To send emails about your learning, such as class reminders, daily practice and unfinished orders.\n- To protect the learning content from unauthorized copying and sharing.',
      },
      {
        title: 'Content protection',
        body: 'Your phone number appears as a watermark on videos and files while you view them, so the source of any copy published without permission can be identified.\n\nWe record the devices and cities your account is used from, and the platform may flag use from more than one device or city on the same day. The platform owner reviews such a flag before taking any action.',
      },
      {
        title: 'Payments',
        body: 'Online payments are processed by external payment gateways, and we do not store your card details. When you pay by transfer, we keep the transfer proof you upload to review your order.',
      },
      {
        title: 'Sharing your data',
        body: 'We do not sell your data. We share it only with the service providers needed to run the platform, such as hosting, email delivery and payment gateways.\n\nYour achievement profile is closed by default and is visible only if you create a share link yourself. You can revoke the link at any time.',
      },
      {
        title: 'Cookies',
        body: 'We use cookies to keep you signed in, remember the language you chose, and recognize your device to protect your account.',
      },
      {
        title: 'Data retention',
        body: 'We keep the device and city log for thirty days, after which it is deleted automatically. We keep your account and learning data for as long as your account exists, and you can ask us to delete it.',
      },
      {
        title: 'Your rights',
        body: '- To view and correct your data.\n- To request deletion of your account and data.\n- To revoke your achievement profile share link at any time.',
      },
      {
        title: 'Changes to this policy',
        body: 'We may update this policy when our services change. The date of the last update is shown at the top of the page.',
      },
      {
        title: 'Contact us',
        body: `For any question about your privacy, or to request deletion of your data, please contact ${name} through the contact details on the site.`,
      },
    ],
  }),
};

const TERMS: Record<Locale, Copy> = {
  ar: (name) => ({
    title: 'الشروط والأحكام',
    headline: `شروط استخدام ${name}`,
    lead: `باستخدامك ${name} فإنك توافق على هذه الشروط. يُرجى قراءتها قبل التسجيل أو الاشتراك.`,
    sections: [
      {
        title: 'الحساب',
        body: '- يُنشأ الحساب ببريد إلكتروني صحيح تملكه، ويتم الدخول برمز يصل إليه.\n- أنت مسؤول عن صحة بياناتك وعن كل ما يتم من خلال حسابك.',
      },
      {
        title: 'الحساب لشخص واحد',
        body: 'الحساب شخصي ولا يجوز مشاركته. قد تنبّه المنصّة إلى استخدام الحساب من أكثر من جهاز أو مدينة في اليوم نفسه، ويحقّ لصاحب المنصّة إيقاف الحساب بعد مراجعة ذلك.',
      },
      {
        title: 'المحتوى والملكية الفكرية',
        body: '- جميع الدروس والفيديوهات والملفات والامتحانات ملك لأصحابها، ومتاحة لك للاستخدام الشخصي فقط.\n- يُمنع تسجيل المحتوى أو نسخه أو نشره أو بيعه.\n- يظهر رقم هاتفك علامةً مائية على المحتوى، ويُستخدم لتحديد مصدر أي نسخة تُنشر دون إذن.',
      },
      {
        title: 'الاشتراك والدفع',
        body: '- السعر المعتمد هو السعر المعروض عند إنشاء الطلب، بعد أي خصم أو كوبون مقبول.\n- الطلبات المدفوعة بالتحويل تُراجَع قبل تفعيل الاشتراك.\n- مدة الوصول إلى الكورسات هي مدة الباقة الموضّحة عند الشراء.',
      },
      {
        title: 'الاسترداد',
        body: 'تُراجَع طلبات الاسترداد بالتواصل معنا، ويُلغى الوصول إلى المحتوى المرتبط بالطلب عند قبول الاسترداد.',
      },
      {
        title: 'الامتحانات والشهادات',
        body: '- يجب أن تكون إجاباتك في الامتحانات من عملك وحدك.\n- تُصدَر الشهادة بعد إتمام جميع دروس الكورس.',
      },
      {
        title: 'آراء الطلاب',
        body: 'تُنشر آراؤك في الكورسات بعد مراجعتها، ويظهر معها اسمك الأول والحرف الأول من اسم العائلة فقط. ويحقّ لصاحب المنصّة عدم نشر أي رأي مسيء.',
      },
      {
        title: 'إيقاف الحساب',
        body: 'يحقّ لصاحب المنصّة إيقاف أي حساب يخالف هذه الشروط، مثل مشاركة الحساب أو نشر المحتوى.',
      },
      {
        title: 'التعديلات على الشروط',
        body: 'قد نحدّث هذه الشروط، ويظهر تاريخ آخر تحديث في أعلى الصفحة. واستمرارك في استخدام المنصّة بعد التحديث يعني موافقتك عليه.',
      },
      {
        title: 'التواصل معنا',
        body: `لأي سؤال عن هذه الشروط، يُرجى التواصل مع ${name} عبر وسائل التواصل الموجودة في الموقع.`,
      },
    ],
  }),
  en: (name) => ({
    title: 'Terms and Conditions',
    headline: `${name} terms of use`,
    lead: `By using ${name}, you agree to these terms. Please read them before you register or subscribe.`,
    sections: [
      {
        title: 'Your account',
        body: '- Your account is created with a valid email address you own, and you sign in with a code sent to it.\n- You are responsible for the accuracy of your details and for everything done through your account.',
      },
      {
        title: 'One person per account',
        body: 'Your account is personal and may not be shared. The platform may flag use of an account from more than one device or city on the same day, and the platform owner may suspend the account after reviewing it.',
      },
      {
        title: 'Content and intellectual property',
        body: '- All lessons, videos, files and exams belong to their owners and are available to you for personal use only.\n- Recording, copying, publishing or selling the content is not allowed.\n- Your phone number appears as a watermark on the content and is used to identify the source of any copy published without permission.',
      },
      {
        title: 'Subscriptions and payment',
        body: '- The price that applies is the one shown when the order is created, after any accepted discount or coupon.\n- Orders paid by transfer are reviewed before the subscription is activated.\n- Course access lasts for the plan duration shown at purchase.',
      },
      {
        title: 'Refunds',
        body: 'Refund requests are reviewed when you contact us, and access to the content linked to the order ends once a refund is accepted.',
      },
      {
        title: 'Exams and certificates',
        body: '- Your exam answers must be your own work.\n- A certificate is issued after you complete all the lessons of a course.',
      },
      {
        title: 'Student reviews',
        body: 'Your course reviews are published after they are reviewed, showing only your first name and the first letter of your last name. The platform owner may decline to publish any abusive review.',
      },
      {
        title: 'Account suspension',
        body: 'The platform owner may suspend any account that breaks these terms, for example by sharing the account or publishing the content.',
      },
      {
        title: 'Changes to these terms',
        body: 'We may update these terms. The date of the last update is shown at the top of the page, and continuing to use the platform after an update means you accept it.',
      },
      {
        title: 'Contact us',
        body: `For any question about these terms, please contact ${name} through the contact details on the site.`,
      },
    ],
  }),
};

const TEMPLATES: Record<PlatformLegalKey, Record<Locale, Copy>> = { privacy: PRIVACY, terms: TERMS };

export function platformLegalTemplate(key: PlatformLegalKey, locale: string, platformName: string): PlatformLegalDraft {
  const copy = TEMPLATES[key][locale === 'en' ? 'en' : 'ar'];
  return copy(platformName.trim() || (locale === 'en' ? 'this platform' : 'هذه المنصّة'));
}
