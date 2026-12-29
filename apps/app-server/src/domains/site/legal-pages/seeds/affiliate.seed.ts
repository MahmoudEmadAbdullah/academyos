import type { LegalPageSeed } from 'src/shared/constants';

const p = (...lines: string[]) => lines.join('\n');

export const AFFILIATE_SEED: LegalPageSeed = {
  key: 'affiliate',
  title: { ar: 'شروط برنامج التسويق بالعمولة', en: 'Affiliate Program Terms' },
  headline: { ar: 'شروط برنامج التسويق بالعمولة', en: 'AcademyOS Affiliate Program Terms' },
  lead: {
    ar: 'توضّح هذه الشروط كيف تكسب عمولة عندما يشترك في أكاديمي أو إس من جاء عن طريقك، ومتى تُتاح، وكيف تسحبها.',
    en: 'These terms explain how you earn a commission when someone you refer subscribes to AcademyOS, when it becomes available, and how to withdraw it.',
  },
  sections: [
    {
      title: { ar: 'الانضمام', en: 'Joining' },
      body: {
        ar: p(
          'يمكن لأي صاحب حساب في أكاديمي أو إس الانضمام إلى البرنامج بعد مرور يوم على إنشاء حسابه، بشرط أن يكون بريده الإلكتروني أو رقم هاتفه موثَّقًا. ويُعدّ الانضمام موافقة على هذه الشروط.',
          '',
          'إذا حدّثنا هذه الشروط، فستُطلب منك الموافقة على النسخة الجديدة قبل إنشاء أكواد جديدة أو طلب سحب.',
        ),
        en: p(
          'Any AcademyOS account holder can join the program one day after creating their account, provided their email address or phone number is verified. Joining means you accept these terms.',
          '',
          'If we update these terms, you will be asked to accept the new version before creating new codes or requesting a payout.',
        ),
      },
    },
    {
      title: { ar: 'رابطك وأكوادك', en: 'Your link and codes' },
      body: {
        ar: p(
          'تحصل عند الانضمام على كود إحالة، ويمكنك إضافة أكواد أخرى حتى خمسة أكواد لتفرّق بين قنواتك. يتكوّن الكود من ٤ إلى ١٦ حرفًا إنجليزيًا أو رقمًا، ولا يجوز أن يتضمّن اسم أكاديمي أو إس أو يوحي بأنه كود رسمي.',
          '',
          'يُنسب إليك المستخدم الجديد إذا أنشأ حسابه عن طريق رابطك خلال ٣٠ يومًا من فتحه، أو كتب كودك عند التسجيل. إذا فتح أكثر من رابط، يُحتسب آخر رابط فتحه.',
          '',
          'تُنسب الإحالة عند إنشاء الحساب فقط، ومرّة واحدة لا تتغيّر. ولا يُنسب إليك حساب كان موجودًا من قبل.',
        ),
        en: p(
          'When you join you get a referral code, and you can add more codes, up to five, to tell your channels apart. A code is 4 to 16 English letters or digits, and it may not contain the AcademyOS name or suggest that it is an official code.',
          '',
          'A new user is attributed to you if they create their account through your link within 30 days of opening it, or enter your code when signing up. If they open more than one link, the last one counts.',
          '',
          'Attribution happens only when the account is created, once, and does not change. An account that already existed is never attributed to you.',
        ),
      },
    },
    {
      title: { ar: 'العمولة', en: 'Commission' },
      body: {
        ar: p(
          'تكسب ١٥٪ من قيمة أول اشتراك مدفوع لكل مستخدم يأتي عن طريقك، وذلك مرّة واحدة فقط لكل مستخدم. لا تُحتسب عمولة على تجديد الاشتراك أو ترقيته، ولا على شراء الحِزم الإضافية أو شحن المحفظة.',
          '',
          'تُحتسب العمولة على المبلغ المدفوع فعلًا بعد أي خصم، ولا تشمل رسوم بوابة الدفع. والاشتراك الذي يُفعَّل من رصيد مُنح مجانًا أو تفعّله الإدارة لا تُحتسب عليه عمولة، ويظلّ أول اشتراك مدفوع بعده هو المستحقّ للعمولة.',
          '',
          'تُثبَّت النسبة لكل مستخدم عند تسجيله، فلا يؤثّر تغييرها لاحقًا على من سجّل قبل ذلك.',
        ),
        en: p(
          'You earn 15% of the first paid subscription of each user who comes through you, once per user. No commission is earned on renewals or upgrades, add-on packs, or wallet top-ups.',
          '',
          'The commission is calculated on the amount actually paid after any discount, excluding payment gateway fees. A subscription activated from free credit or activated by our team earns no commission, and the first paid subscription after it is the one that counts.',
          '',
          'The rate is fixed for each user when they sign up, so a later change does not affect anyone who signed up before it.',
        ),
      },
    },
    {
      title: { ar: 'متى تُتاح العمولة', en: 'When a commission becomes available' },
      body: {
        ar: p(
          'تبقى العمولة معلّقة ١٤ يومًا من تاريخ الاشتراك، ثم تُتاح للسحب. وإذا أُلغي الاشتراك أو رُدّت قيمته خلال هذه المدّة، تُلغى العمولة.',
          '',
          'وإذا أُلغيت عمولة بعد سحبها، يُخصم مقدارها من أرباحك التالية.',
        ),
        en: p(
          'A commission stays pending for 14 days from the subscription date, then becomes available to withdraw. If the subscription is cancelled or refunded during this period, the commission is cancelled.',
          '',
          'If a commission is cancelled after you have withdrawn it, its amount is deducted from your next earnings.',
        ),
      },
    },
    {
      title: { ar: 'سحب الأرباح', en: 'Withdrawing your earnings' },
      body: {
        ar: p(
          'يمكنك سحب أرباحك المتاحة بطريقتين:',
          '- تحويل نقدي إلى محفظة هاتف محمول أو InstaPay برقم مصري، عندما تبلغ أرباحك المتاحة ٥٠٠ جنيه على الأقل. يتطلّب ذلك رقم هاتف موثَّقًا في حسابك، ويراجع فريقنا الطلب قبل التحويل.',
          '- إضافة الأرباح إلى رصيد محفظتك في أكاديمي أو إس فورًا وبأي مبلغ، لاستخدامها في الاشتراك. الرصيد المضاف بهذه الطريقة لا يُسحب نقدًا.',
          '',
          'يمكن أن يكون لديك طلب سحب واحد قيد المراجعة في الوقت نفسه. وإذا رُفض الطلب، يعود المبلغ إلى أرباحك المتاحة مع ذكر السبب.',
        ),
        en: p(
          'You can withdraw your available earnings in two ways:',
          '- A cash transfer to a mobile wallet or InstaPay with an Egyptian number, once your available earnings reach at least EGP 500. This requires a verified phone number on your account, and our team reviews the request before sending it.',
          '- Adding the earnings to your AcademyOS wallet balance immediately and for any amount, to use for subscriptions. Balance added this way cannot be withdrawn as cash.',
          '',
          'You can have one payout request under review at a time. If a request is declined, the amount returns to your available earnings and the reason is shown.',
        ),
      },
    },
    {
      title: { ar: 'الإحالة الذاتية والتلاعب', en: 'Self-referral and abuse' },
      body: {
        ar: p(
          'لا تُحتسب عمولة على حساب تملكه أنت أو تديره بنفسك. وإذا تبيّن أن المستخدم الجديد هو صاحب الكود نفسه، فلا تُنسب الإحالة.',
          '',
          'قد تُوضع عمولة قيد المراجعة إذا ظهرت مؤشّرات على أن الحسابين لشخص واحد، ولا تُتاح للسحب حتى يراجعها فريقنا. وإذا ثبت التلاعب، تُلغى العمولات المرتبطة به.',
          '',
          'يجوز لنا إيقاف عضويتك في البرنامج أو إنهاؤها عند مخالفة هذه الشروط، أو عند الترويج بطرق مضلِّلة أو بإرسال رسائل مزعجة. أثناء الإيقاف لا تُنسب إليك إحالات جديدة ولا يمكنك السحب.',
        ),
        en: p(
          'No commission is earned on an account that you own or manage yourself. If the new user turns out to be the code owner, the referral is not attributed.',
          '',
          'A commission may be placed under review if there are signs that both accounts belong to the same person, and it cannot be withdrawn until our team reviews it. If abuse is confirmed, the related commissions are cancelled.',
          '',
          'We may suspend or end your membership in the program if you break these terms, or promote AcademyOS in misleading ways or by sending spam. While suspended, no new referrals are attributed to you and you cannot withdraw.',
        ),
      },
    },
    {
      title: { ar: 'خصوصية من تحيلهم', en: 'Privacy of your referrals' },
      body: {
        ar: p(
          'تعرض لك صفحة البرنامج من أحلتهم باسم مختصر وحالة كلٍّ منهم والعمولة المستحقّة عنه فقط. لا نشارك معك بريدهم الإلكتروني أو أرقام هواتفهم أو بيانات منصّاتهم، ولا نُظهر لهم أنهم سجّلوا عن طريقك.',
        ),
        en: p(
          'The program page shows you the people you referred by a shortened name, their status and the commission due for each one only. We do not share their email addresses, phone numbers or platform data with you, and we do not show them that they signed up through you.',
        ),
      },
    },
  ],
};
