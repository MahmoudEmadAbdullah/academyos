const BOARD_FIELDS = `_id name state academicYear readOnly revision status dirty version startsOn endsOn holidays remind colorBy publishedAt
  settings { workDays dayStart dayEnd step defaultDurationMin gapMin breaks { start end } }
  entries { _id weekday start durationMin mode room url course instructor group title notes once }
  demand { course group sessions }
  problems { entry issues { kind severity otherId otherTitle otherWeekday otherStart otherDurationMin } }`;

const ISSUE_FIELDS = `kind severity otherId otherTitle otherWeekday otherStart otherDurationMin`;

export const SCHEDULE_BOARD = `
  query ScheduleBoard($board: ID) {
    scheduleBoard(board: $board) { success message board { ${BOARD_FIELDS} } }
  }
`;

export const CHECK_SCHEDULE_ENTRY = `
  query CheckScheduleEntry($board: ID!, $entry: ID, $input: ApiScheduleBoardEntryInput!) {
    checkScheduleEntry(board: $board, entry: $entry, input: $input) { success message issues { ${ISSUE_FIELDS} } suggestions { weekday start room } }
  }
`;

export const SAVE_SCHEDULE_BOARD = `
  mutation SaveScheduleBoard($board: ID!, $revision: Int!, $input: ApiSaveScheduleBoardInput!) {
    saveScheduleBoard(board: $board, revision: $revision, input: $input) { success message board { ${BOARD_FIELDS} } }
  }
`;

export const SAVE_SCHEDULE_ENTRY = `
  mutation SaveScheduleEntry($board: ID!, $revision: Int!, $entry: ID, $input: ApiScheduleBoardEntryInput!) {
    saveScheduleEntry(board: $board, revision: $revision, entry: $entry, input: $input) { success message board { ${BOARD_FIELDS} } warnings { ${ISSUE_FIELDS} } }
  }
`;

export const DELETE_SCHEDULE_ENTRY = `
  mutation DeleteScheduleEntry($board: ID!, $revision: Int!, $entry: ID!) {
    deleteScheduleEntry(board: $board, revision: $revision, entry: $entry) { success message board { ${BOARD_FIELDS} } }
  }
`;

export const PUBLISH_SCHEDULE_BOARD = `
  mutation PublishScheduleBoard($board: ID!, $revision: Int!) {
    publishScheduleBoard(board: $board, revision: $revision) { success message created removed board { ${BOARD_FIELDS} } }
  }
`;

export const SCHEDULE_TERMS = `
  query ScheduleTerms($year: String) {
    scheduleTerms(year: $year) {
      success message years
      terms { _id name startsOn endsOn state academicYear status dirty publishedAt entries instructors sessions held }
    }
  }
`;

export const CREATE_SCHEDULE_TERM = `
  mutation CreateScheduleTerm($input: ApiCreateScheduleTermInput!) {
    createScheduleTerm(input: $input) { success message board { ${BOARD_FIELDS} } }
  }
`;

export const DELETE_SCHEDULE_TERM = `
  mutation DeleteScheduleTerm($board: ID!) {
    deleteScheduleTerm(board: $board) { success message }
  }
`;
