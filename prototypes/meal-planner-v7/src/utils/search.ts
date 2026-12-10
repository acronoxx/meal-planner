// Accent and case insensitive search.

export function normalize(text: string): string {
  return text
    .toLocaleLowerCase("fr")
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

export function tokens(query: string): string[] {
  return normalize(query).split(/\s+/).filter(Boolean);
}

export function matches(text: string, queryTokens: string[]): boolean {
  return queryTokens.every((t) => text.includes(t));
}
