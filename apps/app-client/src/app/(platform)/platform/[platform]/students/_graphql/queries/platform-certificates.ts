const PLATFORM_CERTIFICATES = `
  query PlatformCertificates($page: Int, $limit: Int) {
    platformCertificates(page: $page, limit: $limit) {
      success
      message
      data {
        code
        rawCode
        studentNameAr
        studentNameEn
        courseTitle
        issuedAt
        student { _id phone email }
      }
      pagination { page limit totalItems totalPages hasNext hasPrev }
    }
  }
`

export default PLATFORM_CERTIFICATES;
