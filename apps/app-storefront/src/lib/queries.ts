const RENDERED_SECTION = `
  id
  widget
  visible
  settings
  resolved
  blocks {
    id
    type
    settings
    resolved
  }
`;

export const RENDER_PAGE = `
  query RenderPage($host: String!, $path: String!, $preview: String, $locale: String) {
    renderPage(host: $host, path: $path, preview: $preview, locale: $locale) {
      success
      message
      platform {
        scid
        name
        subdomain
        logoUrl
        locale
        defaultLocale
        locales
        direction
        branded
        catalogSize
        legalPages {
          key
          title
          href
        }
        guardians
      }
      theme {
        layoutKey
        layoutVersion
        designTokens
      }
      page {
        key
        title
        slug
        sections { ${RENDERED_SECTION} }
        seo {
          title
          description
          image
        }
      }
      groups {
        key
        title
        sections { ${RENDERED_SECTION} }
      }
      groupsOrder
    }
  }
`;

const STUDENT_FIELDS = `
  _id
  scid
  email
  phone
  fullname
  displayName
  avatarUrl
  joinedAt
`;

export const START_STUDENT_AUTH = `
  mutation StartStudentAuth($input: ApiStartStudentAuthInput!) {
    startStudentAuth(input: $input) {
      success
      message
      otpId
      resent
    }
  }
`;

export const COMPLETE_STUDENT_AUTH = `
  mutation CompleteStudentAuth($input: ApiCompleteStudentAuthInput!) {
    completeStudentAuth(input: $input) {
      success
      message
      isNewToPlatform
      student { ${STUDENT_FIELDS} }
      tokens { accessToken refreshToken expiresIn }
    }
  }
`;

export const REFRESH_STUDENT_SESSION = `
  mutation RefreshStudentSession($refreshToken: String) {
    refreshStudentSession(refreshToken: $refreshToken) {
      tokens { accessToken refreshToken expiresIn }
    }
  }
`;

export const UPDATE_STUDENT_PHONE = `
  mutation UpdateStudentPhone($input: ApiUpdateStudentPhoneInput!) {
    updateStudentPhone(input: $input) {
      success
      message
      student { ${STUDENT_FIELDS} }
    }
  }
`;

export const STUDENT_ME = `
  query StudentMe($host: String!) {
    studentMe(host: $host) {
      student { ${STUDENT_FIELDS} studentCode }
    }
  }
`;

const STORE_COURSE_FIELDS = `
  scid
  title
  slug
  description
  cover
  access
  certificate
  stats { lessons durationSec }
  rating { count average breakdown }
  instructors { name slug href title photo courses }
  categories { name shortName slug href parent { name shortName slug href } }
`;

export const STORE_COURSES = `
  query StoreCourses($host: String!, $locale: String, $instructor: String, $category: String) {
    storeCourses(host: $host, locale: $locale, instructor: $instructor, category: $category) {
      courses { ${STORE_COURSE_FIELDS} }
    }
  }
`;

export const STORE_COURSE = `
  query StoreCourse($host: String!, $slug: String!, $locale: String) {
    storeCourse(host: $host, slug: $slug, locale: $locale) {
      course { ${STORE_COURSE_FIELDS} }
      sections { _id parent title position }
      lessons { _id section title kind durationSec preview position }
    }
  }
`;

const STORE_INSTRUCTOR_FIELDS = `slug href name title bio photo subjects courses ratingAverage ratingCount`;

export const STORE_INSTRUCTOR = `
  query StoreInstructor($host: String!, $slug: String!, $locale: String) {
    storeInstructor(host: $host, slug: $slug, locale: $locale) { instructor { ${STORE_INSTRUCTOR_FIELDS} } }
  }
`;

export const STORE_INSTRUCTOR_SCHEDULE = `
  query StoreInstructorSchedule($host: String!, $slug: String!) {
    storeInstructorSchedule(host: $host, slug: $slug) { slots { weekday start end title place online courseTitle courseSlug group } }
  }
`;

export const STORE_COURSE_SCHEDULE = `
  query StoreCourseSchedule($host: String!, $slug: String!) {
    storeCourseSchedule(host: $host, slug: $slug) { slots { weekday start end title place online courseTitle courseSlug group } }
  }
`;

export const STORE_INSTRUCTORS = `
  query StoreInstructors($host: String!, $locale: String) {
    storeInstructors(host: $host, locale: $locale) { instructors { ${STORE_INSTRUCTOR_FIELDS} } }
  }
`;

