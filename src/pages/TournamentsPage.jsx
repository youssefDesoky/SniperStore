import { useState } from "react";
import {
  addDoc,
  collection,
  doc,
  updateDoc
} from "firebase/firestore";
import { db } from "@/config/firebase";
import useCollection from "@/hooks/useCollection";
import useShift from "@/hooks/useShift";
import roundRobin from "@/utils/tournamentUtils";
import knockout from "@/utils/tournamentUtilsKnockout";
import PageHeader from "@/components/PageHeader";
import TournamentsPageSkeleton from "@/components/skeletons/TournamentsPageSkeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from "@/components/ui/dialog";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { dateId, fmtDateTime } from "@/utils/format";
import { Plus, Trophy, X, Crown, History } from "@/components/icons";
export default function TournamentsPage() {
  const { data: tournaments, loading: tournamentsLoading } = useCollection(
    "tournaments",
    "createdAt",
    "desc"
  );
  const { isOpen, loading, shifts } = useShift();
  const active = tournaments.filter((t) => t.status === "active");
  const past = tournaments.filter((t) => t.status === "completed");
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [format, setFormat] = useState("points");
  const [names, setNames] = useState(["", ""]);
  const [createErrors, setCreateErrors] = useState({});
  const setNameAt = (i, v) => setNames(names.map((n, idx) => idx === i ? v : n));
  const createTournament = async () => {
    const errs = {};
    if (!name.trim()) errs.name = "Tournament name is required";
    const clean = names.map((n) => n.trim()).filter(Boolean);
    if (clean.length < 2) errs.participants = "At least 2 participants are required";
    setCreateErrors(errs);
    if (Object.keys(errs).length > 0) return;
    if (!db || !isOpen) return;
    const participants = clean.map((n) => ({
      name: n,
      points: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      eliminated: false
    }));
    const matches = format === "knockout" ? knockout(clean) : roundRobin(clean, 0);
    await addDoc(collection(db, "tournaments"), {
      name: name.trim(),
      format,
      participants,
      matches,
      status: "active",
      winner: null,
      shiftId: dateId(),
      createdAt: Date.now(),
      completedAt: null
    });
    setCreateOpen(false);
    setName("");
    setNames(["", ""]);
  };
  const [matchCtx, setMatchCtx] = useState(null);
  const [s1, setS1] = useState("");
  const [s2, setS2] = useState("");
  const [scoreErrors, setScoreErrors] = useState({});
  const recordResult = async () => {
    const errs = {};
    if (s1 === "" || Number.isNaN(Number(s1))) errs.s1 = "Score is required";
    if (s2 === "" || Number.isNaN(Number(s2))) errs.s2 = "Score is required";
    if (matchCtx?.m?.round > 0 && Number(s1) === Number(s2) && s1 !== "" && s2 !== "") errs.draw = "Draws are not allowed in knockout matches";
    setScoreErrors(errs);
    if (Object.keys(errs).length > 0) return;
    if (!db || !matchCtx) return;
    const { t, m } = matchCtx;
    const a = Number(s1);
    const b = Number(s2);
    const isKnockoutMatch = m.round > 0;
    const winner = a === b ? isKnockoutMatch ? null : null : a > b ? m.p1 : m.p2;
    if (isKnockoutMatch && a === b) return;
    const draw = a === b;
    const participants = t.participants.map((p) => {
      if (p.name !== m.p1 && p.name !== m.p2) return p;
      const mine = p.name === m.p1 ? a : b;
      const theirs = p.name === m.p1 ? b : a;
      return {
        ...p,
        wins: p.wins + (mine > theirs ? 1 : 0),
        losses: p.losses + (mine < theirs ? 1 : 0),
        draws: p.draws + (draw ? 1 : 0),
        points: p.points + (mine > theirs ? 3 : draw ? 1 : 0),
        eliminated: isKnockoutMatch && mine < theirs ? true : p.eliminated
      };
    });
    let matches = t.matches.map(
      (x) => x.id === m.id ? { ...x, score1: a, score2: b, played: true, winner: draw ? "DRAW" : winner } : x
    );
    if (isKnockoutMatch && winner) {
      const roundMatches = matches.filter((x) => x.round === m.round);
      const idxInRound = roundMatches.findIndex((x) => x.id === m.id);
      const nextRound = matches.filter((x) => x.round === m.round + 1);
      const target = nextRound[Math.floor(idxInRound / 2)];
      if (target) {
        matches = matches.map(
          (x) => x.id === target.id ? {
            ...x,
            p1: idxInRound % 2 === 0 ? winner : x.p1,
            p2: idxInRound % 2 === 1 ? winner : x.p2
          } : x
        );
      }
    }
    if (t.format === "mixed") {
      const groupDone = matches.filter((x) => x.round === 0).every((x) => x.played);
      const hasKnockout = matches.some((x) => x.round > 0);
      if (groupDone && !hasKnockout) {
        const ranked = [...participants].sort(
          (x, y) => y.points - x.points || y.wins - x.wins
        );
        const seeds = ranked.slice(0, Math.min(4, ranked.length)).map((p) => p.name);
        matches = [...matches, ...knockout(seeds, 1)];
      }
    }
    let status = t.status;
    let champion = null;
    let completedAt = null;
    if (t.format !== "points") {
      const maxRound = Math.max(...matches.map((x) => x.round));
      const finals = matches.filter((x) => x.round === maxRound);
      if (finals.length === 1 && finals[0].played && finals[0].winner) {
        status = "completed";
        champion = finals[0].winner;
        completedAt = Date.now();
      }
    }
    await updateDoc(doc(db, "tournaments", t.id), {
      participants,
      matches,
      status,
      winner: champion,
      completedAt
    });
    setMatchCtx(null);
  };
  const [winnerConfirm, setWinnerConfirm] = useState(null);
  const declareWinner = async (t) => {
    if (!db) return;
    const ranked = [...t.participants].sort(
      (a, b) => b.points - a.points || b.wins - a.wins
    );
    const top = ranked[0];
    if (!top) return;
    setWinnerConfirm({ tournament: t, top });
  };
  const confirmDeclareWinner = async () => {
    if (!db || !winnerConfirm) return;
    const { tournament: t, top } = winnerConfirm;
    await updateDoc(doc(db, "tournaments", t.id), {
      status: "completed",
      winner: top.name,
      completedAt: Date.now()
    });
    setWinnerConfirm(null);
  };
  const sortedParticipants = (t) => [...t.participants].sort(
    (a, b) => b.points - a.points || b.wins - a.wins
  );
  const rounds = (t) => [...new Set(t.matches.map((m) => m.round))].sort((a, b) => a - b);
  if (tournamentsLoading) return <TournamentsPageSkeleton />;
  return <div>
      <PageHeader
    title="Tournaments"
    subtitle="Create, track & crown winners"
    action={<Button
      size="sm"
      disabled={!isOpen}
      onClick={() => setCreateOpen(true)}
    >
            <Plus className="mr-1 h-4 w-4" /> New tournament
          </Button>}
  />

      {!loading && !isOpen && <p className="mb-3 rounded-md bg-amber-500/10 px-3 py-2 text-xs text-amber-500">
          {!isOpen && shifts.some((s) => s.checkOut === null)
            ? `${shifts.find((s) => s.checkOut === null)?.employeeName} is currently checked in.`
            : "No active shift. Check in to create tournaments."}
        </p>}

      <div className="space-y-4">
        {active.map((t) => <div
    key={t.id}
    className="rounded-xl border border-border bg-card p-3"
  >
            <div className="flex items-start justify-between">
              <div>
                <p className="flex items-center gap-1.5 font-semibold">
                  <Trophy className="h-4 w-4 text-primary" /> {t.name}
                </p>
                <p className="text-xs capitalize text-muted-foreground">
                  {t.format} · {t.participants.length} players
                </p>
              </div>
              <Button
    size="sm"
    variant="outline"
    onClick={() => declareWinner(t)}
  >
                <Crown className="mr-1 h-3.5 w-3.5" /> Declare winner
              </Button>
            </div>

            <div className="mt-3 overflow-hidden rounded-lg border border-border">
              <table className="w-full text-xs">
                <thead className="bg-muted/60 text-muted-foreground">
                  <tr>
                    <th className="px-2 py-1.5 text-left">Player</th>
                    <th className="px-2 py-1.5">W</th>
                    <th className="px-2 py-1.5">D</th>
                    <th className="px-2 py-1.5">L</th>
                    <th className="px-2 py-1.5 font-bold">Pts</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedParticipants(t).map((p) => <tr
    key={p.name}
    className={`border-t border-border ${p.eliminated ? "opacity-40 line-through" : ""}`}
  >
                      <td className="px-2 py-1.5 text-left font-medium">
                        {p.name}
                      </td>
                      <td className="px-2 py-1.5 text-center">{p.wins}</td>
                      <td className="px-2 py-1.5 text-center">{p.draws}</td>
                      <td className="px-2 py-1.5 text-center">{p.losses}</td>
                      <td className="px-2 py-1.5 text-center font-bold">
                        {p.points}
                      </td>
                    </tr>)}
                </tbody>
              </table>
            </div>

            {rounds(t).map((r) => <div key={r} className="mt-3">
                <p className="mb-1 text-xs font-semibold text-muted-foreground">
                  {t.format === "knockout" ? r === Math.max(...rounds(t)) ? "Final" : `Round ${r}` : r === 0 ? t.format === "mixed" ? "Group stage" : "Matches" : r === Math.max(...rounds(t)) ? "Final" : `Knockout round ${r}`}
                </p>
                <div className="space-y-1.5">
                  {t.matches.filter((m) => m.round === r).map((m) => <div
    key={m.id}
    className="flex items-center justify-between rounded-lg bg-muted/40 px-2.5 py-1.5 text-sm"
  >
                        <span className="min-w-0 flex-1 truncate">
                          <b className={m.winner === m.p1 ? "text-primary" : ""}>
                            {m.p1}
                          </b>
                          <span className="mx-1.5 text-muted-foreground">
                            {m.played ? `${m.score1} \u2013 ${m.score2}` : "vs"}
                          </span>
                          <b className={m.winner === m.p2 ? "text-primary" : ""}>
                            {m.p2}
                          </b>
                        </span>
                        {!m.played && m.p1 !== "TBD" && m.p2 !== "TBD" && <Button
    size="sm"
    variant="outline"
    className="h-7 text-xs"
    onClick={() => {
      setMatchCtx({ t, m });
      setS1("");
      setS2("");
    }}
  >
                            Score
                          </Button>}
                      </div>)}
                </div>
              </div>)}
          </div>)}
        {active.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">
            No running tournaments.
          </p>}
      </div>

      <h2 className="mb-2 mt-6 flex items-center gap-2 text-sm font-semibold">
        <History className="h-4 w-4" /> Tournament history
      </h2>
      <div className="space-y-2">
        {past.map((t) => <div
    key={t.id}
    className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2.5 text-sm"
  >
            <div>
              <p className="font-medium">{t.name}</p>
              <p className="text-xs capitalize text-muted-foreground">
                {t.format} · ended {fmtDateTime(t.completedAt)}
              </p>
            </div>
            <span className="flex items-center gap-1 text-sm font-semibold text-amber-500">
              <Crown className="h-4 w-4" /> {t.winner}
            </span>
          </div>)}
        {past.length === 0 && <p className="text-xs text-muted-foreground">
            No past tournaments yet.
          </p>}
      </div>

      <Dialog open={createOpen} onOpenChange={(open) => {
        setCreateOpen(open);
        if (!open) setCreateErrors({});
      }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>New tournament</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Tournament name</Label>
              <Input
    value={name}
    onChange={(e) => {
      setName(e.target.value);
      if (createErrors.name) setCreateErrors({ ...createErrors, name: "" });
    }}
    placeholder="Friday FIFA Cup"
  />
              {createErrors.name && <p className="text-xs text-destructive">{createErrors.name}</p>}
            </div>
            <div className="space-y-1">
              <Label>Format</Label>
              <div className="grid grid-cols-3 gap-2">
                {["points", "knockout", "mixed"].map((f) => <Button
    key={f}
    size="sm"
    variant={format === f ? "default" : "outline"}
    className="capitalize"
    onClick={() => setFormat(f)}
  >
                    {f}
                  </Button>)}
              </div>
              <p className="text-xs text-muted-foreground">
                {format === "points" && "Round-robin. Win = 3 pts, draw = 1 pt. Most points wins."}
                {format === "knockout" && "Single elimination. Lose once and you are out."}
                {format === "mixed" && "Group stage, then top 4 advance to a knockout bracket."}
              </p>
            </div>
            <div className="space-y-1">
              <Label>Participants</Label>
              {createErrors.participants && <p className="text-xs text-destructive">{createErrors.participants}</p>}
              <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
                {names.map((n, i) => <div key={i} className="flex gap-1.5">
                    <Input
    value={n}
    onChange={(e) => setNameAt(i, e.target.value)}
    placeholder={`Player ${i + 1}`}
  />
                    {names.length > 2 && <Button
    size="icon"
    variant="ghost"
    className="shrink-0"
    onClick={() => setNames(names.filter((_, idx) => idx !== i))}
  >
                        <X className="h-4 w-4" />
                      </Button>}
                  </div>)}
              </div>
              <Button
    size="sm"
    variant="outline"
    className="w-full"
    onClick={() => setNames([...names, ""])}
  >
                <Plus className="mr-1 h-3.5 w-3.5" /> Add participant
              </Button>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={createTournament} className="w-full">
              Create tournament
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!matchCtx} onOpenChange={() => {
        setMatchCtx(null);
        setScoreErrors({});
      }}>
        <DialogContent className="max-w-xs">
          <DialogHeader>
            <DialogTitle>Record result</DialogTitle>
          </DialogHeader>
          {matchCtx && <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="flex-1 space-y-1 text-center">
                  <Label className="block truncate">{matchCtx.m.p1}</Label>
                  <Input
    type="number"
    min="0"
    value={s1}
    onChange={(e) => {
      setS1(e.target.value);
      if (scoreErrors.s1) setScoreErrors({ ...scoreErrors, s1: "" });
    }}
    className="text-center text-lg font-bold"
  />
                  {scoreErrors.s1 && <p className="text-xs text-destructive">{scoreErrors.s1}</p>}
                </div>
                <span className="pt-5 font-bold text-muted-foreground">–</span>
                <div className="flex-1 space-y-1 text-center">
                  <Label className="block truncate">{matchCtx.m.p2}</Label>
                  <Input
    type="number"
    min="0"
    value={s2}
    onChange={(e) => {
      setS2(e.target.value);
      if (scoreErrors.s2) setScoreErrors({ ...scoreErrors, s2: "" });
    }}
    className="text-center text-lg font-bold"
  />
                  {scoreErrors.s2 && <p className="text-xs text-destructive">{scoreErrors.s2}</p>}
                </div>
              </div>
              {scoreErrors.draw && <p className="rounded-md bg-destructive/10 px-3 py-2 text-center text-xs text-destructive">{scoreErrors.draw}</p>}
              {matchCtx.m.round > 0 && !scoreErrors.draw && <p className="text-center text-xs text-muted-foreground">
                  Knockout match: a draw is not allowed.
                </p>}
            </div>}
          <DialogFooter>
            <Button onClick={recordResult} className="w-full">
              Save result
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
    isOpen={!!winnerConfirm}
    variant="success"
    title="Declare Winner"
    confirmText="Confirm"
    cancelText="Cancel"
    onClose={() => setWinnerConfirm(null)}
    onConfirm={confirmDeclareWinner}
  >
        Declare <strong>{winnerConfirm?.top.name}</strong> the winner of &quot;{winnerConfirm?.tournament.name}&quot; ({winnerConfirm?.top.points} pts)?
      </ConfirmDialog>
    </div>;
}
