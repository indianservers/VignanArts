export function fuzzy(candidate: string, query: string) {
  const normalized = (value: string) => value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
  const corpus = normalized(candidate);
  return normalized(query).trim().split(/\s+/).reduce((score, word) => {
    if (!word || score < 0) return score;
    const direct = corpus.indexOf(word);
    if (direct >= 0) return score + 20 - Math.min(18, direct / 15);
    if (word.length >= 4 && corpus.split(/[^\p{L}\p{N}]+/u).some(token => oneEditAway(token, word))) return score + 12;
    let position = 0;
    for (const char of word) {
      position = corpus.indexOf(char, position);
      if (position < 0) return -1;
      position++;
    }
    return word.length > 2 ? score + 0.5 : -1;
  }, 0);
}
function oneEditAway(a: string, b: string) {
  if (Math.abs(a.length - b.length)>1) return false;
  let i=0;
  while(i<a.length && a[i]===b[i]) i++;
  if(a.length===b.length) return a.slice(i+1)===b.slice(i+1);
  return a.length>b.length?a.slice(i+1)===b.slice(i):a.slice(i)===b.slice(i+1);
}
