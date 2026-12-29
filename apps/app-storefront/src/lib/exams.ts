import { resolveHost } from './host';
import { studentRequest } from './student-session';

import type { StoreExam } from './exam-types';

export * from './exam-types';

const FIELDS = `
  _id title instructions opensAt closesAt durationMin paper kind lesson closed now
  attempt { status startedAt dueAt submittedAt }
  result { score maxScore }
  answersRevealed
  questions {
    _id type text score
    options { _id text }
    answerOption answerBoolean answerText answerCropUrl
    earned voided correctOption correctBoolean modelAnswer explanation reason
  }
`;

export const MY_EXAMS = `query MyExams($host: String!, $course: String) { myExams(host: $host, course: $course) { data { ${FIELDS} } } }`;
export const STORE_EXAM = `query StoreExam($host: String!, $exam: ID!) { storeExam(host: $host, exam: $exam) { data { ${FIELDS} } } }`;
export const START_EXAM = `mutation StartExam($host: String!, $exam: ID!) { startExam(host: $host, exam: $exam) { success } }`;
export const SUBMIT_EXAM = `mutation SubmitExam($host: String!, $exam: ID!) { submitExam(host: $host, exam: $exam) { success } }`;
export const SAVE_EXAM_ANSWER = `mutation SaveExamAnswer($host: String!, $input: ApiSaveExamAnswerInput!) { saveExamAnswer(host: $host, input: $input) { success } }`;
export const REPORT_EXAM_BLUR = `mutation ReportExamBlur($host: String!, $exam: ID!) { reportExamBlur(host: $host, exam: $exam) { success } }`;

export async function getMyExams(course?: string): Promise<StoreExam[]> {
  const host = await resolveHost();
  try {
    const data = await studentRequest<{ myExams: { data: StoreExam[] } }>(MY_EXAMS, { host, course: course ?? null });
    return data.myExams.data;
  } catch {
    return [];
  }
}

export async function getStoreExam(exam: string): Promise<StoreExam | null> {
  const host = await resolveHost();
  try {
    const data = await studentRequest<{ storeExam: { data: StoreExam } }>(STORE_EXAM, { host, exam });
    return data.storeExam.data;
  } catch {
    return null;
  }
}
