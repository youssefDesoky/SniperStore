import { uid } from "@/utils/format";
export default function roundRobin(names, round = 0) {
  const matches = [];
  for (let i = 0; i < names.length; i++)
    for (let j = i + 1; j < names.length; j++)
      matches.push({
        id: uid(),
        p1: names[i],
        p2: names[j],
        score1: null,
        score2: null,
        winner: null,
        round,
        played: false
      });
  return matches;
}
