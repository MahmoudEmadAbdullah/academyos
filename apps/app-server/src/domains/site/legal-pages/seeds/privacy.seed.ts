import type { LegalPageSeed } from 'src/shared/constants';

const p = (...lines: string[]) => lines.join('\n');

export const PRIVACY_SEED: LegalPageSeed = {
  key: 'privacy',
  title: { ar: 'سياسة الخصوصية', en: 'Privacy Policy' },
  headline: {
    ar: 'خصوصيتك وأمان بياناتك على رأس أولوياتنا',
    en: 'Your privacy and the security of your data come first',
  },
  lead: {
    ar: 'نوضّح في هذه السياسة ما نجمعه من بيانات عند استخدام أكاديمي أو إس، ولماذا نجمعه، وكيف نحميه، وما حقوقك تجاهه.',
    en: 'This policy explains what data we collect when you use AcademyOS, why we collect it, how we protect it, and the rights you have over it.',
  },
  sections: [
    {
      title: { ar: 'المقدمة', en: 'Introduction' },
      body: {
        ar: p(
          'أكاديمي أو إس منصّة تتيح للمدرّسين والأكاديميات إنشاء منصّات تعليمية باسمهم ونطاقهم، وإدارة الكورسات والطلاب والمدفوعات والامتحانات من لوحة تحكّم واحدة.',
          '',
          'نحترم خصوصيتك ونلتزم بالتعامل مع بياناتك بوضوح وأمانة، وفقًا للقوانين المعمول بها في جمهورية مصر العربية، ومنها قانون حماية البيانات الشخصية رقم ١٥١ لسنة ٢٠٢٠.',
          '',
          'باستخدامك موقع أكاديمي أو إس أو لوحة التحكّم أو أي منصّة تعليمية مبنيّة عليه، فإنك تقرّ بأنك اطّلعت على هذه السياسة.',
        ),
        en: p(
          'AcademyOS is a platform that lets teachers and academies create learning platforms under their own name and domain, and manage courses, students, payments and exams from a single dashboard.',
          '',
          'We respect your privacy and are committed to handling your data clearly and honestly, in accordance with the laws in force in the Arab Republic of Egypt, including Personal Data Protection Law No. 151 of 2020.',
          '',
          'By using the AcademyOS website, the dashboard, or any learning platform built on it, you acknowledge that you have read this policy.',
        ),
      },
    },
    {
      title: { ar: 'نطاق السياسة ودورنا', en: 'Scope and our role' },
      body: {
        ar: p(
          'تتعامل أكاديمي أو إس مع نوعين من البيانات، ويختلف دورنا في كلٍّ منهما:',
          '- بيانات أصحاب المنصّات وفرق عملهم وزوّار موقع أكاديمي أو إس: نحن المسؤولون عن هذه البيانات ونقرّر كيفية معالجتها.',
          '- بيانات طلاب المنصّات التعليمية وزوّارها: صاحب المنصّة (المدرّس أو الأكاديمية) هو المسؤول عنها، ونحن نعالجها نيابةً عنه ووفق إعداداته لتشغيل منصّته.',
          '',
          'إذا كنت طالبًا في منصّة تعليمية مبنيّة على أكاديمي أو إس، فننصحك بمراجعة صاحب المنصّة أيضًا بشأن طريقة تعامله مع بياناتك.',
        ),
        en: p(
          'AcademyOS handles two kinds of data, and our role differs for each:',
          '- Data of platform owners, their teams and visitors to the AcademyOS website: we are responsible for this data and decide how it is processed.',
          '- Data of students and visitors of learning platforms: the platform owner (the teacher or academy) is responsible for it, and we process it on their behalf, according to their settings, to run their platform.',
          '',
          'If you are a student on a learning platform built on AcademyOS, we recommend that you also check with the platform owner about how they handle your data.',
        ),
      },
    },
    {
      title: { ar: 'البيانات التي تقدّمها لنا', en: 'Data you provide to us' },
      body: {
        ar: p(
          'نجمع البيانات التي تُدخلها بنفسك عند استخدام خدماتنا، ومنها:',
          '- بيانات الحساب: الاسم، ورقم الهاتف، والبريد الإلكتروني، وكلمة المرور (تُحفظ مشفّرة ولا يمكن لأحد قراءتها).',
          '- بيانات المنصّة: اسمها ونطاقها الفرعي أو الخاص، وشعارها، وما تضيفه إليها من كورسات ودروس وملفات وصفحات وترجمات.',
          '- بيانات فريق العمل: البريد الإلكتروني أو رقم الهاتف لمن تدعوه للانضمام إلى فريق منصّتك.',
          '- بيانات الفوترة: طلبات شحن المحفظة وصور إيصالات التحويل التي ترفعها، وسجل الاشتراكات والمعاملات.',
          '- محادثاتك مع «أطلس»، المساعد الذكي في لوحة التحكّم.',
          '- رسائل نموذج «تواصل معنا»: الاسم والبريد الإلكتروني ورقم الهاتف ونص الرسالة.',
          '- مصدر التسجيل: معلمات الحملة الإعلانية (UTM) إن وُجدت في الرابط الذي سجّلت منه.',
        ),
        en: p(
          'We collect the data you enter yourself when using our services, including:',
          '- Account data: your name, phone number, email address and password (stored hashed, so no one can read it).',
          '- Platform data: its name, subdomain or custom domain, logo, and the courses, lessons, files, pages and translations you add to it.',
          '- Team data: the email address or phone number of people you invite to join your platform team.',
          '- Billing data: wallet top-up requests and the transfer receipts you upload, plus your subscription and transaction history.',
          '- Your conversations with Atlas, the AI assistant in the dashboard.',
          '- Contact form messages: your name, email address, phone number and message.',
          '- Sign-up source: campaign parameters (UTM) if they were present in the link you signed up from.',
        ),
      },
    },
    {
      title: { ar: 'البيانات التي نجمعها تلقائيًا', en: 'Data we collect automatically' },
      body: {
        ar: p(
          'عند استخدام المنصّة نجمع بعض البيانات التقنية تلقائيًا، ومنها:',
          '- عنوان IP، ونوع المتصفّح والجهاز، ومعرّف الجهاز المستخدم لإدارة جلسات الدخول.',
          '- الصفحات التي تزورها، والعمليات التي تنفّذها في لوحة التحكّم (اسم العملية ونتيجتها فقط، دون محتوى ما أدخلته).',
          '- الدولة والمدينة التقريبيتين كما يحدّدهما مزوّد شبكة توصيل المحتوى، دون تحديد موقعك الدقيق.',
          '- ملفات تعريف الارتباط اللازمة لتشغيل الخدمة، وتفاصيلها في القسم الخاص بها.',
          '',
          'عند إرسال رسالة من نموذج «تواصل معنا» نحتفظ ببصمة مشفّرة لعنوان IP لمنع الرسائل المزعجة، ولا نحتفظ بالعنوان نفسه.',
        ),
        en: p(
          'When you use the platform we automatically collect some technical data, including:',
          '- Your IP address, browser and device type, and a device identifier used to manage sign-in sessions.',
          '- The pages you visit and the actions you perform in the dashboard (only the action name and its result, not the content you entered).',
          '- Your approximate country and city as provided by our content delivery network, without determining your precise location.',
          '- Cookies needed to run the service, described in their own section.',
          '',
          'When you send a message through the contact form, we keep a hashed fingerprint of your IP address to prevent spam; we do not keep the address itself.',
        ),
      },
    },
    {
      title: { ar: 'بيانات طلاب المنصّات التعليمية', en: 'Data of learning platform students' },
      body: {
        ar: p(
          'لتشغيل المنصّات التعليمية نعالج نيابةً عن أصحابها بيانات الطلاب، ومنها:',
          '- بيانات التسجيل: الاسم، والبريد الإلكتروني، ورقم الهاتف، واللغة المفضّلة.',
          '- التقدّم الدراسي: الدروس التي شاهدها الطالب ومدّة المشاهدة، وإجاباته في الامتحانات والتدريب اليومي ودرجاته، والشهادات.',
          '- الطلبات والمدفوعات وسجل الاشتراك في الكورسات والباقات.',
          '- جلسات الدخول والأجهزة المستخدمة، إذ يُسمح بعدد محدود من الأجهزة في الوقت نفسه لحماية الحساب من المشاركة.',
          '',
          'لحماية محتوى المدرّسين من النسخ والتسريب، يظهر رقم هاتف الطالب علامةً مائية على الفيديوهات وملفات PDF أثناء مشاهدته لها. ويمكن لصاحب المنصّة استخدام هذا الرقم للتعرّف على مصدر أي محتوى مسرَّب.',
          '',
          'قد يرسل صاحب المنصّة إلى الطلاب رسائل بريد إلكتروني لتذكيرهم بالتدريب أو بمتابعة الدراسة أو بإتمام طلب شراء، وذلك إذا فعّل هذه الميزات بنفسه.',
        ),
        en: p(
          'To run learning platforms, we process student data on behalf of their owners, including:',
          "- Registration data: name, email address, phone number and preferred language.",
          '- Learning progress: lessons watched and watch time, answers and grades in exams and daily practice, and certificates.',
          '- Orders, payments and enrolment history in courses and plans.',
          '- Sign-in sessions and devices used; only a limited number of devices are allowed at the same time to protect the account from sharing.',
          '',
          "To protect teachers' content from copying and leaks, the student's phone number appears as a watermark on videos and PDF files while they view them. The platform owner can use this number to identify the source of any leaked content.",
          '',
          'The platform owner may send students emails reminding them to practise, to continue studying, or to complete a purchase, if the owner has enabled these features.',
        ),
      },
    },
    {
      title: { ar: 'كيف نستخدم البيانات', en: 'How we use data' },
      body: {
        ar: p(
          'نستخدم البيانات للأغراض التالية فقط:',
          '- إنشاء حسابك ومنصّتك وتشغيلهما، وتسجيل الدخول والتحقّق من هويتك برموز التحقّق.',
          '- تقديم خدمات المنصّة: الكورسات، والامتحانات، والتدريب، والمدفوعات، والشهادات، والترجمة.',
          '- معالجة الاشتراكات وشحن المحفظة ومراجعة إيصالات التحويل.',
          '- عرض الإحصاءات والتحليلات لصاحب المنصّة عن أداء منصّته وكورساته.',
          '- تقديم الدعم الفنّي والرد على رسائلك.',
          '- إرسال الرسائل الضرورية، مثل رموز التحقّق، ودعوات فريق العمل، وتذكيرات تجديد الاشتراك.',
          '- حماية المنصّة من الاحتيال وإساءة الاستخدام، وتحسين أدائها واكتشاف الأخطاء التقنية.',
          '- الالتزام بالمتطلبات القانونية عندما يكون ذلك مطلوبًا.',
        ),
        en: p(
          'We use data only for the following purposes:',
          '- Creating and running your account and platform, signing you in and verifying your identity with verification codes.',
          '- Providing platform services: courses, exams, practice, payments, certificates and translation.',
          '- Processing subscriptions and wallet top-ups and reviewing transfer receipts.',
          '- Showing platform owners statistics and analytics about the performance of their platform and courses.',
          '- Providing technical support and replying to your messages.',
          '- Sending necessary messages, such as verification codes, team invitations and subscription renewal reminders.',
          '- Protecting the platform from fraud and abuse, improving its performance and detecting technical errors.',
          '- Complying with legal requirements where necessary.',
        ),
      },
    },
    {
      title: { ar: 'الذكاء الاصطناعي', en: 'Artificial intelligence' },
      body: {
        ar: p(
          'تستخدم بعض مزايا أكاديمي أو إس نماذج ذكاء اصطناعي يقدّمها مزوّدون خارجيون، وذلك في الحالات التالية:',
          '- «أطلس»، المساعد الذكي: تُرسَل رسائلك والبيانات اللازمة للإجابة عنها من منصّتك إلى مزوّد النموذج.',
          '- التحليل الأسبوعي للمنصّة: يُرسَل إلى النموذج أرقام مجمّعة فقط، دون بيانات أي طالب بعينه.',
          '- تصحيح أسئلة المقال: تُرسَل إجابة الطالب ومعايير التصحيح إلى النموذج، ويبقى للمدرّس الاطّلاع على الدرجة وتعديلها.',
          '- المسوّدة الآلية للترجمة: يُرسَل نص المحتوى المطلوب ترجمته.',
          '',
          'تُحفظ محادثات «أطلس» في حسابك، ويمكنك حذفها. وقد يطّلع عليها عدد محدود من فريق أكاديمي أو إس المخوَّل بذلك لأغراض الدعم ومنع إساءة الاستخدام.',
        ),
        en: p(
          'Some AcademyOS features use artificial intelligence models provided by third parties, in the following cases:',
          '- Atlas, the AI assistant: your messages, and the platform data needed to answer them, are sent to the model provider.',
          '- The weekly platform analysis: only aggregated numbers are sent to the model, with no data about any individual student.',
          "- Essay grading: the student's answer and the grading criteria are sent to the model, and the teacher can review and change the grade.",
          '- Automatic translation drafts: the text to be translated is sent.',
          '',
          'Atlas conversations are saved in your account and you can delete them. A limited number of authorised AcademyOS staff may view them for support purposes and to prevent abuse.',
        ),
      },
    },
    {
      title: { ar: 'مشاركة البيانات', en: 'Sharing data' },
      body: {
        ar: p(
          'لا نبيع بياناتك الشخصية، ولا نشاركها لأغراض إعلانية.',
          '',
          'قد نشارك البيانات بالقدر اللازم فقط مع مزوّدي خدمات يساعدوننا في تشغيل أكاديمي أو إس، ومنهم:',
          '- مزوّدو الاستضافة وقواعد البيانات وتخزين الملفات.',
          '- مزوّدو إرسال البريد الإلكتروني.',
          '- مزوّدو بوابات الدفع.',
          '- مزوّدو نماذج الذكاء الاصطناعي.',
          '- مزوّد شبكة توصيل المحتوى.',
          '',
          'وقد نكشف عن البيانات إذا طلبت ذلك جهة مختصّة بموجب القانون، أو لحماية حقوقنا وحقوق مستخدمينا.',
          '',
          'لتقديم الدعم الفنّي، قد يدخل أحد أعضاء فريقنا المخوَّلين إلى لوحة تحكّم منصّتك في جلسة دعم مؤقّتة ومسجّلة، يُذكر فيها سبب الدخول، ولا تتجاوز ٣٠ دقيقة، ولا تتيح تنفيذ العمليات الحسّاسة مثل المدفوعات وتغيير بيانات الدخول أو الملكية.',
        ),
        en: p(
          'We do not sell your personal data, and we do not share it for advertising purposes.',
          '',
          'We may share data, only to the extent necessary, with service providers that help us run AcademyOS, including:',
          '- Hosting, database and file storage providers.',
          '- Email delivery providers.',
          '- Payment gateway providers.',
          '- AI model providers.',
          '- Our content delivery network provider.',
          '',
          'We may disclose data if a competent authority requests it under the law, or to protect our rights and the rights of our users.',
          '',
          'To provide technical support, an authorised member of our team may enter your platform dashboard in a temporary, recorded support session. The reason is recorded, the session lasts no more than 30 minutes, and it does not allow sensitive actions such as payments or changing sign-in or ownership details.',
        ),
      },
    },
    {
      title: { ar: 'المدفوعات', en: 'Payments' },
      body: {
        ar: p(
          'تتم مدفوعات الطلاب للمنصّات التعليمية عبر بوابات دفع خارجية يربطها صاحب المنصّة بحسابه، مثل Paymob وStripe وPayPal، أو بالتحويل المباشر مع رفع إيصال.',
          '',
          'لا تحتفظ أكاديمي أو إس ببيانات بطاقتك البنكية كاملة؛ إذ تُدخلها مباشرةً في صفحة بوابة الدفع، وتخضع معالجتها لسياسات مزوّد الدفع نفسه.',
          '',
          'أمّا اشتراك أصحاب المنصّات في أكاديمي أو إس فيتم من رصيد المحفظة، ويُشحن الرصيد بالتحويل مع رفع صورة الإيصال لمراجعتها من فريقنا.',
        ),
        en: p(
          'Student payments to learning platforms are made through external payment gateways that the platform owner connects to their account, such as Paymob, Stripe and PayPal, or by direct transfer with an uploaded receipt.',
          '',
          'AcademyOS does not store your full card details; you enter them directly on the payment gateway page, and their processing is subject to the payment provider’s own policies.',
          '',
          'Platform owners pay for their AcademyOS subscription from their wallet balance, which is topped up by transfer with a receipt image that our team reviews.',
        ),
      },
    },
    {
      title: { ar: 'ملفات تعريف الارتباط', en: 'Cookies' },
      body: {
        ar: p(
          'نستخدم ملفات تعريف الارتباط (الكوكيز) الضرورية لتشغيل الخدمة، ومنها:',
          '- ملفات الجلسة التي تُبقيك مسجّل الدخول وتحمي حسابك.',
          '- ملف حفظ اللغة التي اخترتها لعرض المنصّة.',
          '- ملف معاينة القالب أثناء تجربة تصميم جديد.',
          '- ملف مشفّر لحفظ الحسابات المسجّلة على الجهاز نفسه في لوحة التحكّم، للتبديل بينها.',
          '',
          'يمكنك حذف ملفات تعريف الارتباط من إعدادات متصفّحك، لكن ذلك قد يؤدّي إلى تسجيل خروجك أو تعطّل بعض المزايا.',
        ),
        en: p(
          'We use cookies that are necessary to run the service, including:',
          '- Session cookies that keep you signed in and protect your account.',
          '- A cookie that remembers the language you chose for the platform.',
          '- A theme preview cookie used while trying out a new design.',
          '- An encrypted cookie that remembers accounts signed in on the same device in the dashboard, so you can switch between them.',
          '',
          'You can delete cookies from your browser settings, but doing so may sign you out or break some features.',
        ),
      },
    },
    {
      title: { ar: 'حماية البيانات', en: 'Protecting data' },
      body: {
        ar: p(
          'نتّخذ إجراءات تقنية وتنظيمية مناسبة لحماية البيانات من الوصول غير المصرّح به أو التغيير أو الفقد، ومنها:',
          '- تشفير الاتصال بين جهازك وخوادمنا.',
          '- حفظ كلمات المرور ورموز الدعوة وجلسات الدعم مشفّرة.',
          '- فصل بيانات كل منصّة عن غيرها، فلا يطّلع صاحب منصّة على بيانات منصّة أخرى.',
          '- صلاحيات محدّدة لكل عضو في فريق المنصّة وفي فريق أكاديمي أو إس، مع تسجيل العمليات الإدارية باسم منفّذها.',
          '',
          'ومع ذلك، لا توجد وسيلة نقل أو تخزين إلكتروني آمنة بنسبة ١٠٠٪، ونحرص على التحسين المستمر لإجراءاتنا.',
        ),
        en: p(
          'We take appropriate technical and organisational measures to protect data from unauthorised access, alteration or loss, including:',
          '- Encrypting the connection between your device and our servers.',
          '- Storing passwords, invitation codes and support sessions in hashed form.',
          "- Separating each platform's data from others, so no platform owner can see another platform's data.",
          '- Specific permissions for every member of a platform team and of the AcademyOS team, with administrative actions recorded under the name of whoever performed them.',
          '',
          'However, no method of electronic transmission or storage is 100% secure, and we continuously work to improve our measures.',
        ),
      },
    },
    {
      title: { ar: 'الاحتفاظ بالبيانات', en: 'Data retention' },
      body: {
        ar: p(
          'نحتفظ ببياناتك طوال مدّة نشاط حسابك، وبالقدر اللازم لتقديم خدماتنا.',
          '',
          'عند حذف حسابك أو منصّتك، نتعامل مع البيانات وفق إجراءات الحذف المعمول بها لدينا، مع الاحتفاظ بما يلزم قانونًا أو محاسبيًا، أو لأغراض مشروعة مثل حلّ النزاعات وحماية حقوق أكاديمي أو إس ومستخدميها.',
          '',
          'تبقى رسائل نموذج «تواصل معنا» لدى فريق الدعم إلى أن يحذفها.',
        ),
        en: p(
          'We keep your data for as long as your account is active, and to the extent needed to provide our services.',
          '',
          'When you delete your account or platform, we handle the data according to our deletion procedures, while keeping what is required for legal or accounting purposes, or for legitimate purposes such as resolving disputes and protecting the rights of AcademyOS and its users.',
          '',
          'Messages sent through the contact form remain with our support team until they delete them.',
        ),
      },
    },
    {
      title: { ar: 'حقوقك', en: 'Your rights' },
      body: {
        ar: p(
          'وفقًا للقوانين المعمول بها، يحق لك:',
          '- معرفة البيانات التي نحتفظ بها عنك والحصول على نسخة منها.',
          '- طلب تصحيح البيانات غير الدقيقة أو استكمالها.',
          '- طلب حذف بياناتك أو تقييد معالجتها.',
          '- الاعتراض على بعض أوجه المعالجة.',
          '- سحب موافقتك عندما تكون المعالجة قائمة عليها.',
          '',
          'يمكنك تعديل كثير من بياناتك مباشرةً من إعدادات حسابك. ولممارسة باقي حقوقك تواصل معنا عبر صفحة «تواصل معنا». وإذا كنت طالبًا في منصّة تعليمية، فتواصل أولًا مع صاحب المنصّة بصفته المسؤول عن بياناتك.',
          '',
          'قد توجد استثناءات عندما نكون ملزمين قانونًا بالاحتفاظ ببعض البيانات.',
        ),
        en: p(
          'Under the applicable laws, you have the right to:',
          '- Know what data we hold about you and obtain a copy of it.',
          '- Ask us to correct or complete inaccurate data.',
          '- Ask us to delete your data or restrict its processing.',
          '- Object to certain types of processing.',
          '- Withdraw your consent where processing is based on it.',
          '',
          'You can change much of your data directly from your account settings. To exercise your other rights, contact us through the Contact us page. If you are a student on a learning platform, contact the platform owner first, as they are responsible for your data.',
          '',
          'Exceptions may apply where we are legally required to keep certain data.',
        ),
      },
    },
    {
      title: { ar: 'القُصّر', en: 'Minors' },
      body: {
        ar: p(
          'قد يكون بعض طلاب المنصّات التعليمية دون السن القانونية. ويتحمّل صاحب المنصّة مسؤولية الحصول على موافقة وليّ الأمر عندما يكون ذلك مطلوبًا قانونًا.',
          '',
          'إذا علمت أن بيانات قاصر جُمعت دون موافقة مطلوبة، فتواصل معنا أو مع صاحب المنصّة لاتخاذ الإجراء المناسب.',
        ),
        en: p(
          "Some students on learning platforms may be under the legal age. The platform owner is responsible for obtaining a parent's or guardian's consent where the law requires it.",
          '',
          'If you learn that a minor’s data was collected without a required consent, contact us or the platform owner so that appropriate action can be taken.',
        ),
      },
    },
    {
      title: { ar: 'نقل البيانات خارج مصر', en: 'Transfers outside Egypt' },
      body: {
        ar: p(
          'قد يقع بعض مزوّدي الخدمات الذين نتعامل معهم، مثل مزوّدي الاستضافة ونماذج الذكاء الاصطناعي، خارج جمهورية مصر العربية. وفي هذه الحالة نحرص على أن يتم النقل وفق الضوابط التي يحدّدها القانون، وأن يلتزم المزوّد بحماية مناسبة للبيانات.',
        ),
        en: p(
          'Some of our service providers, such as hosting and AI model providers, may be located outside the Arab Republic of Egypt. In that case, we make sure the transfer follows the controls set by law and that the provider is committed to appropriate data protection.',
        ),
      },
    },
    {
      title: { ar: 'التحديثات', en: 'Updates' },
      body: {
        ar: p(
          'قد نحدّث سياسة الخصوصية من وقت لآخر بسبب تطوير خدماتنا أو تغيّر المتطلبات القانونية. ويظهر تاريخ آخر تحديث أعلى هذه الصفحة.',
          '',
          'وفي حال إجراء تغيير جوهري، سنسعى إلى إبلاغ المستخدمين عبر المنصّة أو البريد الإلكتروني.',
        ),
        en: p(
          'We may update this privacy policy from time to time as our services evolve or legal requirements change. The date of the last update appears at the top of this page.',
          '',
          'If we make a material change, we will try to notify users through the platform or by email.',
        ),
      },
    },
    {
      title: { ar: 'التواصل معنا', en: 'Contact us' },
      body: {
        ar: p(
          'إذا كان لديك أي سؤال عن خصوصيتك أو عن طريقة تعاملنا مع بياناتك، أو أردت ممارسة أيٍّ من حقوقك، فيسعدنا تواصلك معنا عبر صفحة «تواصل معنا»، وسيرد عليك فريقنا في أقرب وقت.',
        ),
        en: p(
          'If you have any question about your privacy or how we handle your data, or you want to exercise any of your rights, please reach us through the Contact us page and our team will reply as soon as possible.',
        ),
      },
    },
  ],
};
