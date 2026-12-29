export interface SeedBlock {
  type: 'paragraph' | 'heading' | 'list' | 'quote' | 'callout' | 'cta' | 'faq';
  text?: string;
  level?: 2 | 3;
  items?: string[];
  ordered?: boolean;
  tone?: 'info' | 'tip' | 'warning';
  title?: string;
  label?: string;
  href?: string;
  faq?: { q: string; a: string }[];
}

export interface SeedArticle {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  tags: string[];
  seo: { title: string; description: string };
  body: SeedBlock[];
}

export interface SeedCategory {
  slug: string;
  name: string;
  description: string;
}

export interface SeedLocale {
  author: { slug: string; name: string; title: string; bio: string };
  categories: SeedCategory[];
  articles: SeedArticle[];
}

const startCta = (title: string, text: string, label: string): SeedBlock => ({ type: 'cta', title, text, label, href: '/start' });

const AR: SeedLocale = {
  author: {
    slug: 'academyos-team',
    name: 'فريق أكاديمي أو إس',
    title: 'نبني منصّات المدرّسين والأكاديميات',
    bio: 'نكتب عمّا نتعلّمه من آلاف الدروس والطلبات والامتحانات التي تمرّ على منصّات المدرّسين كل يوم، ونشرح كيف تستفيد منه في أكاديميتك.',
  },
  categories: [
    { slug: 'دليل-البدء', name: 'دليل البدء', description: 'خطوات عملية لإطلاق أكاديميتك على الإنترنت وتجهيزها لأول طالب.' },
    { slug: 'حماية-المحتوى', name: 'حماية المحتوى', description: 'كيف تحمي كورساتك وفيديوهاتك من التسريب ومشاركة الحسابات.' },
    { slug: 'المبيعات-والتسويق', name: 'المبيعات والتسويق', description: 'استقبال المدفوعات وزيادة المبيعات والوصول لطلاب جدد.' },
    { slug: 'الامتحانات-والتعلم', name: 'الامتحانات والتعلّم', description: 'بنك الأسئلة والامتحانات الإلكترونية والتدريب اليومي ومتابعة الطلاب.' },
  ],
  articles: [
    {
      slug: 'اطلق-اكاديميتك-اونلاين-في-7-ايام',
      title: 'كيف تُطلق أكاديميتك التعليمية على الإنترنت في ٧ أيام',
      excerpt: 'خطة يومية بسيطة من إنشاء المنصّة إلى أول طالب يدفع — مع تجربة مجانية لمدة ٧ أيام بكل المزايا.',
      category: 'دليل-البدء',
      tags: ['أكاديمية أونلاين', 'منصة تعليمية', 'دليل البدء'],
      seo: {
        title: 'إطلاق أكاديمية تعليمية أونلاين في ٧ أيام — دليل عملي',
        description: 'خطوات يومية لإنشاء منصّتك التعليمية بنطاقك وتصميمك، ورفع أول كورس، واستقبال المدفوعات، وتسجيل أول طالب.',
      },
      body: [
        { type: 'paragraph', text: 'أكثر ما يؤخّر المدرّسين عن بدء أكاديميتهم على الإنترنت هو الإحساس بأن الأمر يحتاج مبرمجًا وأسابيع من الإعداد. الحقيقة أن منصّة كاملة — بموقعها وكورساتها ودفعها وحسابات طلابها — يمكن أن تكون جاهزة خلال أسبوع واحد إذا مشيت بالترتيب الصحيح.' },
        { type: 'paragraph', text: 'هذا الدليل يقسّم الأسبوع إلى خطوات يومية، وكلها تتمّ من **لوحة تحكم أكاديمي أو إس** دون كتابة سطر برمجي. وكل منصّة جديدة تبدأ بتجربة مجانية لمدة **٧ أيام** مفتوح فيها كل المزايا، وهي المدة نفسها التي يحتاجها هذا الدليل.' },
        { type: 'heading', level: 2, text: 'اليوم الأول: أنشئ المنصّة واختر اسمها ورابطها' },
        { type: 'paragraph', text: 'سجّل حسابك وأنشئ منصّتك باسم أكاديميتك، واختر لها رابطًا فرعيًّا. لا تقلق من الرابط الآن: يمكنك لاحقًا ربط نطاقك الخاص (مثل academy.com) من إعدادات المنصّة حسب باقتك.' },
        { type: 'list', items: ['اختر اسمًا قصيرًا يسهل نطقه وكتابته.', 'ارفع شعارك من مكتبة الملفات.', 'حدّد لغة المنصّة الأساسية — ويمكنك إضافة لغة ثانية (عربي أو إنجليزي) لاحقًا وترجمة المحتوى من شاشة الترجمة.'] },
        { type: 'heading', level: 2, text: 'اليوم الثاني: اختر قالبًا وعدّله بالسحب والإفلات' },
        { type: 'paragraph', text: 'من معرض القوالب اختر التصميم الأقرب لهويّتك، ثم افتحه في المحرّر المرئي. كل جزء في الصفحة قسم مستقلّ: واجهة ترحيب، كورساتك، المدرّسون، آراء الطلاب، الأسئلة الشائعة، الباقات… تضيف وتحذف وترتّب وترى النتيجة مباشرة في المعاينة.' },
        { type: 'callout', tone: 'tip', text: 'تعديلاتك تُحفظ مسوّدة ولا يراها الزوّار حتى تضغط **نشر**. جرّب بحرّية، وانشر عندما تكون راضيًا.' },
        { type: 'heading', level: 2, text: 'اليوم الثالث والرابع: ارفع كورسك الأول' },
        { type: 'paragraph', text: 'أنشئ الكورس، وقسّمه إلى أبواب ودروس. ارفع الفيديوهات والملفات، واكتب وصفًا يشرح للطالب ماذا سيتعلّم ولمن هذا الكورس. الفيديوهات تُعرض لطلابك المسجّلين فقط، وعليها علامة مائية برقم هاتف الطالب نفسه — وهذا موضوع مقالة كاملة عن حماية المحتوى.' },
        { type: 'list', ordered: true, items: ['ابدأ بدرس تعريفي مجاني يوضّح أسلوبك.', 'اجعل الدروس قصيرة ومركّزة.', 'أضف ملفات PDF للملخّصات والتمارين.', 'انشر الكورس عندما يكتمل الباب الأول على الأقل.'] },
        { type: 'heading', level: 2, text: 'اليوم الخامس: حدّد الأسعار وطرق الدفع' },
        { type: 'paragraph', text: 'أنشئ عرضًا لكل كورس، أو باقة تجمع أكثر من كورس، أو اشتراكًا يفتح كل الكورسات. ثم فعّل طرق الدفع التي يستخدمها طلابك: المحافظ الإلكترونية وإنستاباي والتحويل البنكي بإيصال تراجعه أنت، أو بوابات الدفع الإلكتروني للبطاقات حسب باقتك.' },
        { type: 'heading', level: 2, text: 'اليوم السادس: جهّز الصفحات المهمّة' },
        { type: 'list', items: ['صفحة «من نحن» تعرّف بك وبطريقتك.', 'صفحة «تواصل معنا» بأرقامك وروابط حساباتك.', 'سياسة الخصوصية والشروط من «الإعدادات ← الصفحات القانونية» — تبدأ من نموذج جاهز باسم منصّتك تعدّله ثم تنشره.'] },
        { type: 'heading', level: 2, text: 'اليوم السابع: أطلق ورحّب بأول طلابك' },
        { type: 'paragraph', text: 'شارك رابط منصّتك في مجموعاتك وصفحاتك. الطالب يسجّل ببريده دون كلمة مرور ويصله رمز دخول، ثم يشترك ويبدأ. وتابع من لوحة التحكم الطلبات والطلاب وتحليلات الزيارات من أول يوم.' },
        { type: 'quote', text: 'ابدأ بكورس واحد متقن، ثم وسّع. المنصّة تكبر معك، لا قبلك.' },
        startCta('ابدأ تجربتك المجانية اليوم', 'أنشئ منصّتك واتبع هذا الدليل خطوة بخطوة — ٧ أيام بكل المزايا.', 'ابدأ مجانًا'),
        {
          type: 'faq',
          faq: [
            { q: 'هل أحتاج خبرة برمجية؟', a: 'لا. كل شيء — من التصميم إلى الدفع — يتمّ من لوحة التحكم والمحرّر المرئي.' },
            { q: 'ماذا يحدث بعد انتهاء التجربة؟', a: 'تختار الباقة المناسبة وتشترك من صفحة الباقات. ويمكنك مراجعة الأسعار في [صفحة الأسعار](/ar/pricing).' },
            { q: 'هل يمكنني استخدام نطاقي الخاص؟', a: 'نعم، يمكن ربط نطاق خاص من إعدادات المنصّة حسب ما تتيحه باقتك.' },
          ],
        },
      ],
    },
    {
      slug: 'حماية-الكورسات-من-التسريب',
      title: 'كيف تحمي كورساتك من التسريب ومشاركة الحسابات',
      excerpt: 'العلامة المائية برقم الطالب، وحدّ الأجهزة، وتنبيهات المشاركة، وكاشف التسريب — كيف تعمل معًا لتحمي مجهودك.',
      category: 'حماية-المحتوى',
      tags: ['حماية المحتوى', 'تسريب الفيديوهات', 'مشاركة الحسابات'],
      seo: {
        title: 'حماية الكورسات من التسريب ومشاركة الحسابات',
        description: 'تعرّف على أدوات حماية الكورسات في أكاديمي أو إس: علامة مائية برقم الطالب، جهازان فقط في الوقت نفسه، تنبيهات مشاركة الحساب، وكاشف التسريب.',
      },
      body: [
        { type: 'paragraph', text: 'لا يوجد نظام في العالم يمنع شخصًا من تصوير شاشته بهاتف آخر. لذلك الحماية الحقيقية ليست «منعًا مستحيلًا»، بل **ردع ومعرفة**: أن يعرف الطالب أن أي تسريب يحمل اسمه، وأن تعرف أنت من سرّب بسرعة. هذا ما تُبنى عليه الحماية في أكاديمي أو إس.' },
        { type: 'heading', level: 2, text: '١. علامة مائية برقم هاتف الطالب' },
        { type: 'paragraph', text: 'كل فيديو وكل ملف PDF يظهر للطالب وعليه **رقم هاتفه هو**. الرقم يتنقّل على الشاشة ويظهر في مكانين متباعدين، فقصّ جزء من التسجيل لا يزيله. الطالب الذي يفكّر في تصوير الدرس ومشاركته يعرف أن رقمه سيظهر في كل لقطة.' },
        { type: 'heading', level: 2, text: '٢. جهازان فقط في الوقت نفسه' },
        { type: 'paragraph', text: 'يمكن للطالب الدخول من جهازين في الوقت نفسه — هاتفه وحاسوبه مثلًا. وعند الدخول من جهاز ثالث تُغلق أقدم جلسة تلقائيًّا. هذا يجعل مشاركة حساب واحد بين مجموعة أصدقاء أمرًا مزعجًا لهم جميعًا.' },
        { type: 'heading', level: 2, text: '٣. تنبيه مشاركة الحساب' },
        { type: 'paragraph', text: 'إذا استُخدم حساب الطالب من **٣ أجهزة مختلفة** في اليوم نفسه، أو من **مدينتين** مختلفتين، يظهر لك تنبيه في «الطلاب ← مشاركة الحسابات». التنبيه دعوة للمراجعة وليس حكمًا: أنت من يقرّر — تتجاهله، أو توقف الحساب بعد التأكّد.' },
        { type: 'callout', tone: 'info', text: 'معرفة المدينة تعتمد على وجود شبكة توزيع محتوى (CDN) أمام المنصّة. وبدونها تعمل التنبيهات بعدد الأجهزة وحده.' },
        { type: 'heading', level: 2, text: '٤. كاشف التسريب' },
        { type: 'paragraph', text: 'وجدت فيديو مسرّبًا في مجموعة على تيليجرام؟ اكتب الأرقام الظاهرة من العلامة المائية — حتى لو جزءًا منها — في **كاشف التسريب**، فيبحث في طلابك ويعرض الحساب المطابق مع أجهزته وجلساته وآخر الفيديوهات التي شاهدها. وإذا اختلف رقم واحد بسبب جودة الصورة، يقترح لك الأرقام القريبة أيضًا.' },
        { type: 'heading', level: 2, text: '٥. الفيديوهات لا تُفتح خارج المنصّة' },
        { type: 'paragraph', text: 'الفيديو لا يُعرض إلا لطالب مسجّل يحق له الدرس، عبر رابط تشغيل مؤقّت. نسخ رابط الفيديو وإرساله لشخص آخر لا يفتح الدرس.' },
        { type: 'heading', level: 2, text: 'كيف تتعامل مع حالة تسريب؟' },
        { type: 'list', ordered: true, items: ['خذ لقطة من الفيديو المسرّب تظهر فيها العلامة المائية.', 'ابحث بالأرقام في كاشف التسريب.', 'راجع أجهزة الحساب وتنبيهات المشاركة الخاصة به.', 'أوقف الحساب من شاشة الطلاب إذا تأكّدت — والإيقاف قرارك أنت دائمًا.'] },
        { type: 'quote', text: 'الطالب الذي يعرف أن اسمه على كل لقطة يفكّر مرتين قبل أن يشارك.' },
        startCta('احمِ محتواك من اليوم الأول', 'الحماية مفعّلة تلقائيًّا على كل منصّة جديدة — لا تحتاج أي إعداد.', 'ابدأ مجانًا'),
        {
          type: 'faq',
          faq: [
            { q: 'هل يمكن إيقاف العلامة المائية؟', a: 'العلامة المائية جزء من حماية كل فيديو وملف PDF، وهي ما يجعل كاشف التسريب ممكنًا.' },
            { q: 'هل يُوقف الحساب تلقائيًّا عند التنبيه؟', a: 'لا. التنبيه للمراجعة فقط، وإيقاف الطالب قرار المدرّس من شاشة الطلاب.' },
            { q: 'هل كاشف التسريب متاح في كل الباقات؟', a: 'كاشف التسريب من مزايا الباقات — راجع [صفحة الأسعار](/ar/pricing) لمعرفة ما تتضمّنه كل باقة.' },
          ],
        },
      ],
    },
    {
      slug: 'استقبال-مدفوعات-الطلاب-في-مصر',
      title: 'كيف تستقبل مدفوعات الطلاب في مصر: المحافظ وإنستاباي والبطاقات',
      excerpt: 'أكثر طرق الدفع استخدامًا بين الطلاب، وكيف تراجع التحويلات بسرعة، ومتى تحتاج بوابة دفع إلكتروني.',
      category: 'المبيعات-والتسويق',
      tags: ['طرق الدفع', 'فودافون كاش', 'إنستاباي', 'بوابة دفع'],
      seo: {
        title: 'استقبال مدفوعات الطلاب في مصر — محافظ إلكترونية وإنستاباي وبطاقات',
        description: 'دليل لاختيار طرق الدفع المناسبة لطلابك في مصر: المحافظ الإلكترونية وإنستاباي والتحويل البنكي ومراجعة الإيصالات، وبوابات الدفع بالبطاقة.',
      },
      body: [
        { type: 'paragraph', text: 'كثير من الطلاب — خصوصًا في المرحلة الثانوية — لا يملكون بطاقات بنكية. لذلك المنصّة التي تقبل البطاقات فقط تخسر جزءًا كبيرًا من مبيعاتها. الحلّ أن تقدّم للطالب الطريقة التي يستخدمها فعلًا، وأن تكون مراجعة الدفع سهلة عليك.' },
        { type: 'heading', level: 2, text: 'الطرق اليدوية: محافظ وإنستاباي وتحويل بنكي' },
        { type: 'paragraph', text: 'تضيف أرقام محفظتك الإلكترونية (مثل فودافون كاش) أو عنوان إنستاباي أو بيانات حسابك البنكي، فتظهر للطالب في صفحة الدفع. يحوّل الطالب المبلغ، ثم يرفع **صورة الإيصال** ورقم التحويل من صفحة طلبه.' },
        { type: 'list', items: ['يظهر الطلب عندك في «المبيعات ← المراجعة» بالإيصال والمبلغ وكود الطلب.', 'تقبل الطلب فيُفتح الكورس للطالب فورًا، أو ترفضه بسبب يصل للطالب.', 'يمكنك منح عضو في فريقك صلاحية مراجعة التحويلات فقط، دون أن يرى مفاتيح الدفع أو إعداداتها.'] },
        { type: 'callout', tone: 'tip', text: 'اطلب من الطالب كتابة **كود الطلب** في ملاحظة التحويل — يجعل مطابقة التحويلات في كشف حسابك أسرع بكثير.' },
        { type: 'heading', level: 2, text: 'الدفع الإلكتروني: بطاقات ومحافظ عبر بوابة' },
        { type: 'paragraph', text: 'إذا كبر عدد طلابك، تصبح مراجعة كل إيصال بيدك عبئًا. هنا تأتي بوابات الدفع الإلكتروني (Paymob وStripe وPayPal): الطالب يدفع ببطاقته أو بالمحفظة عبر البوابة، ويُفتح له الكورس تلقائيًّا بمجرّد تأكيد الدفع — دون أي مراجعة منك.' },
        { type: 'paragraph', text: 'وتتاح بوابات الدفع الآلية حسب باقتك. ويمكنك تفعيل أكثر من طريقة في الوقت نفسه: بوابة للبطاقات بجانب المحافظ والتحويل.' },
        { type: 'heading', level: 2, text: 'كيف تقلّل الطلبات التي لا تكتمل؟' },
        { type: 'list', items: ['فعّل **التذكير التلقائي** للطلبات التي لم تُدفع: يصل الطالب بريد واحد بعد ساعة من إنشاء الطلب.', 'راجع شاشة «المبيعات ← طلبات لم تكتمل» وتواصل مع المهتمّين.', 'قدّم الكوبونات والحجز المبكّر بحكمة — هذا موضوع مقالة عن زيادة المبيعات.'] },
        { type: 'heading', level: 2, text: 'الاسترداد' },
        { type: 'paragraph', text: 'إذا احتجت إلى ردّ مبلغ لطالب، فالاسترداد من صفحة الطلب يُلغي وصوله للكورس تلقائيًّا، فلا يبقى طالب استردّ ماله وما زال يشاهد المحتوى.' },
        startCta('ابدأ البيع خلال دقائق', 'أضف رقم محفظتك أو عنوان إنستاباي وابدأ استقبال الطلبات اليوم.', 'أنشئ منصّتك'),
        {
          type: 'faq',
          faq: [
            { q: 'هل تحصل أكاديمي أو إس على نسبة من مبيعاتي؟', a: 'المدفوعات اليدوية تصل مباشرة إلى محفظتك أو حسابك، وبوابات الدفع الإلكتروني تعمل بحسابك أنت لدى البوابة.' },
            { q: 'هل يمكن أن يدفع الطالب على أقساط؟', a: 'يمكنك إنشاء عروض بمدّة اشتراك محدّدة (شهري مثلًا) بدل الشراء مرة واحدة.' },
          ],
        },
      ],
    },
    {
      slug: 'من-شيت-اكسل-الى-امتحان-الكتروني',
      title: 'من شيت إكسل إلى امتحان إلكتروني بنماذج متعددة',
      excerpt: 'كيف تبني بنك أسئلتك مرة واحدة، وتولّد امتحانات بنماذج مختلفة، وتصحّح الاختياري تلقائيًّا والمقالي بالذكاء الاصطناعي.',
      category: 'الامتحانات-والتعلم',
      tags: ['بنك الأسئلة', 'امتحانات أونلاين', 'تصحيح تلقائي'],
      seo: {
        title: 'بنك الأسئلة والامتحانات الإلكترونية بنماذج متعددة',
        description: 'استورد أسئلتك من شيت إكسل، وولّد حتى ١٠ نماذج متكافئة للامتحان، وصحّح الأسئلة الموضوعية تلقائيًّا والمقالية بالذكاء الاصطناعي بمراجعتك.',
      },
      body: [
        { type: 'paragraph', text: 'أصعب ما في الامتحانات الإلكترونية ليس إنشاءها، بل الغشّ وتصحيح المقالي وإعادة كتابة الأسئلة كل مرة. الفكرة التي تحلّ الثلاثة: **بنك أسئلة** تبنيه مرة واحدة، ثم تُولَّد منه الامتحانات.' },
        { type: 'heading', level: 2, text: 'الخطوة الأولى: استورد أسئلتك من إكسل' },
        { type: 'paragraph', text: 'حمّل قالب الأسئلة الجاهز من صفحة البنك، واملأه بأسئلتك: اختيار من متعدّد، وصح وخطأ، ومقالي — مع المستوى والوسوم ونقاط التصحيح للمقالي. ثم ارفع الملف. يفحص النظام الشيت كاملًا ويعرض لك معاينة قبل الإضافة.' },
        { type: 'callout', tone: 'warning', text: 'الاستيراد **الكل أو لا شيء**: إذا وُجد صف به خطأ لا يُضاف أي سؤال حتى تصحّحه، فلا يبقى بنكك نصف مكتمل. والأسئلة المكرّرة تُتخطّى تلقائيًّا. ويقبل الملف حتى ٢٠٠٠ صف.' },
        { type: 'heading', level: 2, text: 'الخطوة الثانية: ولّد الامتحان بنماذج مختلفة' },
        { type: 'paragraph', text: 'اختر عدد الأسئلة من كل نوع ومستوى صعوبة، فيولّد النظام حتى **١٠ نماذج** مختلفة للامتحان نفسه. كل النماذج بعدد الأسئلة نفسه وتوزيع الصعوبة نفسه — فلا يحصل طالب على نموذج أسهل — لكن بأسئلة مختلفة من بنكك، فنقل الإجابات بين الطلاب يصبح بلا جدوى.' },
        { type: 'paragraph', text: 'وكل نموذج نسخة ثابتة من الأسئلة لحظة التوليد: تعديلك على البنك لاحقًا لا يغيّر امتحانًا انتهى أو جارٍ.' },
        { type: 'heading', level: 2, text: 'الخطوة الثالثة: التصحيح' },
        { type: 'list', items: ['**الاختيار من متعدّد وصح وخطأ**: تصحيح فوري بالكود.', '**المقالي**: يقترح الذكاء الاصطناعي حالة كل نقطة تصحيح، والدرجة تُحسب من نقاطك أنت. وما لم يستطع النموذج قراءته يبقى لك لتصحّحه بيدك — ولا يُعطى صفرًا.', 'تراجع الدرجات وتعدّلها، ثم **تعلن النتيجة** عندما تريد.'] },
        { type: 'heading', level: 2, text: 'الوقت وقت السيرفر' },
        { type: 'paragraph', text: 'وقت الامتحان يُحسب على الخادم وليس على جهاز الطالب، فتغيير ساعة الهاتف لا يمنح دقيقة إضافية. وإذا انتهى الوقت يُسلَّم الامتحان تلقائيًّا. وبعد النشر يمكنك تمديد الوقت أو إلغاء سؤال تبيّن أنه خاطئ.' },
        { type: 'heading', level: 2, text: 'والإجابات الصحيحة؟' },
        { type: 'paragraph', text: 'لا تظهر الإجابات الصحيحة للطالب قبل إعلان النتيجة، ولا يصل إليها من أي مسار في المنصّة. والنتيجة غير المعلنة لا تكشف له إن كان أخطأ أو أصاب.' },
        startCta('جرّب بنك الأسئلة على كورسك', 'استورد شيت أسئلتك وولّد أول امتحان خلال التجربة المجانية.', 'ابدأ مجانًا'),
        {
          type: 'faq',
          faq: [
            { q: 'هل أحتاج إلى كتابة الأسئلة من جديد؟', a: 'لا. إذا كانت أسئلتك في إكسل، انقلها إلى القالب وارفعها مرة واحدة.' },
            { q: 'هل التصحيح بالذكاء الاصطناعي نهائي؟', a: 'لا. هو اقتراح تراجعه وتعدّله قبل إعلان النتيجة، والدرجة تُحسب دائمًا من نقاط التصحيح التي كتبتها.' },
          ],
        },
      ],
    },
    {
      slug: 'طرق-لزيادة-مبيعات-الكورسات',
      title: '٨ طرق عملية لزيادة مبيعات كورساتك',
      excerpt: 'من الحجز المبكّر والكوبونات إلى الباقات وتذكير الطلبات غير المكتملة والمدوّنة — أدوات تزيد مبيعاتك دون إعلانات إضافية.',
      category: 'المبيعات-والتسويق',
      tags: ['زيادة المبيعات', 'كوبونات', 'تسويق الكورسات'],
      seo: {
        title: '٨ طرق عملية لزيادة مبيعات الكورسات أونلاين',
        description: 'استراتيجيات مجرّبة لزيادة مبيعات كورساتك: الحجز المبكّر، الكوبونات، الباقات، تذكير الطلبات غير المكتملة، الآراء، الدروس المجانية، والمدوّنة.',
      },
      body: [
        { type: 'paragraph', text: 'قبل أن تزيد ميزانية الإعلانات، تأكّد أنك تستفيد من كل زائر يصل بالفعل إلى منصّتك. هذه ثماني أدوات موجودة في لوحة التحكم، تعمل على الزوّار الحاليين.' },
        { type: 'heading', level: 2, text: '١. الحجز المبكّر بعدّاد تنازلي' },
        { type: 'paragraph', text: 'حدّد سعرًا أقلّ لفترة محدّدة على أي عرض. يظهر للزائر السعر الأصلي مشطوبًا مع عدّاد تنازلي حتى نهاية العرض، ويعود السعر تلقائيًّا عند انتهائه. والسعر يُحسب على الخادم، فلا يستفيد أحد من تغيير ساعة جهازه.' },
        { type: 'heading', level: 2, text: '٢. كوبونات خصم ذكية' },
        { type: 'paragraph', text: 'أنشئ كوبونًا بنسبة (حتى ٩٥٪) أو بمبلغ ثابت، على عروض محدّدة أو على الكل، بعدد استخدامات وتاريخ انتهاء. كل طالب يستخدم الكوبون مرة واحدة، وترى بجانب كل كوبون عدد الطلبات المدفوعة والمبيعات التي جاءت منه.' },
        { type: 'heading', level: 2, text: '٣. الباقات' },
        { type: 'paragraph', text: 'اجمع أكثر من كورس في باقة بسعر أقلّ من مجموعها، أو اعرض اشتراكًا يفتح كل الكورسات. تظهر الباقات في صفحة «الباقات» على منصّتك وفي قسم الباقات بالصفحة الرئيسية.' },
        { type: 'heading', level: 2, text: '٤. ذكّر من لم يكمل الدفع' },
        { type: 'paragraph', text: 'كثير من الطلبات تبدأ ولا تكتمل. من «المبيعات ← طلبات لم تكتمل» ترى أصحابها، ويمكنك تفعيل التذكير التلقائي ليصلهم بريد واحد بعد ساعة.' },
        { type: 'heading', level: 2, text: '٥. آراء الطلاب' },
        { type: 'paragraph', text: 'الطالب الذي أنهى درسًا على الأقل يستطيع تقييم الكورس. التقييم بالنجوم يظهر في متوسط الكورس، والتعليقات تظهر بعد موافقتك. آراء حقيقية من طلاب حقيقيين أقوى من أي إعلان.' },
        { type: 'heading', level: 2, text: '٦. درس تعريفي وفيديو تقديمي' },
        { type: 'paragraph', text: 'اجعل أول درس مجانيًّا، وأضف فيديو تعريفيًّا لصفحة الكورس. الزائر الذي جرّب أسلوبك أقرب للشراء من زائر قرأ الوصف فقط.' },
        { type: 'heading', level: 2, text: '٧. اكتب في مدوّنة منصّتك' },
        { type: 'paragraph', text: 'لكل منصّة مدوّنة خاصة بها. اكتب ملخّصات ونصائح يبحث عنها طلابك، وأضف داخل المقالة **بطاقة الكورس** بسعره الحالي وزر الاشتراك. وفي التحليلات ترى كم طلبًا جاء من كل مقالة.' },
        { type: 'heading', level: 2, text: '٨. تابع الأرقام' },
        { type: 'paragraph', text: 'من صفحة التحليلات ترى رحلة الزائر: مشاهدة الكورس، بدء التسجيل، بدء الدفع، ثم الشراء. المرحلة التي يتوقّف عندها أغلب الزوّار هي أول ما يجب إصلاحه.' },
        { type: 'callout', tone: 'tip', text: 'لا تستخدم كل الأدوات في وقت واحد. اختر أداة، وقِس أثرها أسبوعين، ثم أضف التالية.' },
        startCta('ضاعف استفادتك من كل زائر', 'كل هذه الأدوات متاحة في تجربتك المجانية.', 'ابدأ مجانًا'),
      ],
    },
    {
      slug: 'حافظ-على-تفاعل-طلابك',
      title: 'كيف تحافظ على تفاعل طلابك حتى نهاية الكورس',
      excerpt: 'التدريب اليومي، ومتابعة الطلاب المتوقّفين، وتذكير الحصص المباشرة، والشهادات، وملف الإنجاز لولي الأمر.',
      category: 'الامتحانات-والتعلم',
      tags: ['تفاعل الطلاب', 'التدريب اليومي', 'متابعة الطلاب'],
      seo: {
        title: 'كيف تحافظ على تفاعل طلابك حتى نهاية الكورس أونلاين',
        description: 'أدوات عملية لرفع نسبة إكمال الكورسات: تدريب يومي بالتكرار المتباعد، متابعة الطلاب المتوقّفين، تذكير الحصص، الشهادات، وملف إنجاز لولي الأمر.',
      },
      body: [
        { type: 'paragraph', text: 'الطالب الذي يكمل الكورس يجدّد اشتراكه ويرشّحك لأصدقائه. والطالب الذي يتوقّف في الأسبوع الثاني ينسى أنه اشترى أصلًا. الفرق بينهما غالبًا ليس في جودة المحتوى، بل في **المتابعة**.' },
        { type: 'heading', level: 2, text: 'التدريب اليومي' },
        { type: 'paragraph', text: 'فعّل التدريب على بنوك أسئلتك، فيحصل كل طالب كل يوم على جلسة قصيرة من **٨ أسئلة**: أسئلة أخطأ فيها وحان وقت مراجعتها، ثم أسئلة جديدة من الأبواب التي يضعف فيها. يرى الطالب إجابته الصحيحة فورًا، وسلسلة أيامه المتتالية تحفّزه على العودة.' },
        { type: 'paragraph', text: 'ويمكنك تفعيل **تذكير التدريب بالبريد** مساءً للطلاب الذين بدأوا التدريب ولم يتدرّبوا اليوم، ويتوقّف التذكير تلقائيًّا بعد ٣ أيام من آخر تدريب حتى لا يصبح إزعاجًا.' },
        { type: 'heading', level: 2, text: 'من يحتاج إلى متابعة؟' },
        { type: 'paragraph', text: 'شاشة «الطلاب ← متابعة الطلاب» تعرض لك من توقّف عن المشاهدة، ومن اشترك ولم يبدأ، ومن يقترب اشتراكه من الانتهاء. ويمكنك إرسال تذكير بنصّ مناسب لكل حالة، مع فترة سماح ٣ أيام بين التذكيرات للطالب نفسه.' },
        { type: 'heading', level: 2, text: 'الحصص المباشرة في جدول واحد' },
        { type: 'paragraph', text: 'أضف حصصك المباشرة (أونلاين برابط أو حضوري بمكان)، أسبوعية أو لمرّة واحدة، لكورس أو لمجموعة. يرى الطالب «جدولي» مع امتحاناته، ويصله تذكير **قبل الحصة بساعة**، ويظهر زر الدخول قبل الموعد بربع ساعة.' },
        { type: 'heading', level: 2, text: 'الشهادات' },
        { type: 'paragraph', text: 'عندما يُنهي الطالب كل دروس الكورس يحصل على شهادة برابط يمكن التحقّق منه وطباعته. الهدف الواضح في نهاية الطريق يشجّع على إكماله.' },
        { type: 'heading', level: 2, text: 'ولي الأمر شريك' },
        { type: 'paragraph', text: 'يستطيع الطالب مشاركة **ملف إنجازه** مع ولي أمره برابط خاص: الكورسات وتقدّمه فيها، والشهادات، والنتائج المعلنة، والتدريب — دون هاتف أو بريد. والرابط مغلق افتراضيًّا، ويمكن إلغاؤه وإنشاء رابط جديد في أي وقت.' },
        { type: 'list', items: ['فعّل التدريب اليومي على بنك واحد على الأقل.', 'راجع «متابعة الطلاب» مرة أسبوعيًّا.', 'ضع حصصك في الجدول بدل رسائل المجموعات.', 'ذكّر الطلاب بالشهادة عند منتصف الكورس.'] },
        startCta('اجعل طلابك يكملون حتى النهاية', 'كل أدوات المتابعة متاحة من أول يوم في تجربتك.', 'ابدأ مجانًا'),
      ],
    },
  ],
};

