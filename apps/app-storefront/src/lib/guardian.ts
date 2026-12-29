import 'server-only';
import { ApiError } from './api';
import type { GuardianChild, GuardianHome, GuardianReport, GuardianReports, MyGuardian } from './guardian-types';
import { guardianRequest } from './guardian-session';
import { resolveHost } from './host';
import { cache } from 'react';
import { MY_GUARDIAN } from './queries';
import { studentRequest } from './student-session';

export const START_GUARDIAN_AUTH = `mutation StartGuardianAuth($input: ApiStartStudentAuthInput!) { startGuardianAuth(input: $input) { otpId } }`;
export const COMPLETE_GUARDIAN_AUTH = `mutation CompleteGuardianAuth($input: ApiCompleteStudentAuthInput!) { completeGuardianAuth(input: $input) { tokens { accessToken refreshToken } } }`;
export const REFRESH_GUARDIAN_SESSION = `mutation RefreshGuardianSession($refreshToken: String) { refreshGuardianSession(refreshToken: $refreshToken) { tokens { accessToken refreshToken } } }`;
export const REQUEST_GUARDIAN_LINK = `mutation RequestGuardianLink($input: ApiRequestGuardianLinkInput!) { requestGuardianLink(input: $input) { message } }`;

const GUARDIAN_HOME = `query GuardianHome($host: String!) { guardianHome(host: $host) { email pending children { link name } } }`;
const GUARDIAN_CHILD = `
  query GuardianChild($host: String!, $link: ID!) {
    guardianChild(host: $host, link: $link) {
      name
      today { title startsAt durationMin place online cancelled }
      attendance { present late absent excused recent { title startsAt status lateMinutes } }
      courses { title completed total lessons { title kind opened coverage completed homework } }
      assessments { title homework state score maxScore closesAt }
    }
  }
`;

export const SET_GUARDIAN_REPORT_EMAIL = `mutation SetGuardianReportEmail($host: String!, $muted: Boolean!) { setGuardianReportEmail(host: $host, muted: $muted) { message } }`;

const GUARDIAN_REPORTS = `query GuardianReports($host: String!) { guardianReports(host: $host) { emailMuted reports { _id day children opened } } }`;
const REPORT_ITEM = `title homework score maxScore closesAt`;
const PERIOD = `from to present late absent excused attendanceRate lessons results average submitted missed`;
const GUARDIAN_REPORT = `
  query GuardianReport($host: String!, $report: ID!) {
    guardianReport(host: $host, report: $report) {
      report {
        _id day from to
        children {
          name
          attendance { title startsAt status lateMinutes }
          lessons { title course }
          results { ${REPORT_ITEM} }
          submitted { ${REPORT_ITEM} }
          missed { ${REPORT_ITEM} }
          due { ${REPORT_ITEM} }
          updates { kind title date statusFrom statusTo scoreFrom scoreTo maxScore }
          weekly { ${PERIOD} }
          monthly { ${PERIOD} }
        }
      }
    }
  }
`;

export async function getGuardianReports(): Promise<GuardianReports> {
  const data = await guardianRequest<{ guardianReports: GuardianReports }>(GUARDIAN_REPORTS, { host: await resolveHost() });
  return data.guardianReports;
}

export async function getGuardianReport(id: string): Promise<GuardianReport | null> {
  try {
    const data = await guardianRequest<{ guardianReport: { report: GuardianReport } }>(GUARDIAN_REPORT, { host: await resolveHost(), report: id });
    return data.guardianReport.report;
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) return null;
    throw error;
  }
}

export async function getGuardianHome(): Promise<GuardianHome> {
  const data = await guardianRequest<{ guardianHome: GuardianHome }>(GUARDIAN_HOME, { host: await resolveHost() });
  return data.guardianHome;
}

export async function getGuardianChild(link: string): Promise<GuardianChild | null> {
  try {
    const data = await guardianRequest<{ guardianChild: GuardianChild }>(GUARDIAN_CHILD, { host: await resolveHost(), link });
    return data.guardianChild;
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) return null;
    throw error;
  }
}

export const getMyGuardian = cache(async (): Promise<MyGuardian | null> => {
  try {
    const data = await studentRequest<{ myGuardian: { data: MyGuardian | null } }>(MY_GUARDIAN, { host: await resolveHost() });
    return data.myGuardian.data;
  } catch {
    return null;
  }
});