export const STORE_LESSON = `
  query StoreLesson($host: String!, $course: String!, $lesson: ID!, $locale: String) {
    storeLesson(host: $host, course: $course, lesson: $lesson, locale: $locale) {
      course { title slug }
      lesson { _id section title kind durationSec preview position body mediaPending
        playback { manifestUrl expiresAt watermark }
        download { url expiresAt name mimetype sizeInBytes }
        attachments { id url expiresAt name mimetype sizeInBytes }
        checkpoints { _id atSec question options passed }
      }
    }
  }
`;

export const STORE_COURSE_ACCESS = `
  query StoreCourseAccess($host: String!, $slug: String!) {
    storeCourseAccess(host: $host, slug: $slug) {
      access { allowed reason endsAt }
    }
  }
`;

export const MY_COURSES = `
  query MyCourses($host: String!, $locale: String) {
    myCourses(host: $host, locale: $locale) {
      courses { course { scid title slug cover } endsAt }
    }
  }
`;

const PROGRESS_RESULT = `
  progress { lesson watchedSec durationSec lastPositionSec completedAt }
  completion { total completed ratio finished }
`;

export const STORE_COURSE_PROGRESS = `
  query StoreCourseProgress($host: String!, $slug: String!) {
    storeCourseProgress(host: $host, slug: $slug) {
      lessons { lesson watchedSec durationSec lastPositionSec completedAt }
      completion { total completed ratio finished }
      certificateCode
    }
  }
`;

export const RECORD_LESSON_PROGRESS = `
  mutation RecordLessonProgress($input: ApiRecordLessonProgressInput!) {
    recordLessonProgress(input: $input) { ${PROGRESS_RESULT} }
  }
`;

export const COMPLETE_LESSON = `
  mutation CompleteLesson($input: ApiCompleteLessonInput!) {
    completeLesson(input: $input) { ${PROGRESS_RESULT} }
  }
`;

export const ANSWER_CHECKPOINT = `
  mutation AnswerCheckpoint($input: ApiAnswerCheckpointInput!) {
    answerCheckpoint(input: $input) { correct passed attempts }
  }
`;

export const REDEEM_JOIN_CODE = `
  mutation RedeemJoinCode($host: String!, $code: String!) {
    redeemJoinCode(host: $host, code: $code) { message group }
  }
`;

const STORE_ORDER_FIELDS = `
  code
  status
  snapshot { title scope courseTitle courseTitles durationDays amountMinor currency couponCode discountMinor }
  method { provider kind name brandColor brandMark logo }
  proof { senderNumber reference amountMinor status createdAt }
  expiresAt
  paidAt
  rejectionReason
  createdAt
`;

export const STORE_OFFERS = `
  query StoreOffers($host: String!, $slug: String!, $locale: String) {
    storeOffers(host: $host, slug: $slug, locale: $locale) {
      currency
      offers { _id title scope priceMinor: currentPriceMinor listPriceMinor: priceMinor saleEndsAt: currentEndsAt durationDays course { title slug } courses { title slug } }
      methods { _id provider kind name label tagline brandColor brandMark logo }
    }
  }
`;

export const STORE_PLANS = `
  query StorePlans($host: String!, $locale: String) {
    storePlans(host: $host, locale: $locale) {
      currency
      offers { _id title scope priceMinor: currentPriceMinor listPriceMinor: priceMinor saleEndsAt: currentEndsAt durationDays course { title slug } courses { title slug } }
      methods { _id provider kind name label tagline brandColor brandMark logo }
    }
  }
`;

export const CREATE_ORDER = `
  mutation CreateOrder($input: ApiCreateOrderInput!) {
    createOrder(input: $input) { redirectUrl order { code } }
  }
`;

export const PREVIEW_COUPON = `
  query PreviewCoupon($input: ApiPreviewCouponInput!) {
    previewCoupon(input: $input) { code discountMinor amountMinor }
  }
`;

export const STORE_ORDER = `
  query StoreOrder($host: String!, $code: String!) {
    storeOrder(host: $host, code: $code) {
      rejectedProofs
      instructions { key label value ltr multiline }
      order { ${STORE_ORDER_FIELDS} }
    }
  }
`;

export const SYNC_ORDER = `
  mutation SyncOrder($host: String!, $code: String!) {
    syncOrder(host: $host, code: $code) {
      rejectedProofs
      instructions { key label value ltr multiline }
      order { ${STORE_ORDER_FIELDS} }
    }
  }
`;