const EN: SeedLocale = {
  author: {
    slug: 'academyos-team-en',
    name: 'AcademyOS Team',
    title: 'Building platforms for teachers and academies',
    bio: 'We write about what we learn from the lessons, orders and exams that run through teachers’ platforms every day — and how you can use it in your academy.',
  },
  categories: [
    { slug: 'getting-started', name: 'Getting started', description: 'Practical steps to launch your online academy and get it ready for its first student.' },
    { slug: 'content-protection', name: 'Content protection', description: 'How to protect your courses and videos from leaks and account sharing.' },
    { slug: 'sales-marketing', name: 'Sales & marketing', description: 'Collecting payments, growing sales and reaching new students.' },
    { slug: 'exams-learning', name: 'Exams & learning', description: 'Question banks, online exams, daily practice and student follow-up.' },
  ],
  articles: [
    {
      slug: 'launch-your-online-academy-in-7-days',
      title: 'How to launch your online academy in 7 days',
      excerpt: 'A simple day-by-day plan from creating your platform to your first paying student — with a 7-day free trial that includes every feature.',
      category: 'getting-started',
      tags: ['online academy', 'teaching platform', 'getting started'],
      seo: {
        title: 'Launch an online academy in 7 days — a practical guide',
        description: 'Day-by-day steps to create your teaching platform with your own domain and design, upload your first course, accept payments and enroll your first student.',
      },
      body: [
        { type: 'paragraph', text: 'What holds most teachers back from going online is the feeling that it takes a developer and weeks of setup. In reality, a complete platform — website, courses, payments and student accounts — can be ready within a week if you follow the right order.' },
        { type: 'paragraph', text: 'This guide splits the week into daily steps, all done from the **AcademyOS dashboard** without writing code. Every new platform starts with a **7-day** free trial with every feature unlocked — exactly the time this guide needs.' },
        { type: 'heading', level: 2, text: 'Day 1: Create your platform and choose its name and link' },
        { type: 'paragraph', text: 'Sign up and create your platform with your academy’s name and a subdomain. Don’t worry about the link yet: you can connect your own domain (like academy.com) later from the platform settings, depending on your plan.' },
        { type: 'list', items: ['Pick a short name that’s easy to say and spell.', 'Upload your logo to the media library.', 'Set the platform’s main language — you can add a second language (Arabic or English) later and translate your content from the translation screen.'] },
        { type: 'heading', level: 2, text: 'Day 2: Pick a theme and customize it with drag and drop' },
        { type: 'paragraph', text: 'Choose the design closest to your identity from the theme gallery and open it in the visual editor. Every part of the page is a section: hero, courses, instructors, testimonials, FAQ, plans… add, remove and reorder them while watching a live preview.' },
        { type: 'callout', tone: 'tip', text: 'Your edits are saved as a draft and visitors don’t see them until you press **Publish**. Experiment freely and publish when you’re happy.' },
        { type: 'heading', level: 2, text: 'Days 3–4: Upload your first course' },
        { type: 'paragraph', text: 'Create the course and split it into sections and lessons. Upload videos and files, and write a description that tells students what they’ll learn and who the course is for. Videos are shown only to enrolled students and carry a watermark with the student’s own phone number — a topic for a full article on content protection.' },
        { type: 'list', ordered: true, items: ['Start with a free introductory lesson that shows your style.', 'Keep lessons short and focused.', 'Add PDF files for summaries and exercises.', 'Publish once at least the first section is complete.'] },
        { type: 'heading', level: 2, text: 'Day 5: Set prices and payment methods' },
        { type: 'paragraph', text: 'Create an offer for each course, a bundle of several courses, or a subscription that unlocks every course. Then enable the payment methods your students use: e-wallets, InstaPay and bank transfer with a receipt you review, or online payment gateways for cards depending on your plan.' },
        { type: 'heading', level: 2, text: 'Day 6: Prepare the key pages' },
        { type: 'list', items: ['An “About” page that introduces you and your approach.', 'A “Contact” page with your numbers and social links.', 'A privacy policy and terms from “Settings → Legal pages” — they start from a ready template with your platform’s name that you edit and publish.'] },
        { type: 'heading', level: 2, text: 'Day 7: Launch and welcome your first students' },
        { type: 'paragraph', text: 'Share your platform link in your groups and pages. Students sign up with their email without a password and receive a login code, then enroll and start. Follow orders, students and visit analytics from your dashboard from day one.' },
        { type: 'quote', text: 'Start with one polished course, then expand. The platform grows with you, not ahead of you.' },
        startCta('Start your free trial today', 'Create your platform and follow this guide step by step — 7 days with every feature.', 'Start for free'),
        {
          type: 'faq',
          faq: [
            { q: 'Do I need coding experience?', a: 'No. Everything — from design to payments — is done from the dashboard and the visual editor.' },
            { q: 'What happens when the trial ends?', a: 'You choose a plan and subscribe from the plans page. See the [pricing page](/en/pricing) for details.' },
            { q: 'Can I use my own domain?', a: 'Yes, you can connect a custom domain from the platform settings, depending on your plan.' },
          ],
        },
      ],
    },
    {
      slug: 'protect-your-courses-from-leaks',
      title: 'How to protect your courses from leaks and account sharing',
      excerpt: 'Watermarks with the student’s number, a device limit, sharing alerts and a leak tracer — how they work together to protect your work.',
      category: 'content-protection',
      tags: ['content protection', 'video leaks', 'account sharing'],
      seo: {
        title: 'Protect your online courses from leaks and account sharing',
        description: 'AcademyOS’s course protection tools: a watermark with the student’s phone number, two devices at a time, account-sharing alerts and a leak tracer.',
      },
      body: [
        { type: 'paragraph', text: 'No system in the world can stop someone from filming their screen with another phone. So real protection isn’t an impossible “block” — it’s **deterrence and knowledge**: the student knows any leak carries their identity, and you can find who leaked quickly. That’s what AcademyOS’s protection is built on.' },
        { type: 'heading', level: 2, text: '1. A watermark with the student’s phone number' },
        { type: 'paragraph', text: 'Every video and PDF shows the student **their own phone number**. It moves around the screen and appears in two distant spots, so cropping part of a recording doesn’t remove it. A student thinking of recording and sharing a lesson knows their number will be in every frame.' },
        { type: 'heading', level: 2, text: '2. Only two devices at a time' },
        { type: 'paragraph', text: 'A student can be signed in on two devices at once — say, a phone and a laptop. Signing in on a third device automatically closes the oldest session. That makes sharing one account among a group of friends frustrating for all of them.' },
        { type: 'heading', level: 2, text: '3. Account-sharing alerts' },
        { type: 'paragraph', text: 'If a student’s account is used from **3 different devices** in one day, or from **two different cities**, you get an alert under “Students → Account sharing”. The alert is a prompt to review, not a verdict: you decide — dismiss it, or suspend the account once you’re sure.' },
        { type: 'callout', tone: 'info', text: 'City detection relies on a content delivery network (CDN) in front of the platform. Without one, alerts work on device count alone.' },
        { type: 'heading', level: 2, text: '4. The leak tracer' },
        { type: 'paragraph', text: 'Found a leaked video in a Telegram group? Type the digits visible in the watermark — even part of them — into the **leak tracer**, and it searches your students and shows the matching account with its devices, sessions and the last videos it watched. If one digit is off because of image quality, it suggests close matches too.' },
        { type: 'heading', level: 2, text: '5. Videos don’t open outside the platform' },
        { type: 'paragraph', text: 'A video plays only for an enrolled student entitled to the lesson, through a temporary playback link. Copying the video link and sending it to someone else doesn’t open the lesson.' },
        { type: 'heading', level: 2, text: 'How to handle a leak' },
        { type: 'list', ordered: true, items: ['Take a screenshot of the leaked video where the watermark is visible.', 'Search the digits in the leak tracer.', 'Review the account’s devices and sharing alerts.', 'Suspend the account from the students screen once you’re sure — suspension is always your decision.'] },
        { type: 'quote', text: 'A student who knows their name is on every frame thinks twice before sharing.' },
        startCta('Protect your content from day one', 'Protection is on automatically for every new platform — no setup needed.', 'Start for free'),
        {
          type: 'faq',
          faq: [
            { q: 'Can I turn the watermark off?', a: 'The watermark is part of protecting every video and PDF, and it’s what makes the leak tracer possible.' },
            { q: 'Are accounts suspended automatically after an alert?', a: 'No. Alerts are for review only; suspending a student is the teacher’s decision from the students screen.' },
            { q: 'Is the leak tracer available on every plan?', a: 'The leak tracer is a plan feature — see the [pricing page](/en/pricing) for what each plan includes.' },
          ],
        },
      ],
    },
    {
      slug: 'accept-student-payments-in-egypt',
      title: 'How to accept student payments in Egypt: e-wallets, InstaPay and cards',
      excerpt: 'The payment methods students actually use, how to review transfers quickly, and when you need an online payment gateway.',
      category: 'sales-marketing',
      tags: ['payment methods', 'Vodafone Cash', 'InstaPay', 'payment gateway'],
      seo: {
        title: 'Accept student payments in Egypt — e-wallets, InstaPay and cards',
        description: 'A guide to choosing payment methods for your students in Egypt: e-wallets, InstaPay, bank transfer with receipt review, and card payment gateways.',
      },
      body: [
        { type: 'paragraph', text: 'Many students — especially in secondary school — don’t have bank cards. A platform that only accepts cards loses a big share of its sales. The fix is to offer students the method they actually use, and to make reviewing payments easy for you.' },
        { type: 'heading', level: 2, text: 'Manual methods: e-wallets, InstaPay and bank transfer' },
        { type: 'paragraph', text: 'Add your e-wallet numbers (like Vodafone Cash), your InstaPay address or your bank details, and they appear on the checkout page. The student transfers the amount, then uploads a **photo of the receipt** and the transfer number from their order page.' },
        { type: 'list', items: ['The order appears under “Sales → Review” with the receipt, amount and order code.', 'Approve it and the course opens for the student immediately, or reject it with a reason the student receives.', 'You can give a team member permission to review transfers only, without seeing payment keys or settings.'] },
        { type: 'callout', tone: 'tip', text: 'Ask students to write the **order code** in the transfer note — it makes matching transfers against your statement much faster.' },
        { type: 'heading', level: 2, text: 'Online payments: cards and wallets through a gateway' },
        { type: 'paragraph', text: 'As your students grow, reviewing every receipt by hand becomes a burden. That’s where online payment gateways come in (Paymob, Stripe and PayPal): the student pays by card or wallet through the gateway, and the course opens automatically once the payment is confirmed — with no review from you.' },
        { type: 'paragraph', text: 'Automatic payment gateways are available depending on your plan, and you can enable several methods at once: a card gateway alongside wallets and transfers.' },
        { type: 'heading', level: 2, text: 'How to reduce orders that never complete' },
        { type: 'list', items: ['Turn on **automatic reminders** for unpaid orders: the student gets one email an hour after the order is created.', 'Check the “Sales → Unfinished orders” screen and reach out to interested students.', 'Use coupons and early-bird pricing wisely — the subject of an article on growing sales.'] },
        { type: 'heading', level: 2, text: 'Refunds' },
        { type: 'paragraph', text: 'If you need to refund a student, refunding from the order page revokes their course access automatically, so no one keeps watching after getting their money back.' },
        startCta('Start selling in minutes', 'Add your wallet number or InstaPay address and start receiving orders today.', 'Create your platform'),
        {
          type: 'faq',
          faq: [
            { q: 'Does AcademyOS take a cut of my sales?', a: 'Manual payments go straight to your wallet or account, and online gateways run on your own account with the gateway.' },
            { q: 'Can students pay monthly?', a: 'You can create offers with a fixed subscription period (monthly, for example) instead of a one-time purchase.' },
          ],
        },
      ],
    },
    {
      slug: 'from-excel-sheet-to-online-exam',
      title: 'From an Excel sheet to an online exam with multiple versions',
      excerpt: 'Build your question bank once, generate exams in several versions, grade objective questions automatically and essays with AI.',
      category: 'exams-learning',
      tags: ['question bank', 'online exams', 'auto grading'],
      seo: {
        title: 'Question bank and online exams with multiple versions',
        description: 'Import your questions from Excel, generate up to 10 different exam versions, grade objective questions automatically and essays with AI under your review.',
      },
      body: [
        { type: 'paragraph', text: 'The hard part of online exams isn’t creating them — it’s cheating, grading essays and rewriting questions every time. The idea that solves all three: a **question bank** you build once, then generate exams from.' },
        { type: 'heading', level: 2, text: 'Step 1: Import your questions from Excel' },
        { type: 'paragraph', text: 'Download the ready question template from the bank page and fill it in: multiple choice, true/false and essay — with difficulty, tags and grading points for essays. Upload the file and the whole sheet is checked, with a preview before anything is added.' },
        { type: 'callout', tone: 'warning', text: 'Importing is **all or nothing**: if any row has an error, no question is added until you fix it, so your bank is never half-imported. Duplicates are skipped automatically. A file can hold up to 2,000 rows.' },
        { type: 'heading', level: 2, text: 'Step 2: Generate the exam in several versions' },
        { type: 'paragraph', text: 'Choose how many questions of each type and difficulty to draw, and up to **10 versions** of the same exam are generated. Every version has the same number of questions and the same difficulty mix — no student gets an easier one — but different questions from your bank, so copying answers between students is pointless.' },
        { type: 'paragraph', text: 'Each version is a fixed snapshot of the questions at generation time: later edits to the bank don’t change an exam that’s finished or running.' },
        { type: 'heading', level: 2, text: 'Step 3: Grading' },
        { type: 'list', items: ['**Multiple choice and true/false**: graded instantly by code.', '**Essays**: AI suggests the status of each grading point, and the score is computed from your points. Anything the model can’t read stays with you to grade by hand — it never gets a zero.', 'Review and adjust grades, then **announce the results** when you’re ready.'] },
        { type: 'heading', level: 2, text: 'Time is server time' },
        { type: 'paragraph', text: 'Exam time is tracked on the server, not the student’s device, so changing the phone clock buys no extra minute. When time runs out, the exam is submitted automatically. After publishing, you can extend the time or cancel a question that turned out to be wrong.' },
        { type: 'heading', level: 2, text: 'And the correct answers?' },
        { type: 'paragraph', text: 'Correct answers aren’t shown to students before results are announced, and no path on the platform exposes them. An unannounced result doesn’t reveal whether they got something right or wrong.' },
        startCta('Try the question bank on your course', 'Import your question sheet and generate your first exam during the free trial.', 'Start for free'),
        {
          type: 'faq',
          faq: [
            { q: 'Do I need to rewrite my questions?', a: 'No. If your questions are in Excel, move them into the template and upload them once.' },
            { q: 'Is AI grading final?', a: 'No. It’s a suggestion you review and adjust before announcing results, and the score is always computed from the grading points you wrote.' },
          ],
        },
      ],
    },
    {
      slug: 'ways-to-increase-course-sales',
      title: '8 practical ways to increase your course sales',
      excerpt: 'From early-bird pricing and coupons to bundles, reminders for incomplete orders and your blog — tools that grow sales without extra ads.',
      category: 'sales-marketing',
      tags: ['course sales', 'coupons', 'course marketing'],
      seo: {
        title: '8 practical ways to increase online course sales',
        description: 'Proven ways to grow course sales: early-bird pricing, coupons, bundles, reminders for incomplete orders, reviews, free lessons and blogging.',
      },
      body: [
        { type: 'paragraph', text: 'Before raising your ad budget, make sure you get the most out of every visitor who already reaches your platform. Here are eight tools from your dashboard that work on the visitors you have.' },
        { type: 'heading', level: 2, text: '1. Early-bird pricing with a countdown' },
        { type: 'paragraph', text: 'Set a lower price for a limited time on any offer. Visitors see the original price struck through with a countdown to the end, and the price reverts automatically when it ends. Prices are computed on the server, so no one benefits from changing their device clock.' },
        { type: 'heading', level: 2, text: '2. Smart discount coupons' },
        { type: 'paragraph', text: 'Create a percentage coupon (up to 95%) or a fixed amount, for specific offers or all of them, with a usage limit and an expiry date. Each student can use a coupon once, and next to every coupon you see the paid orders and sales it brought in.' },
        { type: 'heading', level: 2, text: '3. Bundles' },
        { type: 'paragraph', text: 'Group several courses in a bundle priced below their total, or offer a subscription to every course. Bundles appear on your platform’s “Plans” page and in the plans section on the home page.' },
        { type: 'heading', level: 2, text: '4. Remind those who didn’t finish paying' },
        { type: 'paragraph', text: 'Many orders start and never complete. Under “Sales → Unfinished orders” you see who started, and you can enable automatic reminders so they get one email an hour later.' },
        { type: 'heading', level: 2, text: '5. Student reviews' },
        { type: 'paragraph', text: 'A student who has finished at least one lesson can rate the course. Star ratings count toward the course average, and comments appear after your approval. Real reviews from real students beat any ad.' },
        { type: 'heading', level: 2, text: '6. A free lesson and an intro video' },
        { type: 'paragraph', text: 'Make your first lesson free and add an intro video to the course page. A visitor who tried your teaching style is closer to buying than one who only read the description.' },
        { type: 'heading', level: 2, text: '7. Write on your platform’s blog' },
        { type: 'paragraph', text: 'Every platform has its own blog. Write summaries and tips your students search for, and add a **course card** inside the article with its current price and an enroll button. Analytics show how many orders came from each article.' },
        { type: 'heading', level: 2, text: '8. Watch the numbers' },
        { type: 'paragraph', text: 'Your analytics page shows the visitor journey: viewing a course, starting sign-up, starting checkout, then buying. The step where most visitors stop is the first thing to fix.' },
        { type: 'callout', tone: 'tip', text: 'Don’t use every tool at once. Pick one, measure its effect for two weeks, then add the next.' },
        startCta('Get more from every visitor', 'All of these tools are available in your free trial.', 'Start for free'),
      ],
    },
    {
      slug: 'keep-students-engaged',
      title: 'How to keep your students engaged until the end of the course',
      excerpt: 'Daily practice, following up with inactive students, live-session reminders, certificates and a progress profile for parents.',
      category: 'exams-learning',
      tags: ['student engagement', 'daily practice', 'student follow-up'],
      seo: {
        title: 'How to keep online students engaged until the end of the course',
        description: 'Practical tools to raise course completion: spaced-repetition daily practice, following up with inactive students, session reminders, certificates and a parent progress profile.',
      },
      body: [
        { type: 'paragraph', text: 'A student who finishes the course renews and recommends you to friends. A student who stops in week two forgets they ever bought it. The difference is rarely the content — it’s **follow-up**.' },
        { type: 'heading', level: 2, text: 'Daily practice' },
        { type: 'paragraph', text: 'Enable practice on your question banks and every student gets a short daily session of **8 questions**: ones they got wrong that are due for review, then new questions from the topics they’re weakest in. Students see the correct answer immediately, and their day streak brings them back.' },
        { type: 'paragraph', text: 'You can also turn on **practice reminder emails** in the evening for students who started practicing but haven’t practiced today; reminders stop automatically 3 days after the last practice so they never become spam.' },
        { type: 'heading', level: 2, text: 'Who needs a follow-up?' },
        { type: 'paragraph', text: 'The “Students → Follow-up” screen shows who stopped watching, who enrolled but never started, and whose subscription is about to end. You can send a reminder with wording that fits each case, with a 3-day cooldown between reminders to the same student.' },
        { type: 'heading', level: 2, text: 'Live sessions in one schedule' },
        { type: 'paragraph', text: 'Add your live sessions (online with a link or in person with a place), weekly or one-off, for a course or a group. Students see “My schedule” alongside their exams, get a reminder **one hour before** each session, and the join button appears fifteen minutes before it starts.' },
        { type: 'heading', level: 2, text: 'Certificates' },
        { type: 'paragraph', text: 'When a student completes every lesson in a course, they get a certificate with a link that can be verified and printed. A clear goal at the end of the road makes finishing more likely.' },
        { type: 'heading', level: 2, text: 'Parents are partners' },
        { type: 'paragraph', text: 'Students can share their **progress profile** with a parent through a private link: courses and progress, certificates, announced results and practice — with no phone or email. The link is off by default and can be revoked and regenerated anytime.' },
        { type: 'list', items: ['Enable daily practice on at least one bank.', 'Check “Follow-up” once a week.', 'Put your sessions in the schedule instead of group messages.', 'Remind students about the certificate halfway through the course.'] },
        startCta('Help your students finish strong', 'Every follow-up tool is available from day one of your trial.', 'Start for free'),
      ],
    },
  ],
};

export const SITE_BLOG_SEED: Record<'ar' | 'en', SeedLocale> = { ar: AR, en: EN };
