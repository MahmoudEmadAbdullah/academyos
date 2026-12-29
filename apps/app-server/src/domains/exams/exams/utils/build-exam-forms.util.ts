import { QuestionDifficulty, QuestionType } from '@academyos/enums';

export interface PoolQuestion {
  id: string;
  type: QuestionType;
  difficulty: QuestionDifficulty;
  bank?: string | null;
}

export interface FormSlot {
  type: QuestionType;
  difficulty: QuestionDifficulty | null;
  bank?: string | null;
  count: number;
}

export interface SlotShortage extends FormSlot {
  available: number;
}

export interface BuiltForms {
  forms: string[][];
  shortages: SlotShortage[];
  overlap: number;
}

export function buildExamForms(
  pool: PoolQuestion[],
  slots: FormSlot[],
  formsCount: number,
  random: () => number = Math.random,
): BuiltForms {
  const matches = (slot: FormSlot) => (question: PoolQuestion) =>
    question.type === slot.type &&
    (slot.difficulty == null || question.difficulty === slot.difficulty) &&
    (!slot.bank || question.bank === slot.bank);

  const order = slots
    .map((slot, index) => ({
      slot,
      index,
      rank: (slot.bank ? 0 : 2) + (slot.difficulty ? 0 : 1),
    }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index);

  const shortages: SlotShortage[] = [];
  const taken = new Set<string>();
  for (const { slot } of order) {
    const candidates = pool.filter(
      (question) => matches(slot)(question) && !taken.has(question.id),
    );
    if (candidates.length < slot.count)
      shortages.push({ ...slot, available: candidates.length });
    candidates
      .slice(0, slot.count)
      .forEach((question) => taken.add(question.id));
  }
  if (shortages.length) return { forms: [], shortages, overlap: 0 };

  const used = new Map<string, number>();
  const forms: string[][] = [];

  for (let form = 0; form < formsCount; form++) {
    const bySlot: string[][] = slots.map(() => []);
    const inForm = new Set<string>();

    for (const { slot, index } of order) {
      const ranked = pool
        .filter(
          (question) => matches(slot)(question) && !inForm.has(question.id),
        )
        .map((question) => ({
          id: question.id,
          used: used.get(question.id) ?? 0,
          tie: random(),
        }))
        .sort((a, b) => a.used - b.used || a.tie - b.tie)
        .slice(0, slot.count);

      for (const { id } of ranked) {
        bySlot[index].push(id);
        inForm.add(id);
        used.set(id, (used.get(id) ?? 0) + 1);
      }
    }
    forms.push(bySlot.flat());
  }

  const total = forms.reduce((sum, form) => sum + form.length, 0);
  return { forms, shortages, overlap: total ? (total - used.size) / total : 0 };
}
