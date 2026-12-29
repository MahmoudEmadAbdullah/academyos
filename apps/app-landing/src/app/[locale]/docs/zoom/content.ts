type Doc = {
  title: string;
  headline: string;
  lead: string;
  sections: { title: string; body: string }[];
};

export const ZOOM_DOC: Record<"ar" | "en", Doc> = {
  en: {
    title: "Zoom for AcademyOS",
    headline: "Using Zoom with AcademyOS",
    lead: "How to connect your Zoom account to your AcademyOS platform, schedule live sessions that create Zoom meetings automatically, and disconnect the app.",
    sections: [
      {
        title: "Overview and prerequisites",
        body: `The AcademyOS Zoom app creates a Zoom meeting on your own Zoom account for every live session you schedule on your AcademyOS platform. Your students then get a "Join" button in "My schedule" on your platform.

Before you start, you need:
- An AcademyOS platform, and a team role that can manage apps (the platform owner, or a member with permission to manage apps).
- A Zoom account. Free and paid accounts both work. On a free Zoom account, meetings end after 40 minutes.
- To be 18 years or older. Only teachers and platform staff connect Zoom. Students never see or authorize this app.

AcademyOS requests these Zoom permissions:
- Read your Zoom user profile (name and email), to show which Zoom account is connected.
- Create, update and delete meetings on your account, for the sessions you schedule.`,
      },
      {
        title: "Adding the app",
        body: `- Sign in to your AcademyOS dashboard.
- Open "App marketplace" from the sidebar, then open "Zoom".
- Tick "I confirm I am 18 years or older and responsible for this account". The "Connect account" button stays disabled until you confirm.
- Click "Connect account". A Zoom window opens. If nothing opens, allow pop-ups for the dashboard and click again.
- Sign in to Zoom with the account you want to host your sessions on.
- Review the permissions and click "Allow".

The window closes and the Zoom page shows "Connected" with your Zoom email. You can now schedule Zoom sessions.`,
      },
      {
        title: "Using the app",
        body: `Schedule a Zoom session:
- In the dashboard, go to "Courses", then "Schedule".
- Add a session, choose "Online", then choose "Zoom".
- Set the date, time and duration (and repeat, if the session is weekly), then save.

AcademyOS creates the Zoom meeting on your account right away. For repeating sessions, a meeting is created for each session.

After that:
- Changing a session's time or details updates its Zoom meeting.
- Deleting a session deletes its Zoom meeting.
- Students see the "Join" button in "My schedule" 15 minutes before the session, and receive a reminder one hour before.
- You start the meeting as the host from your Zoom account (the Zoom app or zoom.us), like any meeting you created yourself.`,
      },
      {
        title: "Troubleshooting",
        body: `- "Connect account" is disabled: tick the age confirmation first. If you don't see the button at all, your team role can't manage apps. Ask the platform owner.
- The Zoom window doesn't open: your browser blocked the pop-up. Allow pop-ups for the dashboard and try again.
- The Zoom page shows "Connection lost": your Zoom authorization was revoked or expired. Click "Reconnect" and approve again.
- A session can't be saved with Zoom: the connection is probably broken. Reconnect from the Zoom page, then save the session again. Nothing is saved half-way. If one meeting in a repeating series fails, none of them are created.
- The meeting ended after 40 minutes: that is the limit of free Zoom accounts. Upgrade your Zoom plan for longer sessions.
- Still stuck? Contact us at info@academyos.example, or through the contact page.`,
      },
      {
        title: "Removing the app",
        body: `You can disconnect Zoom in either of two ways:
- From AcademyOS: open "App marketplace", then "Zoom", click "Disconnect" and confirm.
- From Zoom: sign in to the Zoom App Marketplace, open "Manage", then "Added Apps", find AcademyOS and click "Remove".

What happens when you disconnect:
- AcademyOS deletes your Zoom connection and its access tokens immediately, and revokes its access on Zoom. If you remove the app from Zoom, Zoom notifies AcademyOS and we delete the connection automatically.
- Meetings that were already created stay on your Zoom account. Students can still join them with the same links, and you manage them from Zoom.
- Editing or deleting those sessions in AcademyOS no longer changes the meetings on Zoom. Update them from Zoom directly.
- New online sessions can't use Zoom until you connect again.`,
      },
    ],
  },
  ar: {
    title: "Zoom مع أكاديمي أو إس",
    headline: "استخدام Zoom مع أكاديمي أو إس",
    lead: "كيف تربط حسابك على Zoom بمنصّتك على أكاديمي أو إس، وتجدول حصصًا مباشرة تُنشئ اجتماعات Zoom تلقائيًّا، وكيف تفصل التطبيق.",
    sections: [
      {
        title: "نظرة عامة ومتطلبات",
        body: `تطبيق Zoom في أكاديمي أو إس يُنشئ اجتماع Zoom على حسابك أنت لكل حصّة مباشرة تجدولها على منصّتك، ويظهر للطلاب زر «دخول» في «جدولي» على منصّتك.

قبل أن تبدأ تحتاج إلى:
- منصّة على أكاديمي أو إس، ودور في الفريق يسمح بإدارة التطبيقات (مالك المنصّة، أو عضو لديه صلاحية إدارة التطبيقات).
- حساب على Zoom، مجاني أو مدفوع. في الحساب المجاني ينتهي الاجتماع بعد 40 دقيقة.
- أن يكون عمرك 18 عامًا أو أكثر. الربط للمدرّس وفريق المنصّة فقط، والطلاب لا يرون هذا التطبيق ولا يأذنون له.

يطلب أكاديمي أو إس هذه الأذونات من Zoom:
- قراءة ملفك على Zoom (الاسم والبريد) لعرض الحساب المرتبط.
- إنشاء الاجتماعات وتعديلها وحذفها على حسابك، للحصص التي تجدولها.`,
      },
      {
        title: "إضافة التطبيق",
        body: `- سجّل الدخول إلى لوحة تحكّم أكاديمي أو إس.
- افتح «سوق التطبيقات» من القائمة الجانبية، ثم افتح «Zoom».
- علّم على «أؤكد أن عمري 18 عامًا أو أكثر، وأنني المسؤول عن هذا الحساب». يبقى زر «ربط الحساب» معطّلًا حتى تؤكّد.
- اضغط «ربط الحساب»، فتُفتح نافذة Zoom. إن لم تُفتح، اسمح بالنوافذ المنبثقة للوحة التحكّم واضغط مرة أخرى.
- سجّل الدخول إلى Zoom بالحساب الذي تريد استضافة الحصص عليه.
- راجع الأذونات واضغط «Allow».

تُغلق النافذة وتظهر حالة «مرتبط» مع بريدك على Zoom، وتستطيع الآن جدولة حصص Zoom.`,
      },
      {
        title: "استخدام التطبيق",
        body: `لجدولة حصّة على Zoom:
- من لوحة التحكّم افتح «الكورسات» ثم «جدول الحصص».
- أضف حصّة، واختر «أونلاين» ثم «Zoom».
- حدّد التاريخ والوقت والمدّة (والتكرار إن كانت أسبوعية)، ثم احفظ.

يُنشئ أكاديمي أو إس اجتماع Zoom على حسابك فورًا، ولكل حصّة اجتماعها في حالة التكرار.

بعد ذلك:
- تعديل موعد الحصّة أو بياناتها يعدّل اجتماعها على Zoom.
- حذف الحصّة يحذف اجتماعها من Zoom.
- يظهر زر «دخول» للطلاب في «جدولي» قبل الحصّة بربع ساعة، ويصلهم تذكير قبلها بساعة.
- تبدأ الاجتماع كمضيف من حسابك على Zoom (تطبيق Zoom أو zoom.us) مثل أي اجتماع أنشأته بنفسك.`,
      },
      {
        title: "حل المشكلات",
        body: `- زر «ربط الحساب» معطّل: علّم على تأكيد العمر أولًا. وإن لم يظهر الزر أصلًا فدورك في الفريق لا يسمح بإدارة التطبيقات، فاطلب ذلك من مالك المنصّة.
- نافذة Zoom لا تُفتح: المتصفّح حجب النافذة المنبثقة. اسمح بها للوحة التحكّم وأعد المحاولة.
- تظهر حالة «انقطع الربط»: سُحب إذن Zoom أو انتهت صلاحيته. اضغط «إعادة الربط» ووافق مرة أخرى.
- تعذّر حفظ حصّة على Zoom: غالبًا الربط منقطع. أعد الربط من صفحة Zoom ثم احفظ الحصّة من جديد. لا يُحفظ شيء ناقصًا، فإن فشل اجتماع واحد في سلسلة متكرّرة لا يُنشأ أيٌّ منها.
- انتهى الاجتماع بعد 40 دقيقة: هذا حدّ حساب Zoom المجاني. رقِّ باقتك على Zoom لحصص أطول.
- ما زالت المشكلة قائمة؟ راسلنا على info@academyos.example أو من صفحة التواصل.`,
      },
      {
        title: "إزالة التطبيق",
        body: `تستطيع فصل Zoom بإحدى طريقتين:
- من أكاديمي أو إس: افتح «سوق التطبيقات» ثم «Zoom»، واضغط «فصل الحساب» وأكّد.
- من Zoom: سجّل الدخول إلى Zoom App Marketplace، وافتح «Manage» ثم «Added Apps»، واختر AcademyOS واضغط «Remove».

ما الذي يحدث عند الفصل:
- يحذف أكاديمي أو إس ربط Zoom ومفاتيح الوصول فورًا، ويسحب إذنه من Zoom. وإن أزلت التطبيق من Zoom، يُبلغنا Zoom ونحذف الربط تلقائيًّا.
- الاجتماعات التي أُنشئت تبقى على حسابك في Zoom، ويدخلها الطلاب بنفس الروابط، وتديرها أنت من Zoom.
- تعديل هذه الحصص أو حذفها في أكاديمي أو إس لا يغيّر اجتماعاتها على Zoom بعد الآن، فعدّلها من Zoom مباشرة.
- لا يمكن استخدام Zoom في حصص جديدة حتى تعيد الربط.`,
      },
    ],
  },
};
