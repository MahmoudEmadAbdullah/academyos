import { resolveHost } from './host';
import { ITEM_FIELDS, SESSION_FIELDS, type PracticeOverview } from './practice-types';
import { studentRequest } from './student-session';

export * from './practice-types';

export const MY_PRACTICE = `
  query MyPractice($host: String!) {
    myPractice(host: $host) {
      practice {
        available day
        today { ${SESSION_FIELDS} }
        streak { current best }
        week { day done }
        totals { answered correct questions mastered due }
        topics { tag answered percent }
      }
    }
  }
`;

export const START_PRACTICE = `mutation StartPractice($host: String!) { startPractice(host: $host) { success } }`;

export const ANSWER_PRACTICE = `
  mutation AnswerPractice($input: ApiAnswerPracticeInput!) {
    answerPractice(input: $input) {
      streak { current best }
      session { day answered correct completed items { ${ITEM_FIELDS} } }
    }
  }
`;

export async function getMyPractice(): Promise<PracticeOverview | null> {
  const host = await resolveHost();
  try {
    const data = await studentRequest<{ myPractice: { practice: PracticeOverview } }>(MY_PRACTICE, { host });
    return data.myPractice.practice;
  } catch (error) {
    console.error('myPractice failed:', error instanceof Error ? error.message : error);
    return null;
  }
}
