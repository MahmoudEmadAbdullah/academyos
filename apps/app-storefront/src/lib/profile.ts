import { cache } from 'react';
import { gql } from './api';
import { resolveHost } from './host';
import { MY_PROFILE_SHARE, STUDENT_PROFILE } from './queries';
import { studentRequest } from './student-session';
import type { ProfileShare, StudentProfile } from './profile-types';

export type { ProfileShare, StudentProfile } from './profile-types';

export const getMyProfileShare = cache(async (): Promise<ProfileShare | null> => {
  try {
    const data = await studentRequest<{ myProfileShare: ProfileShare }>(MY_PROFILE_SHARE, { host: await resolveHost() });
    return data.myProfileShare;
  } catch {
    return null;
  }
});

export const getStudentProfile = cache(async (token: string): Promise<StudentProfile | null> => {
  try {
    const data = await gql<{
      studentProfile: { success: boolean; profile: StudentProfile | null };
    }>(STUDENT_PROFILE, {
      variables: { host: await resolveHost(), token },
      revalidate: 0,
    });
    return data.studentProfile.profile;
  } catch {
    return null;
  }
});
