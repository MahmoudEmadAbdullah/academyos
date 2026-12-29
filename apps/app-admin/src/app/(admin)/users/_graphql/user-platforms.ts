const USER_PLATFORMS = `
  query UserPlatforms($input: AdminFindAllPlatformsInput) {
    platforms(input: $input) {
      data { _id name subdomain url status createdAt }
    }
  }
`;

export default USER_PLATFORMS;
