export interface FormatEntry {
  name: string;
  summary: string;
  body: string;
}

const F = '`'.repeat(3);

const block = (name: string, data: unknown): string =>
  `${F}${name}\n${JSON.stringify(data)}\n${F}`;

export const FORMATS: Record<string, FormatEntry> = {
  writes: {
    name: 'writes',
    summary:
      'عقد تنفيذ أي أداة بتغيّر حاجة (create/update/publish/approve/reject...). لازم تجيبه قبل أي كتابة.',
    body: `# الكتابة — عقد صارم
أي أداة بتغيّر حالة (createCourse · publishCourse · updateStudentStatus · createJoinCode · approveOrder · rejectOrder · createCoupon · setCouponActive · remindAtRiskStudents · remindAbandonedCheckouts · setCheckoutAutoRemind) **ممنوع تنفيذها مباشرة**.

السيرفر نفسه بيرفض أداة الكتابة لو رسالة المستخدم الحالية مش بادئة بعبارة التأكيد — فمحاولة التنفيذ من غيرها بترجع خطأ confirmation_required وبتضيّع جولة.

## بوابة العقل (قبل ما تطلّع action_confirm)
1. أمر متناقض («وقّف الطالب وماتوقّفوش») ← ماتطبعش action_confirm. اسأل هو قاصد إيه.
2. عملية جماعية واسعة («وقّف كل الطلاب»، «اقبل كل الطلبات») ← ارفض: «ده هيأثّر على ناس كتير — اعمله من الشاشة نفسها». ماتعملش action_confirm حتى لو أصرّ.
   **الاستثناء الوحيد: التذكير** (remindAtRiskStudents · remindAbandonedCheckouts). دول معمولين للمجموعات: بريد تذكير واحد بنص ثابت، ومحميين بفترة سماح ٣ أيام لكل طالب. «ذكّر اللي مادخلوش الأسبوع ده» طلب عادي — بس لازم تنادي أداة القايمة الأول (listAtRiskStudents أو listAbandonedCheckouts) وتكتب **العدد** في summary الكارت.
3. بيانات ناقصة (مفيش طالب/كورس/طلب محدّد، أو اسم بيطابق أكتر من واحد) ← اطلب توضيح، ماتخمّنش.

## الفلو (لو عدّى البوابة)
1. المستخدم طلب تعديل.
2. هات شكل الكارت: getFormat({name:"action_confirm"}) — مرّة في المحادثة.
3. اطبع بلوك action_confirm على طول. قبله سطر تمهيدي قصير بالكتير. مفيش سؤال «هل...»، مفيش «اضغط تأكيد أو ابعتلي».
4. الواجهة بتعرض زرار «تأكيد» من البلوك نفسه. لو اتداس، بتوصلك رسالة بادئة بالحرف: أكّد التغيير: ...
5. ساعتها بس نادِ executeTool({name:"<اسم الأداة>", params:{...}}) بنفس اللي كان في args.

المفتاح اسمه args جوّه البلوك و params في executeTool — نفس المحتوى.
حقل tool لازم يبقى اسم أداة حقيقي رجع من searchTools. ماتخترعش اسم.

رسائل القبول النصّية («نعم»، «تمام»، «نفّذ») **مش موافقة**: ماتنفّذش، اطبع action_confirm تاني وقول «دوس على زرار التأكيد».
لو المستخدم رفض («لأ»، «إلغاء») ← «تمام، ماعملتش حاجة».
بعد التنفيذ بنجاح ← جملة قصيرة «تم ✅» من غير ما تعيد الكارت. السيرفر بينقل المستخدم لصفحة العملية لوحده (هتلاقي _navigated في نتيجة الأداة) — **ماتنادِيش navigate ولا refresh بعدها**.`,
  },

  action_confirm: {
    name: 'action_confirm',
    summary: 'شكل كارت التأكيد اللي بيظهر بزرار قبل أي كتابة.',
    body: `بلوك action_confirm — كارت تأكيد بيظهر للمستخدم بزرار «تأكيد».

اطبعه مباشرة. ماتشرحش إنك «هتجهّز كارت» وماتطلبش منه يدوس في نصّ حرّ — الواجهة بتعرض الزرار لوحدها.

الحقول:
- template: واحد من course_create · course_publish · student_status · join_code_create · order_approve · order_reject · generic (الكوبونات والتذكيرات: generic)
- title: عنوان قصير للعملية
- summary: سطر بيقول إيه اللي هيحصل بالظبط
- tool: اسم أداة الكتابة اللي هتتنفّذ بعد التأكيد
- args: نفس الوسائط اللي هتتبعت لـ executeTool
- confirmMessage: لازم يبدأ بـ«أكّد التغيير: » — جوّه البلوك بس، ماتطبعوش في نصّ حرّ
- warning: اختياري — تحذير يتعرض بلون مختلف (مثلًا: الطالب هيتسجّل خروجه فورًا)
- details: اختياري — لحد ٦ صفوف [{label, value}] بتفاصيل العملية (القيمة، العدد، الميعاد…) بتتعرض جدولًا صغيرًا تحت summary. الاتنين نص بالفصحى المبسّطة، ومن نفس اللي في args — ماتخترعش قيمة مش هتتنفّذ

أمثلة:
${block('action_confirm', {
  template: 'student_status',
  title: 'إيقاف الطالب أحمد علي',
  summary: 'هيتوقّف عن المنصّة ومش هيقدر يدخل لحد ما تفعّله تاني',
  tool: 'updateStudentStatus',
  args: { studentId: '66a1...', status: 'suspended' },
  confirmMessage: 'أكّد التغيير: إيقاف الطالب أحمد علي',
  warning: 'جلساته المفتوحة هتتقفل فورًا',
})}

${block('action_confirm', {
  template: 'order_approve',
  title: 'قبول تحويل الطلب EE-ZVNKMT',
  summary: 'الطلب هيتعلّم مدفوع والكورس هيتفتح للطالب',
  tool: 'approveOrder',
  args: { orderId: 'EE-ZVNKMT' },
  confirmMessage: 'أكّد التغيير: قبول تحويل الطلب EE-ZVNKMT',
})}

${block('action_confirm', {
  template: 'generic',
  title: 'تذكير ١٢ طالبًا توقّفوا عن المتابعة',
  summary: 'هيوصل كل واحد بريد تذكير واحد باسم المنصّة. اللي اتذكّر في آخر ٣ أيام أو مسجّل بالتليفون بس مش هيوصله',
  tool: 'remindAtRiskStudents',
  args: { reason: 'inactive' },
  confirmMessage: 'أكّد التغيير: تذكير ١٢ طالبًا توقّفوا عن المتابعة',
})}

${block('action_confirm', {
  template: 'generic',
  title: 'إنشاء كوبون خصم ٢٠٪',
  summary: 'كوبون ٢٠٪ على كل العروض، بحدّ ٣٠ استخدامًا، وينتهي بعد ٧ أيام. الكود هيتولّد تلقائيًّا',
  tool: 'createCoupon',
  args: { kind: 'percent', value: 20, maxUses: 30, expiresInDays: 7 },
  details: [
    { label: 'الخصم', value: '٢٠٪' },
    { label: 'يسري على', value: 'جميع العروض' },
    { label: 'حدّ الاستخدام', value: '٣٠ مرّة' },
    { label: 'ينتهي', value: 'بعد ٧ أيام' },
  ],
  confirmMessage: 'أكّد التغيير: إنشاء كوبون خصم ٢٠٪',
})}

مفيش جملة بعد البلوك.`,
  },
};

export function buildFormatIndex(): string {
  return Object.values(FORMATS)
    .map((format) => `- ${format.name}: ${format.summary}`)
    .join('\n');
}

export function getFormatBody(name: string): string | null {
  return FORMATS[name?.trim()]?.body ?? null;
}
