const normalize = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}.]/gu, '');

/** 찾을 글을 견주기 좋게 다듬는다. 대소문자, 띄어쓰기, 기호는 따지지 않는다. */
export const toSearchText = (...targets: string[]): string => targets.map(normalize).join(' ');

/** 띄어쓴 낱말이 모두 들어 있는지 본다. 다듬어 둔 글이 많을 때 쓴다. */
export const createMatcher = (query: string): ((searchText: string) => boolean) => {
  const words = query.split(/\s+/).map(normalize);
  return searchText => words.every(word => searchText.includes(word));
};

/** 띄어쓴 낱말이 모두 들어 있는지 본다. */
export const matchesWords = (query: string, ...targets: string[]): boolean =>
  createMatcher(query)(toSearchText(...targets));
