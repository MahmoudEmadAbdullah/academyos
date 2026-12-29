const DELETE_MENU = `
  mutation DeleteMenu($menu: ID!) {
    deleteMenu(menu: $menu) { success message }
  }
`

export default DELETE_MENU;
