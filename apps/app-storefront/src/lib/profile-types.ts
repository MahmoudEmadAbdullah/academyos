export interface ProfileShare {
  enabled: boolean;
  token: string | null;
}

export interface StudentProfile {
  name: string | null;
  joinedAt: string;
  generatedAt: string;
  courses: {
    title: string;
    slug: string;
    cover: string | null;
    completed: number;
    total: number;
    finished: boolean;
    lastActivityAt: string | null;
  }[];
  certificates: { courseTitle: string; code: string; issuedAt: string }[];
  exams: {
    title: string;
    score: number;
    maxScore: number;
    at: string | null;
  }[];
  practice: {
    streak: number;
    bestStreak: number;
    answered: number;
    correct: number;
    topics: { tag: string; percent: number; answered: number }[];
  } | null;
}

export const profileHref = (token: string): string => `/profile/${encodeURIComponent(token)}`;
