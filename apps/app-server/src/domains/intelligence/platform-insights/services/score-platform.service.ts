import { Injectable } from '@nestjs/common';

export interface ScoreInput {
  coursesPublished: number;
  studentsTotal: number;
  visits30: number;
  enrollments30: number;
  activeLearners30: number;
  lessonsStarted30: number;
  lessonsCompleted30: number;
}

export interface PlatformScores {
  overall: number | null;
  content: number | null;
  traffic: number | null;
  conversion: number | null;
  engagement: number | null;
  completion: number | null;
}

const clamp = (value: number): number => Math.max(0, Math.min(100, Math.round(value)));

const CONTENT_STEPS = [0, 50, 70, 85, 95, 100];

@Injectable()
export class ScorePlatformService {
  execute(input: ScoreInput): PlatformScores {
    const content = CONTENT_STEPS[Math.min(input.coursesPublished, CONTENT_STEPS.length - 1)];

    const traffic = clamp((Math.log10(1 + input.visits30) / Math.log10(1 + 1000)) * 100);

    const conversion = input.visits30 > 0 ? clamp((input.enrollments30 / input.visits30 / 0.1) * 100) : null;

    const engagement =
      input.studentsTotal > 0 ? clamp((input.activeLearners30 / input.studentsTotal / 0.5) * 100) : null;

    const completion =
      input.lessonsStarted30 > 0 ? clamp((input.lessonsCompleted30 / input.lessonsStarted30) * 100) : null;

    const known = [content, traffic, conversion, engagement, completion].filter(
      (score): score is number => score !== null,
    );

    return {
      overall: known.length ? clamp(known.reduce((sum, score) => sum + score, 0) / known.length) : null,
      content,
      traffic,
      conversion,
      engagement,
      completion,
    };
  }
}
