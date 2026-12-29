import type { LegalPageSeed } from 'src/shared/constants';

const p = (...lines: string[]) => lines.join('\n');

export const TERMS_SEED: LegalPageSeed = {
  key: 'terms',
  title: { ar: 'شروط الاستخدام', en: 'Terms of Use' },
  headline: { ar: 'شروط استخدام أكاديمي أو إس', en: 'AcademyOS Terms of Use' },
  lead: {
    ar: 'توضّح هذه الشروط العلاقة بينك وبين أكاديمي أو إس عند استخدام المنصّة، وما لكل طرف من حقوق وما عليه من التزامات.',
    en: 'These terms explain the relationship between you and AcademyOS when you use the platform, and the rights and obligations of each party.',
  },
  sections: [
    {
      title: { ar: 'مرحبًا بك في أكاديمي أو إس', en: 'Welcome to AcademyOS' },
      body: {
        ar: p(
          'بإنشاء حساب في أكاديمي أو إس أو باستخدام أيٍّ من خدماتها، فإنك توافق على الالتزام بهذه الشروط وبسياسة الخصوصية. وإذا كنت لا توافق عليها، فيُرجى عدم استخدام المنصّة.',
          '',
          'إذا كنت تستخدم أكاديمي أو إس نيابةً عن جهة أو مؤسسة تعليمية، فإنك تقرّ بأن لديك الصلاحية لقبول هذه الشروط باسمها.',
        ),
        en: p(
          'By creating an AcademyOS account or using any of its services, you agree to be bound by these terms and by the privacy policy. If you do not agree, please do not use the platform.',
          '',
          'If you use AcademyOS on behalf of an organisation or educational institution, you confirm that you are authorised to accept these terms on its behalf.',
        ),
      },
    },
    {
      title: { ar: 'التعريفات', en: 'Definitions' },
      body: {
        ar: p(
          'يُقصد بالكلمات التالية أينما وردت في هذه الشروط المعاني الموضّحة أمامها:',
          '- أكاديمي أو إس: المنصّة والخدمات التي نقدّمها، ومنها لوحة التحكّم والقوالب و«أطلس».',
          '- صاحب المنصّة: المدرّس أو الأكاديمية الذي ينشئ منصّة تعليمية على أكاديمي أو إس.',
          '- المنصّة التعليمية: الموقع الذي ينشئه صاحب المنصّة لعرض كورساته وبيعها لطلابه.',
          '- الطالب: من يسجّل في منصّة تعليمية أو يشتري منها.',
          '- المحتوى: كل ما يرفعه صاحب المنصّة أو يكتبه، من كورسات وفيديوهات وملفات وامتحانات ونصوص وصور.',
        ),
        en: p(
          'Wherever they appear in these terms, the following words have the meanings given below:',
          '- AcademyOS: the platform and the services we provide, including the dashboard, themes and Atlas.',
          '- Platform owner: the teacher or academy that creates a learning platform on AcademyOS.',
          '- Learning platform: the website a platform owner creates to present and sell their courses to their students.',
          '- Student: anyone who registers on or buys from a learning platform.',
          '- Content: everything a platform owner uploads or writes, including courses, videos, files, exams, text and images.',
        ),
      },
    },
    {
      title: { ar: 'حسابك', en: 'Your account' },
      body: {
        ar: p(
          'أنت مسؤول عن:',
          '- تقديم بيانات صحيحة ودقيقة عند إنشاء الحساب، وتحديثها عند تغيّرها.',
          '- الحفاظ على سرية كلمة المرور ورموز التحقّق، وعدم مشاركة حسابك مع غيرك.',
          '- كل ما يتم من خلال حسابك، وما يقوم به أعضاء فريقك وفق الصلاحيات التي منحتها لهم.',
          '- إبلاغنا فورًا إذا اشتبهت في دخول غير مصرّح به إلى حسابك.',
          '',
          'قد نطلب منك توثيق بريدك الإلكتروني أو رقم هاتفك لتفعيل بعض الخدمات، مثل قبول دعوة للانضمام إلى فريق منصّة.',
        ),
        en: p(
          'You are responsible for:',
          '- Providing true and accurate information when creating your account, and updating it when it changes.',
          '- Keeping your password and verification codes confidential, and not sharing your account with others.',
          '- Everything done through your account, and what your team members do within the permissions you gave them.',
          '- Telling us immediately if you suspect unauthorised access to your account.',
          '',
          'We may ask you to verify your email address or phone number to enable certain services, such as accepting an invitation to join a platform team.',
        ),
      },
    },
    {
      title: { ar: 'منصّتك ومحتواك', en: 'Your platform and content' },
      body: {
        ar: p(
          'أنت المسؤول وحدك عن منصّتك التعليمية وكل ما تنشره فيها، ومن ذلك:',
          '- الكورسات والدروس والفيديوهات والملفات والامتحانات.',
          '- الأسعار والعروض والباقات وأكواد الخصم.',
          '- الأوصاف والنصوص والصور والشعارات.',
          '- أي وعود تقدّمها للطلاب بشأن النتائج أو الشهادات.',
          '',
          'يجب أن يكون المحتوى صحيحًا وغير مضلّل، وأن تملك الحقوق اللازمة لاستخدامه ونشره.',
          '',
          'يظل المحتوى ملكًا لك. وتمنح أكاديمي أو إس ترخيصًا محدودًا لاستضافته وعرضه ومعالجته بالقدر اللازم لتشغيل منصّتك فقط، ومن ذلك تحويل الفيديو للتشغيل المحمي، وإضافة العلامة المائية، وترجمته إذا طلبت ذلك.',
        ),
        en: p(
          'You alone are responsible for your learning platform and everything you publish on it, including:',
          '- Courses, lessons, videos, files and exams.',
          '- Prices, offers, plans and discount codes.',
          '- Descriptions, text, images and logos.',
          '- Any promises you make to students about results or certificates.',
          '',
          'Content must be accurate and not misleading, and you must hold the rights needed to use and publish it.',
          '',
          'Your content remains yours. You grant AcademyOS a limited licence to host, display and process it only as far as needed to run your platform, including converting videos for protected playback, adding the watermark, and translating it if you ask us to.',
        ),
      },
    },
    {
      title: { ar: 'المحتوى والأنشطة غير المسموح بها', en: 'Prohibited content and activities' },
      body: {
        ar: p(
          'لا يجوز استخدام أكاديمي أو إس في أيٍّ مما يلي:',
          '- نشر محتوى منسوخ أو مسرَّب من مدرّسين أو جهات أخرى دون إذن، أو أي محتوى ينتهك حقوق الملكية الفكرية.',
          '- بيع امتحانات مسرَّبة أو تقديم خدمات الغش الدراسي.',
          '- نشر محتوى غير قانوني، أو يحرّض على العنف أو الكراهية، أو محتوى إباحي، أو يسيء إلى الآخرين.',
          '- تقديم ادّعاءات كاذبة أو مضلّلة، أو الاحتيال على الطلاب بأي شكل.',
          '- رفع برمجيات ضارّة، أو محاولة اختراق المنصّة أو تعطيلها أو الوصول إلى بيانات منصّات أخرى.',
          '- التحايل على حدود الباقات أو أنظمة الحماية، أو إساءة استخدام «أطلس».',
          '- إرسال رسائل مزعجة أو استخدام بيانات الطلاب لأغراض لم يوافقوا عليها.',
          '- أي نشاط يخالف القوانين المعمول بها.',
          '',
          'قد نحدّث هذه القائمة عند الحاجة.',
        ),
        en: p(
          'You may not use AcademyOS for any of the following:',
          '- Publishing content copied or leaked from other teachers or organisations without permission, or any content that infringes intellectual property rights.',
          '- Selling leaked exams or offering academic cheating services.',
          '- Publishing content that is illegal, incites violence or hatred, is pornographic, or abuses others.',
          '- Making false or misleading claims, or defrauding students in any way.',
          '- Uploading malware, or trying to hack or disrupt the platform or access the data of other platforms.',
          '- Circumventing plan limits or protection systems, or abusing Atlas.',
          "- Sending spam or using students' data for purposes they have not agreed to.",
          '- Any activity that violates the applicable laws.',
          '',
          'We may update this list when needed.',
        ),
      },
    },
    {
      title: { ar: 'علاقتك بطلابك', en: 'Your relationship with your students' },
      body: {
        ar: p(
          'العلاقة التعليمية والتجارية قائمة بين صاحب المنصّة وطلابه مباشرةً، وأكاديمي أو إس ليست طرفًا في عمليات البيع بينهما. وبصفتك صاحب المنصّة، فأنت المسؤول عن:',
          '- تقديم الكورسات والخدمات التي باعها للطلاب كما وصفها.',
          '- تحديد سياسة الاسترداد الخاصة بمنصّتك وتطبيقها، ومراجعة إيصالات التحويل المباشر.',
          '- الرد على استفسارات طلابه وشكاواهم.',
          '- التعامل مع بيانات الطلاب وفق القوانين المعمول بها وسياسة الخصوصية، والحصول على موافقة وليّ الأمر عندما يكون ذلك مطلوبًا.',
        ),
        en: p(
          'The educational and commercial relationship exists directly between the platform owner and their students, and AcademyOS is not a party to the sales between them. As the platform owner, you are responsible for:',
          '- Delivering the courses and services you sold to students as you described them.',
          '- Setting and applying your platform’s refund policy, and reviewing direct transfer receipts.',
          "- Answering your students' questions and complaints.",
          "- Handling students' data in line with the applicable laws and the privacy policy, and obtaining a parent's or guardian's consent where required.",
        ),
      },
    },
    {
      title: { ar: 'مدفوعات الطلاب', en: 'Student payments' },
      body: {
        ar: p(
          'تصل مدفوعات الطلاب إلى صاحب المنصّة عبر بوابات الدفع التي يربطها بحسابه، مثل Paymob وStripe وPayPal، أو بالتحويل المباشر الذي يراجعه بنفسه. ولا تحتفظ أكاديمي أو إس بأموال الطلاب.',
          '',
          'يخضع استخدامك لبوابات الدفع لشروط مزوّديها ورسومهم، وأنت مسؤول عن صحة بيانات حسابك لديهم.',
        ),
        en: p(
          'Student payments reach the platform owner through the payment gateways they connect to their account, such as Paymob, Stripe and PayPal, or by direct transfer that the owner reviews. AcademyOS does not hold students’ money.',
          '',
          'Your use of payment gateways is subject to their providers’ terms and fees, and you are responsible for the accuracy of your account details with them.',
        ),
      },
    },
    {
      title: { ar: 'الاشتراك والفوترة', en: 'Subscription and billing' },
      body: {
        ar: p(
          'تبدأ كل منصّة جديدة بتجربة مجانية مدّتها ٧ أيام، تتيح كل المزايا بحدود محدّدة. وبعد انتهاء التجربة أو الاشتراك تُقفل عمليات التعديل والتسجيل والبيع في المنصّة حتى تشترك في باقة.',
          '',
          '- يُدفع الاشتراك من رصيد محفظتك في أكاديمي أو إس، ويُشحن الرصيد بالتحويل مع رفع صورة الإيصال لمراجعتها من فريقنا.',
          '- يُستخدم رصيد المحفظة داخل أكاديمي أو إس فقط، ولا يمكن سحبه نقدًا، إلا إذا ألزمنا القانون بغير ذلك.',
          '- يظهر سعر الاشتراك قبل التأكيد، وهو المبلغ الذي يُخصم فعلًا.',
          '- إذا فعّلت التجديد التلقائي يُجدَّد الاشتراك من رصيد المحفظة، ونرسل لك تذكيرًا قبل موعد التجديد بثلاثة أيام وبيوم واحد.',
          '- لكل باقة حدود، مثل عدد الكورسات والطلاب، وحصص شهرية مثل رصيد «أطلس» وتصحيح المقالي. ويمكن شراء حصص إضافية عند نفاد الحصة الشهرية.',
          '- قد نغيّر أسعار الباقات أو مزاياها مستقبلًا، ويحتفظ اشتراكك الحالي بشروطه حتى نهاية مدّته.',
          '- يُستخدم كود الخصم مرّة واحدة لكل منصّة، ووفق شروطه المعلنة.',
        ),
        en: p(
          'Every new platform starts with a 7-day free trial that includes all features within set limits. When the trial or subscription ends, editing, registration and sales on the platform are locked until you subscribe to a plan.',
          '',
          '- Subscriptions are paid from your AcademyOS wallet balance, which is topped up by transfer with a receipt image that our team reviews.',
          '- Wallet balance can be used inside AcademyOS only and cannot be withdrawn as cash, unless the law requires otherwise.',
          '- The subscription price is shown before you confirm, and it is the amount actually charged.',
          '- If you enable auto-renewal, the subscription is renewed from your wallet balance, and we remind you three days and one day before the renewal date.',
          '- Each plan has limits, such as the number of courses and students, and monthly quotas such as Atlas credits and essay grading. Extra quota can be bought when the monthly quota runs out.',
          '- We may change plan prices or features in the future; your current subscription keeps its terms until the end of its period.',
          '- A discount code can be used once per platform, according to its announced conditions.',
        ),
      },
    },
    {
      title: { ar: 'النطاقات والقوالب', en: 'Domains and themes' },
      body: {
        ar: p(
          'تحصل كل منصّة على نطاق فرعي على أكاديمي أو إس، ويمكن تغييره مرّة كل ٣٠ يومًا. ويمكن ربط نطاق خاص بك إذا كانت باقتك تتيح ذلك، وتكون أنت المسؤول عن ملكية النطاق وتجديده وإعداداته لدى مسجّل النطاقات.',
          '',
          'القوالب مرخّصة لاستخدامها في منصّتك على أكاديمي أو إس فقط، ولا يجوز نسخها أو استخدامها خارجها. وقد تظهر عبارة «مدعوم بأكاديمي أو إس» في منصّتك حسب باقتك.',
          '',
          'يظهر تقييمك للقوالب للآخرين باسم منصّتك.',
        ),
        en: p(
          'Every platform gets a subdomain on AcademyOS, which can be changed once every 30 days. You can connect your own domain if your plan allows it, and you are responsible for owning, renewing and configuring the domain with your registrar.',
          '',
          'Themes are licensed for use on your AcademyOS platform only, and may not be copied or used outside it. A “Powered by AcademyOS” notice may appear on your platform depending on your plan.',
          '',
          'Your reviews of themes are shown to others under your platform’s name.',
        ),
      },
    },
    {
      title: { ar: 'خدمات الذكاء الاصطناعي', en: 'AI services' },
      body: {
        ar: p(
          'تتضمّن أكاديمي أو إس خدمات تعتمد على الذكاء الاصطناعي، مثل «أطلس» والتحليل الأسبوعي للمنصّة وتصحيح أسئلة المقال ومسوّدات الترجمة.',
          '',
          '- قد تحتوي نتائج الذكاء الاصطناعي على أخطاء، لذلك يجب مراجعتها قبل الاعتماد عليها أو نشرها.',
          '- تبقى للمدرّس مراجعة درجات المقال وتعديلها، وهو المسؤول عن الدرجة النهائية.',
          '- يُحتسب استخدام «أطلس» من رصيد الكريدت في باقتك.',
          '- لا تُعدّ هذه الخدمات استشارة قانونية أو مالية أو مهنية.',
          '',
          'ينفّذ «أطلس» عمليات الكتابة على منصّتك بعد تأكيدك فقط، وضمن الصلاحيات التي يملكها حسابك.',
        ),
        en: p(
          'AcademyOS includes AI-based services, such as Atlas, the weekly platform analysis, essay grading and translation drafts.',
          '',
          '- AI results may contain errors, so they must be reviewed before you rely on or publish them.',
          '- Teachers can review and change essay grades, and they are responsible for the final grade.',
          '- Atlas usage is counted against the credit balance of your plan.',
          '- These services are not legal, financial or professional advice.',
          '',
          'Atlas performs write actions on your platform only after you confirm them, and only within the permissions your account has.',
        ),
      },
    },
    {
      title: { ar: 'حماية المحتوى', en: 'Content protection' },
      body: {
        ar: p(
          'نوفّر أدوات تساعد على حماية محتواك، مثل التشغيل المحمي للفيديو، والعلامة المائية برقم هاتف الطالب، وأداة تتبّع مصدر المحتوى المسرَّب، وتحديد عدد الأجهزة المسموح بها لكل طالب.',
          '',
          'تقلّل هذه الأدوات من النسخ والتسريب وتساعد على كشفهما، لكنها لا تضمن منعهما تمامًا. ولا تتحمّل أكاديمي أو إس مسؤولية تسريب يقوم به الطلاب أو غيرهم.',
        ),
        en: p(
          "We provide tools that help protect your content, such as protected video playback, a watermark showing the student's phone number, a tool to trace the source of leaked content, and a limit on the number of devices each student may use.",
          '',
          'These tools reduce copying and leaks and help detect them, but they cannot guarantee that they are fully prevented. AcademyOS is not responsible for leaks carried out by students or others.',
        ),
      },
    },
    {
      title: { ar: 'مراجعة المحتوى وإيقاف الحساب', en: 'Content review and suspension' },
      body: {
        ar: p(
          'قد نراجع المحتوى أو المنصّات عند ورود بلاغ أو عند الاشتباه في مخالفة هذه الشروط. وقد نتخذ أيًّا من الإجراءات التالية:',
          '- مطالبتك بتصحيح المخالفة خلال مدّة مناسبة.',
          '- إخفاء المحتوى المخالف.',
          '- تعليق المنصّة أو الحساب مؤقتًا أو إيقافه.',
          '- إيقاف وصولك إلى «أطلس» عند إساءة استخدامه.',
          '',
          'في الحالات الخطيرة، مثل الاحتيال أو المحتوى غير القانوني، قد نتخذ الإجراء فورًا. وعندما يكون ذلك مناسبًا سنوضّح لك سبب الإجراء.',
        ),
        en: p(
          'We may review content or platforms when we receive a report or suspect a breach of these terms. We may take any of the following actions:',
          '- Asking you to correct the breach within a reasonable time.',
          '- Hiding the infringing content.',
          '- Temporarily suspending or terminating the platform or account.',
          '- Stopping your access to Atlas if it is abused.',
          '',
          'In serious cases, such as fraud or illegal content, we may act immediately. Where appropriate, we will explain the reason for the action.',
        ),
      },
    },
    {
      title: { ar: 'الاعتراض', en: 'Appeals' },
      body: {
        ar: p(
          'إذا اتخذنا إجراءً على منصّتك أو حسابك وترى أنه غير صحيح، يمكنك التواصل معنا عبر صفحة «تواصل معنا» وطلب مراجعة القرار.',
          '',
          'سنراجع الطلب والمعلومات المقدّمة، ونبلغك بالنتيجة.',
        ),
        en: p(
          'If we take action on your platform or account and you believe it is wrong, you can contact us through the Contact us page and ask for the decision to be reviewed.',
          '',
          'We will review the request and the information provided, and let you know the outcome.',
        ),
      },
    },
    {
      title: { ar: 'الدعم الفنّي', en: 'Technical support' },
      body: {
        ar: p(
          'نقدّم الدعم الفنّي عبر قنوات التواصل المعلنة في موقعنا. ولحلّ بعض المشكلات قد يدخل أحد أعضاء فريقنا المخوَّلين إلى لوحة تحكّم منصّتك في جلسة دعم مؤقّتة ومسجّلة، لا تتجاوز ٣٠ دقيقة، ولا تتيح تنفيذ العمليات الحسّاسة مثل المدفوعات وتغيير بيانات الدخول أو الملكية.',
        ),
        en: p(
          'We provide technical support through the contact channels listed on our website. To solve some problems, an authorised member of our team may enter your platform dashboard in a temporary, recorded support session that lasts no more than 30 minutes and does not allow sensitive actions such as payments or changing sign-in or ownership details.',
        ),
      },
    },
    {
      title: { ar: 'الملكية الفكرية', en: 'Intellectual property' },
      body: {
        ar: p(
          'جميع الحقوق المتعلّقة بأكاديمي أو إس، ومنها البرمجيات والتصميمات والقوالب والعلامة التجارية والشعار، مملوكة لأكاديمي أو إس أو للجهات المرخِّصة لها.',
          '',
          'لا يمنحك استخدام المنصّة أي حق في هذه العناصر إلا بالقدر اللازم لاستخدام الخدمة وفق هذه الشروط.',
        ),
        en: p(
          'All rights relating to AcademyOS, including its software, designs, themes, trademark and logo, belong to AcademyOS or its licensors.',
          '',
          'Using the platform does not give you any right in these elements except as needed to use the service under these terms.',
        ),
      },
    },
    {
      title: { ar: 'حدود المسؤولية', en: 'Limitation of liability' },
      body: {
        ar: p(
          'نبذل جهدًا معقولًا لتشغيل المنصّة بشكل مستقر وآمن، لكن قد تحدث أحيانًا أعطال تقنية أو توقّفات مؤقتة بسبب الصيانة أو لأسباب خارجة عن سيطرتنا.',
          '',
          'لا تتحمّل أكاديمي أو إس المسؤولية عن:',
          '- جودة الكورسات أو المحتوى الذي يقدّمه أصحاب المنصّات، أو صحة المعلومات الواردة فيه.',
          '- الاتفاقات أو النزاعات بين صاحب المنصّة وطلابه.',
          '- خدمات الجهات الخارجية، مثل بوابات الدفع ومسجّلي النطاقات.',
          '- الأضرار الناتجة عن استخدام المنصّة بطريقة تخالف هذه الشروط.',
          '',
          'ولا يعني استخدام أكاديمي أو إس ضمان تحقيق مبيعات أو أرباح أو عدد معيّن من الطلاب. وفي جميع الأحوال، تكون مسؤوليتنا في حدود ما يسمح به القانون.',
        ),
        en: p(
          'We make reasonable efforts to run the platform reliably and securely, but technical faults or temporary outages may occasionally occur due to maintenance or reasons beyond our control.',
          '',
          'AcademyOS is not responsible for:',
          '- The quality of the courses or content offered by platform owners, or the accuracy of the information in it.',
          '- Agreements or disputes between a platform owner and their students.',
          '- Third-party services, such as payment gateways and domain registrars.',
          '- Damage resulting from using the platform in breach of these terms.',
          '',
          'Using AcademyOS does not guarantee any sales, profits or number of students. In all cases, our liability is limited to the extent permitted by law.',
        ),
      },
    },
    {
      title: { ar: 'تعديل الشروط', en: 'Changes to these terms' },
      body: {
        ar: p(
          'قد نحدّث هذه الشروط عند تطوير أكاديمي أو إس أو إضافة خدمات جديدة أو تغيّر المتطلبات القانونية. ويظهر تاريخ آخر تحديث أعلى هذه الصفحة.',
          '',
          'وفي حال إجراء تغيير جوهري، سنسعى إلى إبلاغك عبر المنصّة أو البريد الإلكتروني. واستمرارك في استخدام المنصّة بعد التحديث يعني قبولك للنسخة المحدّثة.',
        ),
        en: p(
          'We may update these terms as AcademyOS evolves, new services are added, or legal requirements change. The date of the last update appears at the top of this page.',
          '',
          'If we make a material change, we will try to notify you through the platform or by email. Continuing to use the platform after the update means you accept the updated version.',
        ),
      },
    },
    {
      title: { ar: 'القانون الواجب التطبيق', en: 'Governing law' },
      body: {
        ar: p(
          'تخضع هذه الشروط لقوانين جمهورية مصر العربية وتُفسَّر وفقًا لها، وتختص المحاكم المصرية بالنظر في أي نزاع ينشأ عنها، ما لم ينص القانون على غير ذلك.',
        ),
        en: p(
          'These terms are governed by and interpreted in accordance with the laws of the Arab Republic of Egypt, and the Egyptian courts have jurisdiction over any dispute arising from them, unless the law provides otherwise.',
        ),
      },
    },
    {
      title: { ar: 'التواصل معنا', en: 'Contact us' },
      body: {
        ar: p(
          'إذا كان لديك سؤال عن هذه الشروط أو أي استفسار أو شكوى، يسعدنا تواصلك معنا عبر صفحة «تواصل معنا»، وسيرد عليك فريقنا في أقرب وقت.',
        ),
        en: p(
          'If you have a question about these terms, or any enquiry or complaint, please reach us through the Contact us page and our team will reply as soon as possible.',
        ),
      },
    },
  ],
};
