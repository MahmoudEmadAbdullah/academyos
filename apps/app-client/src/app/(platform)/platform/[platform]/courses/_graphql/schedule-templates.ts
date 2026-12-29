const TEMPLATE_FIELDS = `_id title notes course group mode url place room slots { weekday start durationMin } startsOn endsOn holidays remind status version publishedAt`;

export const SCHEDULE_TEMPLATES = `
  query ScheduleTemplates {
    scheduleTemplates { success message templates { ${TEMPLATE_FIELDS} } }
  }
`;

export const SAVE_SCHEDULE_TEMPLATE = `
  mutation SaveScheduleTemplate($input: ApiSaveScheduleTemplateInput!) {
    saveScheduleTemplate(input: $input) { success message template { ${TEMPLATE_FIELDS} } }
  }
`;

export const PREVIEW_SCHEDULE_TEMPLATE = `
  query PreviewScheduleTemplate($id: ID!) {
    previewScheduleTemplate(id: $id) { success message count first last upcoming conflicts { startsAt kind sessionId sessionTitle } }
  }
`;

export const PUBLISH_SCHEDULE_TEMPLATE = `
  mutation PublishScheduleTemplate($id: ID!) {
    publishScheduleTemplate(id: $id) { success message created removed conflicts { startsAt kind sessionId sessionTitle } }
  }
`;

export const DELETE_SCHEDULE_TEMPLATE = `
  mutation DeleteScheduleTemplate($id: ID!) {
    deleteScheduleTemplate(id: $id) { success message count }
  }
`;

export const ROOMS = `
  query Rooms {
    rooms { success message rooms { _id name capacity } }
  }
`;

export const SAVE_ROOMS = `
  mutation SaveRooms($input: ApiSaveRoomsInput!) {
    saveRooms(input: $input) { success message rooms { _id name capacity } }
  }
`;
