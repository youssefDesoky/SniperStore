import { uid } from "@/utils/format";
export default function knockout(names, startRound = 1) {
  let size = 2;
  while (size < names.length) size *= 2;
  const slots = [...names];
  while (slots.length < size) slots.push("BYE");
  const matches = [];
  let round = startRound;
  let players = slots;
  while (players.length > 1) {
    const next = [];
    for (let i = 0; i < players.length; i += 2) {
      const [p1, p2] = [players[i], players[i + 1]];
      if (p2 === "BYE") {
        next.push(p1);
        continue;
      }
      matches.push({
        id: uid(),
        p1,
        p2,
        score1: null,
        score2: null,
        winner: null,
        round,
        played: false
      });
      next.push("TBD");
    }
    players = next;
    round++;
  }
  return matches;
}
