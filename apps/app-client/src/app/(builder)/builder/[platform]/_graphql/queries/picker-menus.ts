const PICKER_MENUS = `
  query PickerMenus {
    platformMenus {
      success
      message
      menus { _id handle title items { id title children { id } } }
    }
  }
`

export default PICKER_MENUS;
