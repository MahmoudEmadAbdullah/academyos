const normalize = (word: string): string =>
  word
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/^(وال|بال|لل|ال)(?=.{3,})/, '');

const STOP = new Set(
  [
    'من',
    'في',
    'على',
    'عن',
    'الى',
    'اللي',
    'هات',
    'عايز',
    'وريني',
    'اعرض',
    'كل',
    'ايه',
    'كام',
    'لي',
    'عندي',
    'دي',
    'ده',
    'او',
    'the',
    'of',
    'to',
    'my',
    'me',
    'show',
    'get',
    'list',
  ].map(normalize),
);

const DIACRITICS = /[\u064B-\u0652\u0640]/g;

export const tokenize = (text: string): string[] =>
  text
    .replace(DIACRITICS, '')
    .split(/[^\p{L}\p{N}]+/u)
    .map(normalize)
    .filter((word) => word.length > 1 && !STOP.has(word));

const stem = (word: string): string =>
  word.length > 4 ? word.slice(0, 4) : word;

export interface LexicalDocument<T> {
  item: T;
  name: string;
  text: string;
}

export function rankLexically<T>(
  query: string,
  documents: LexicalDocument<T>[],
  topK: number,
): { item: T; score: number }[] {
  const terms = [...new Set(tokenize(query).map(stem))];
  if (!terms.length) return [];

  const indexed = documents.map((doc) => ({
    doc,
    name: new Set(tokenize(splitCamel(doc.name)).map(stem)),
    text: new Set(tokenize(doc.text).map(stem)),
  }));
  const weight = (term: string): number => {
    const hits = indexed.filter(
      (entry) => entry.text.has(term) || entry.name.has(term),
    ).length;
    return hits ? Math.log(1 + documents.length / hits) : 0;
  };

  return indexed
    .map((entry) => ({
      item: entry.doc.item,
      score: terms.reduce(
        (sum, term) =>
          sum +
          (entry.name.has(term) ? 2 : entry.text.has(term) ? 1 : 0) *
            weight(term),
        0,
      ),
    }))
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

const splitCamel = (name: string): string =>
  name.replace(/([a-z])([A-Z])/g, '$1 $2');
