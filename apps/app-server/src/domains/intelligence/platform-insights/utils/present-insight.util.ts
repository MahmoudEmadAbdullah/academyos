import { PlatformInsightDocument } from '../schemas/platform-insight.schema';
import { LocalizedText, toLocalized } from './localized-text.util';

export interface PresentedInsight {
  _id: string;
  source: PlatformInsightDocument['source'];
  periodStart: string;
  periodEnd: string;
  stage: PlatformInsightDocument['stage'];
  scores: PlatformInsightDocument['scores'];
  numbers: Record<string, number>;
  summary: LocalizedText | null;
  insights: { title: LocalizedText; description: LocalizedText; severity: string }[];
  recommendations: { title: LocalizedText; reason: LocalizedText; action: string | null }[];
  createdAt: Date;
}

export const presentInsight = (insight: PlatformInsightDocument): PresentedInsight => {
  const insights: PresentedInsight['insights'] = [];
  for (const note of insight.insights ?? []) {
    const title = toLocalized(note.title);
    const description = toLocalized(note.description);
    if (title && description) insights.push({ title, description, severity: note.severity });
  }

  const recommendations: PresentedInsight['recommendations'] = [];
  for (const item of insight.recommendations ?? []) {
    const title = toLocalized(item.title);
    const reason = toLocalized(item.reason);
    if (title && reason) recommendations.push({ title, reason, action: item.action ?? null });
  }

  return {
    _id: String(insight._id),
    source: insight.source,
    periodStart: insight.periodStart,
    periodEnd: insight.periodEnd,
    stage: insight.stage,
    scores: insight.scores,
    numbers: insight.numbers,
    summary: toLocalized(insight.summary),
    insights,
    recommendations,
    createdAt: insight.createdAt ?? new Date(),
  };
};
