export const MENU_FIELDS = `
  _id
  scid
  title
  handle
  updatedAt
  items {
    id
    title
    type
    value
    newTab
    children { id title type value newTab }
  }
`;