export const CREATE_PAYMENT_PROOF_UPLOAD = `
  mutation CreatePaymentProofUpload($input: ApiCreatePaymentProofUploadInput!) {
    createPaymentProofUpload(input: $input) { uploadUrl receiptKey }
  }
`;

export const SUBMIT_PAYMENT_PROOF = `
  mutation SubmitPaymentProof($input: ApiSubmitPaymentProofInput!) {
    submitPaymentProof(input: $input) { message order { status } }
  }
`;

export const MY_ORDERS = `
  query MyOrders($host: String!) {
    myOrders(host: $host) { orders { ${STORE_ORDER_FIELDS} } }
  }
`;

const CERTIFICATE_FIELDS = `
  code rawCode studentNameAr studentNameEn courseTitle platformName issuedAt
`;

export const CERTIFICATE = `
  query Certificate($code: String!) {
    certificate(code: $code) { certificate { ${CERTIFICATE_FIELDS} } }
  }
`;

export const MY_CERTIFICATES = `
  query MyCertificates($host: String!) {
    myCertificates(host: $host) { certificates { ${CERTIFICATE_FIELDS} } }
  }
`;

export const ISSUE_CERTIFICATE = `
  mutation IssueCertificate($input: ApiIssueCertificateInput!) {
    issueCertificate(input: $input) { certificate { ${CERTIFICATE_FIELDS} } }
  }
`;

export const TRACK_EVENTS = `
  mutation TrackEvents($input: ApiTrackEventsInput!) {
    trackEvents(input: $input) { success }
  }
`;

export const STORE_COURSE_REVIEWS = `
  query StoreCourseReviews($host: String!, $course: String!, $page: Int) {
    storeCourseReviews(host: $host, course: $course, page: $page) {
      rating { count average breakdown }
      reviews { _id rating comment name completed createdAt }
      total page pages
    }
  }
`;

const MY_REVIEW_FIELDS = `allowed reason review { rating comment status updatedAt }`;

export const MY_COURSE_REVIEW = `
  query MyCourseReview($host: String!, $course: String!) {
    myCourseReview(host: $host, course: $course) { ${MY_REVIEW_FIELDS} }
  }
`;

export const SAVE_COURSE_REVIEW = `
  mutation SaveCourseReview($input: ApiSaveCourseReviewInput!) {
    saveCourseReview(input: $input) { ${MY_REVIEW_FIELDS} }
  }
`;

export const DELETE_COURSE_REVIEW = `
  mutation DeleteCourseReview($host: String!, $course: String!) {
    deleteCourseReview(host: $host, course: $course) { success }
  }
`;

export const MY_PROFILE_SHARE = `
  query MyProfileShare($host: String!) {
    myProfileShare(host: $host) { enabled token }
  }
`;

export const SET_PROFILE_SHARE = `
  mutation SetProfileShare($host: String!, $action: ApiProfileShareAction!) {
    setProfileShare(host: $host, action: $action) { enabled token }
  }
`;

export const STUDENT_PROFILE = `
  query StudentProfile($host: String!, $token: String!) {
    studentProfile(host: $host, token: $token) {
      success
      profile {
        name joinedAt generatedAt
        courses { title slug cover completed total finished lastActivityAt }
        certificates { courseTitle code issuedAt }
        exams { title score maxScore at }
        practice { streak bestStreak answered correct topics { tag percent answered } }
      }
    }
  }
`;

export const MY_SCHEDULE = `
  query MySchedule($host: String!, $from: DateTime!, $to: DateTime!) {
    mySchedule(host: $host, from: $from, to: $to) {
      now
      items { kind id title startsAt endsAt courseTitle instructorName mode url meetingProvider place notes cancelled cancelReason attendance }
    }
  }
`;

const STUDENT_ATTENDANCE = `session title courseTitle startsAt durationMin place status lateMinutes checkedInAt already rejection`;

export const ATTENDANCE_PREVIEW = `
  query AttendancePreview($host: String!, $code: String!) {
    attendancePreview(host: $host, code: $code) { attendance { ${STUDENT_ATTENDANCE} } }
  }
`;

export const CHECK_IN_ATTENDANCE = `
  mutation CheckInAttendance($host: String!, $code: String!) {
    checkInAttendance(host: $host, code: $code) { attendance { ${STUDENT_ATTENDANCE} } }
  }
`;

export const CHECK_IN_ONLINE = `
  mutation CheckInOnlineSession($host: String!, $session: ID!) {
    checkInOnlineSession(host: $host, session: $session) { attendance { ${STUDENT_ATTENDANCE} } }
  }
`;

