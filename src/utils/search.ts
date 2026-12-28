const normalize = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}.]/gu, '');

/** 띄어쓴 낱말이 모두 들어 있는지 본다. 대소문자, 띄어쓰기, 기호는 따지지 않는다. */
export const matchesWords = (query: string, ...targets: string[]): boolean => {
  const target = targets.map(normalize).join(' ');
  return query.split(/\s+/).map(normalize).every(word => target.includes(word));
};
