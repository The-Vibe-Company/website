/** Case and accents out of the way. */
export const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** The first finds, one per place before a second from the same place. */
export function firsts(finds: number[], place: (find: number) => number, max: number) {
  const seen = new Map<number, number>();
  return finds
    .map((find) => {
      const turn = seen.get(place(find)) ?? 0;
      seen.set(place(find), turn + 1);
      return { find, turn };
    })
    .sort((a, b) => a.turn - b.turn)
    .slice(0, max)
    .map(({ find }) => find)
    .sort((a, b) => a - b);
}

/** Whether a folded text holds every word of the query, in any order. */
export function matcher(query: string) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  return (folded: string) => words.every((word) => folded.includes(word));
}

/** Search folded labels once. A matching dataset is a suggestion, not a match
 * for each of its figures. Only the matching rays light up on the dial. */
export function searchHub(
  index: {
    sets: { topic: string; text: string }[];
    rays: { set: number; text: string }[];
  },
  query: string,
  topic: string,
) {
  const found = matcher(query);
  const asked = query.trim() !== "";
  const open = index.sets.map((set) => !topic || set.topic === topic);
  const shown = index.sets.map(({ text }, i) => open[i] && found(text));
  const hits: number[] = [];
  const lit = index.rays.map(({ set, text }, i) => {
    if (!open[set] || !found(text)) return false;
    shown[set] = true;
    if (asked) hits.push(i);
    return true;
  });
  return { lit, shown, hits, narrowed: asked || topic !== "" };
}