export const STORE_LEGAL_PAGE = `
  query StoreLegalPage($host: String!, $key: String!, $locale: String) {
    storeLegalPage(host: $host, key: $key, locale: $locale) {
      page {
        key
        title
        headline
        lead
        sections {
          id
          title
          body
        }
        updatedAt
      }
    }
  }
`;

export const STUDENT_NOTIFICATIONS = `
  query StudentNotifications($host: String!, $before: String) {
    studentNotifications(host: $host, before: $before) {
      unread
      hasMore
      items { _id type title body link urgency readAt createdAt }
    }
  }
`;

export const MARK_STUDENT_NOTIFICATIONS_READ = `
  mutation MarkStudentNotificationsRead($input: ApiMarkStudentNotificationsReadInput!) {
    markStudentNotificationsRead(input: $input) { unread }
  }
`;

export const RENDER_TEMPLATE = RENDER_PAGE.replace('query RenderPage($host: String!, $path: String!,', 'query RenderTemplate($host: String!, $key: String!,')
  .replace('renderPage(host: $host, path: $path,', 'renderPage: renderTemplate(host: $host, key: $key,');

const BLOG_AUTHOR = `id name slug title bio avatar links { label href }`;
const BLOG_SUMMARY = `
  id slug title excerpt cover featured readingMinutes publishedAt updatedAt
  category { id name slug }
  author { ${BLOG_AUTHOR} }
  tags { slug label }
`;
const BLOG_CATEGORY = `id name slug description cover seoTitle seoDescription postsCount`;

export const STORE_BLOG_POSTS = `
  query StoreBlogPosts($host: String!, $category: String, $tag: String, $author: String, $search: String, $page: Int, $limit: Int, $locale: String) {
    storeBlogPosts(host: $host, category: $category, tag: $tag, author: $author, search: $search, page: $page, limit: $limit, locale: $locale) {
      posts { ${BLOG_SUMMARY} }
      total page pages notFound
      category { ${BLOG_CATEGORY} }
      tag { slug label }
      author { ${BLOG_AUTHOR} }
      categories { ${BLOG_CATEGORY} }
    }
  }
`;

export const STORE_BLOG_POST = `
  query StoreBlogPost($host: String!, $slug: String!, $locale: String) {
    storeBlogPost(host: $host, slug: $slug, locale: $locale) {
      redirect
      post { ${BLOG_SUMMARY} body seo { title description image noindex } }
      related { ${BLOG_SUMMARY} }
    }
  }
`;

export const STORE_BLOG_FEED = `
  query StoreBlogFeed($host: String!, $locale: String) {
    storeBlogFeed(host: $host, locale: $locale) { posts { ${BLOG_SUMMARY} } }
  }
`;

export const RECORD_BLOG_POST_VIEW = `
  mutation RecordBlogPostView($host: String!, $slug: String!, $visitor: String!) {
    recordBlogPostView(host: $host, slug: $slug, visitor: $visitor) { success }
  }
`;

export const MY_GUARDIAN = `
  query MyGuardian($host: String!) {
    myGuardian(host: $host) { success data { name phone email consentAt optOutAt } }
  }
`;

export const SAVE_MY_GUARDIAN = `
  mutation SaveMyGuardian($host: String!, $input: ApiGuardianContactInput!) {
    saveMyGuardian(host: $host, input: $input) { success }
  }
`;

const STORE_CATEGORY_FIELDS = `slug href parent name shortName description icon cover courses`;

export const STORE_CATEGORIES = `
  query StoreCategories($host: String!, $locale: String) {
    storeCategories(host: $host, locale: $locale) {
      preset levelOne { ar en } levelTwo { ar en }
      categories { ${STORE_CATEGORY_FIELDS} }
    }
  }
`;

export const STORE_CATEGORY = `
  query StoreCategory($host: String!, $slug: String!, $locale: String) {
    storeCategory(host: $host, slug: $slug, locale: $locale) { redirect category { ${STORE_CATEGORY_FIELDS} } }
  }
`;

export const MY_STUDENT_CARD = `
  query MyStudentCard($host: String!) {
    myStudentCard(host: $host) { card { code version token svg } }
  }
`;

export const MY_STUDENT_SUBSCRIPTIONS = `
  query MyStudentSubscriptions($host: String!) {
    myStudentSubscriptions(host: $host) { subscriptions { _id kind title state accessUntil dueMinor currency renewCourse } }
  }
`;
