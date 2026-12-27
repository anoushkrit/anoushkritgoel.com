// BM25 keyword ranking over the passages in /ask-index.json.
// Plain JS because the browser and the Worker entry (worker.js) both use it.

const STOP = new Set(
  ("a an and are as at be been by can did do does for from had has have he her his how i in is it its me my of on or " +
    "she tell that the their them they this to was we were what when where which who why with work worked working you your " +
    "about any anoushkrit goel").split(" "),
);

function terms(text) {
  return (text.toLowerCase().match(/[a-z0-9]+/g) ?? [])
    .filter((w) => w.length > 1 && !STOP.has(w))
    .map((w) => (w.length > 4 ? w.replace(/(ations?|ings?|ed|es|s)$/, "") : w));
}

/**
 * @param {{title: string, url: string, text: string}[]} passages
 * @param {string} query
 * @param {number} [limit]
 */
export function search(passages, query, limit = 6) {
  const wanted = [...new Set(terms(query))];
  if (!wanted.length || !passages.length) return [];
  // A title counts three times: a project's name is the strongest hint.
  const docs = passages.map((p) => terms(`${p.title} ${p.title} ${p.title} ${p.text}`));
  const average = docs.reduce((sum, d) => sum + d.length, 0) / docs.length;
  const idf = new Map(
    wanted.map((t) => {
      const n = docs.filter((d) => d.includes(t)).length;
      return [t, Math.log(1 + (docs.length - n + 0.5) / (n + 0.5))];
    }),
  );
  const ranked = passages
    .map((passage, i) => {
      let score = 0;
      for (const t of wanted) {
        const tf = docs[i].filter((w) => w === t).length;
        if (tf) score += (idf.get(t) * tf * 2.2) / (tf + 1.2 * (0.25 + (0.75 * docs[i].length) / average));
      }
      return { ...passage, score };
    })
    .filter((p) => p.score > 0)
    .sort((a, b) => b.score - a.score);
  // At most two passages per page, so one long write-up does not fill the list.
  const seen = new Map();
  return ranked.filter((p) => (seen.set(p.url, (seen.get(p.url) ?? 0) + 1), seen.get(p.url) <= 2)).slice(0, limit);
}
