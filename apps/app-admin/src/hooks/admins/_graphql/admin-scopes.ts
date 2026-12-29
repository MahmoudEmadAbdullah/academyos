const ADMIN_SCOPES = `
  query AdminScopes {
    adminScopes { data { title description domains { title description scopes { scope description } } } }
  }
`;

export default ADMIN_SCOPES;
