const TATWEEL = "ـ";
const LETTER = /[ء-غف-ي]/;
const MARK = /[ً-ٰٟ]/;
const NON_JOINING = new Set("ءآأؤإاةدذرزوىٱ".split(""));
const MIN_LETTERS = 4;

export function kashida(text: string, length = 1): string {
  if (length < 1) return text;
  return text.replace(/[ء-ٰٟ]+/g, (word) => stretchWord(word, length));
}

function stretchWord(word: string, length: number): string {
  if (word.includes(TATWEEL)) return word;

  const chars = [...word];
  const letters = chars.map((char, index) => (LETTER.test(char) ? index : -1)).filter((index) => index >= 0);
  if (letters.length < MIN_LETTERS) return word;

  const article = chars[letters[0]] === "ا" && chars[letters[1]] === "ل" ? 2 : 0;

  for (let position = letters.length - 2; position >= article; position--) {
    const current = chars[letters[position]];
    const next = chars[letters[position + 1]];
    if (NON_JOINING.has(current)) continue;
    if (current === "ل" && (next === "ا" || next === "أ" || next === "إ" || next === "آ")) continue;

    let insertAt = letters[position] + 1;
    while (insertAt < chars.length && MARK.test(chars[insertAt])) insertAt++;
    return chars.slice(0, insertAt).join("") + TATWEEL.repeat(length) + chars.slice(insertAt).join("");
  }
  return word;
}
