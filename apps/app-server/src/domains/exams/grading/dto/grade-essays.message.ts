export interface GradeEssaysMessage {
  exam: string;
  form: string;
  question: string;
  items: Array<{ hash: string; text: string }>;
}
