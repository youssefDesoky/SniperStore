import {jsxs as _jsxs, jsx as _jsx} from "react/jsx-runtime"; function _optionalChain(ops) { let lastAccessLHS = undefined; let value = ops[0]; let i = 1; while (i < ops.length) { const op = ops[i]; const fn = ops[i + 1]; i += 2; if ((op === 'optionalAccess' || op === 'optionalCall') && value == null) { return undefined; } if (op === 'access' || op === 'optionalAccess') { lastAccessLHS = value; value = fn(value); } else if (op === 'call' || op === 'optionalCall') { value = fn((...args) => value.call(lastAccessLHS, ...args)); lastAccessLHS = undefined; } } return value; }import { useState } from 'react';
import {
  addDoc,
  collection,
  doc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useCollection } from '@/hooks/useCollection';
import { useShift } from '@/hooks/useShift';
import PageHeader from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { fmtDateTime } from '@/lib/format';
import { uid } from '@/lib/format';






import { Plus, Trophy, X, Crown, History } from '@/components/icons';

// ---------- bracket / schedule generation ----------

function roundRobin(names, round = 0) {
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
        played: false,
      });
  return matches;
}

/** Single-elimination bracket. Slots yet unknown are filled with 'TBD'. */
function knockout(names, startRound = 1) {
  let size = 2;
  while (size < names.length) size *= 2;
  const slots = [...names];
  while (slots.length < size) slots.push('BYE');

  const matches = [];
  let round = startRound;
  let players = slots;
  while (players.length > 1) {
    const next = [];
    for (let i = 0; i < players.length; i += 2) {
      const [p1, p2] = [players[i], players[i + 1]];
      if (p2 === 'BYE') {
        next.push(p1); // auto-advance, no match created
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
        played: false,
      });
      next.push('TBD');
    }
    players = next;
    round++;
  }
  return matches;
}

export default function TournamentsPage() {
  const { data: tournaments } = useCollection(
    'tournaments',
    'createdAt',
    'desc',
  );
  const { shift, isOpen } = useShift();

  const active = tournaments.filter((t) => t.status === 'active');
  const past = tournaments.filter((t) => t.status === 'completed');

  // ---------- creation ----------
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [format, setFormat] = useState('points');
  const [names, setNames] = useState(['', '']);

  const setNameAt = (i, v) =>
    setNames(names.map((n, idx) => (idx === i ? v : n)));

  const createTournament = async () => {
    if (!db || !shift) return;
    const clean = names.map((n) => n.trim()).filter(Boolean);
    if (!name.trim() || clean.length < 2) return;
    const participants = clean.map((n) => ({
      name: n,
      points: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      eliminated: false,
    }));
    const matches =
      format === 'knockout' ? knockout(clean) : roundRobin(clean, 0);
    await addDoc(collection(db, 'tournaments'), {
      name: name.trim(),
      format,
      participants,
      matches,
      status: 'active',
      winner: null,
      shiftId: shift.id,
      createdAt: Date.now(),
      completedAt: null,
    });
    setCreateOpen(false);
    setName('');
    setNames(['', '']);
  };

  // ---------- result recording ----------
  const [matchCtx, setMatchCtx] = useState


(null);
  const [s1, setS1] = useState('');
  const [s2, setS2] = useState('');

  const recordResult = async () => {
    if (!db || !matchCtx) return;
    const { t, m } = matchCtx;
    const a = Number(s1);
    const b = Number(s2);
    if (Number.isNaN(a) || Number.isNaN(b)) return;
    const isKnockoutMatch = m.round > 0; // round 0 = group/points stage
    const winner = a === b ? (isKnockoutMatch ? null : null) : a > b ? m.p1 : m.p2;
    if (isKnockoutMatch && a === b) return; // knockout needs a winner
    const draw = a === b;

    // Update participant stats.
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
        eliminated: isKnockoutMatch && mine < theirs ? true : p.eliminated,
      };
    });

    // Mark the match played and propagate the winner in knockout rounds.
    let matches = t.matches.map((x) =>
      x.id === m.id
        ? { ...x, score1: a, score2: b, played: true, winner: draw ? 'DRAW' : winner }
        : x,
    );
    if (isKnockoutMatch && winner) {
      const roundMatches = matches.filter((x) => x.round === m.round);
      const idxInRound = roundMatches.findIndex((x) => x.id === m.id);
      const nextRound = matches.filter((x) => x.round === m.round + 1);
      const target = nextRound[Math.floor(idxInRound / 2)];
      if (target) {
        matches = matches.map((x) =>
          x.id === target.id
            ? {
                ...x,
                p1: idxInRound % 2 === 0 ? winner : x.p1,
                p2: idxInRound % 2 === 1 ? winner : x.p2,
              }
            : x,
        );
      }
    }

    // Mixed format: once the group stage (round 0) is done, seed the
    // knockout with the top 4 by points.
    if (t.format === 'mixed') {
      const groupDone = matches
        .filter((x) => x.round === 0)
        .every((x) => x.played);
      const hasKnockout = matches.some((x) => x.round > 0);
      if (groupDone && !hasKnockout) {
        const ranked = [...participants].sort(
          (x, y) => y.points - x.points || y.wins - x.wins,
        );
        const seeds = ranked.slice(0, Math.min(4, ranked.length)).map((p) => p.name);
        matches = [...matches, ...knockout(seeds, 1)];
      }
    }

    // Knockout / mixed: the winner of the last-round match wins it all.
    let status = t.status;
    let champion = null;
    let completedAt = null;
    if (t.format !== 'points') {
      const maxRound = Math.max(...matches.map((x) => x.round));
      const finals = matches.filter((x) => x.round === maxRound);
      if (finals.length === 1 && finals[0].played && finals[0].winner) {
        status = 'completed';
        champion = finals[0].winner;
        completedAt = Date.now();
      }
    }

    await updateDoc(doc(db, 'tournaments', t.id), {
      participants,
      matches,
      status,
      winner: champion,
      completedAt,
    });
    setMatchCtx(null);
  };

  // ---------- declare winner (points format / manual) ----------
  const [winnerConfirm, setWinnerConfirm] = useState(null);

  const declareWinner = async (t) => {
    if (!db) return;
    const ranked = [...t.participants].sort(
      (a, b) => b.points - a.points || b.wins - a.wins,
    );
    const top = ranked[0];
    if (!top) return;
    setWinnerConfirm({ tournament: t, top });
  };

  const confirmDeclareWinner = async () => {
    if (!db || !winnerConfirm) return;
    const { tournament: t, top } = winnerConfirm;
    await updateDoc(doc(db, 'tournaments', t.id), {
      status: 'completed',
      winner: top.name,
      completedAt: Date.now(),
    });
    setWinnerConfirm(null);
  };

  const sortedParticipants = (t) =>
    [...t.participants].sort(
      (a, b) => b.points - a.points || b.wins - a.wins,
    );

  const rounds = (t) =>
    [...new Set(t.matches.map((m) => m.round))].sort((a, b) => a - b);

  return (
    _jsxs('div', { children: [
      _jsx(PageHeader, {
        title: "Tournaments",
        subtitle: "Create, track & crown winners"    ,
        action: 
          _jsxs(Button, {
            size: "sm",
            disabled: !isOpen,
            onClick: () => setCreateOpen(true),
 children: [
            _jsx(Plus, { className: "mr-1 h-4 w-4"  ,} ), " New tournament"
          ]})
        ,}
      )

      , !isOpen && (
        _jsx('p', { className: "mb-3 rounded-md bg-amber-500/10 px-3 py-2 text-xs text-amber-500"      , children: "No active shift — check in to create tournaments."

        })
      )

      /* Active tournaments */
      , _jsxs('div', { className: "space-y-4", children: [
        active.map((t) => (
          _jsxs('div', {

            className: "rounded-xl border border-border bg-card p-3"    ,
 children: [
            _jsxs('div', { className: "flex items-start justify-between"  , children: [
              _jsxs('div', { children: [
                _jsxs('p', { className: "flex items-center gap-1.5 font-semibold"   , children: [
                  _jsx(Trophy, { className: "h-4 w-4 text-primary"  ,} ), " " , t.name
                ]})
                , _jsxs('p', { className: "text-xs capitalize text-muted-foreground"  , children: [
                  t.format, " · "  , t.participants.length, " players"
                ]})
              ]})
              , _jsxs(Button, {
                size: "sm",
                variant: "outline",
                onClick: () => declareWinner(t),
 children: [
                _jsx(Crown, { className: "mr-1 h-3.5 w-3.5"  ,} ), " Declare winner"
              ]})
            ]})

            /* Standings */
            , _jsx('div', { className: "mt-3 overflow-hidden rounded-lg border border-border"    , children: 
              _jsxs('table', { className: "w-full text-xs" , children: [
                _jsx('thead', { className: "bg-muted/60 text-muted-foreground" , children: 
                  _jsxs('tr', { children: [
                    _jsx('th', { className: "px-2 py-1.5 text-left"  , children: "Player"})
                    , _jsx('th', { className: "px-2 py-1.5" , children: "W"})
                    , _jsx('th', { className: "px-2 py-1.5" , children: "D"})
                    , _jsx('th', { className: "px-2 py-1.5" , children: "L"})
                    , _jsx('th', { className: "px-2 py-1.5 font-bold"  , children: "Pts"})
                  ]})
                })
                , _jsx('tbody', { children: 
                  sortedParticipants(t).map((p) => (
                    _jsxs('tr', {

                      className: `border-t border-border ${
                        p.eliminated ? 'opacity-40 line-through' : ''
                      }`,
 children: [
                      _jsx('td', { className: "px-2 py-1.5 text-left font-medium"   , children: 
                        p.name
                      })
                      , _jsx('td', { className: "px-2 py-1.5 text-center"  , children: p.wins})
                      , _jsx('td', { className: "px-2 py-1.5 text-center"  , children: p.draws})
                      , _jsx('td', { className: "px-2 py-1.5 text-center"  , children: p.losses})
                      , _jsx('td', { className: "px-2 py-1.5 text-center font-bold"   , children: 
                        p.points
                      })
                    ]}, p.name)
                  ))
                })
              ]})
            })

            /* Matches grouped by round */
            , rounds(t).map((r) => (
              _jsxs('div', { className: "mt-3", children: [
                _jsx('p', { className: "mb-1 text-xs font-semibold text-muted-foreground"   , children: 
                  t.format === 'knockout'
                    ? r === Math.max(...rounds(t))
                      ? 'Final'
                      : `Round ${r}`
                    : r === 0
                      ? t.format === 'mixed'
                        ? 'Group stage'
                        : 'Matches'
                      : r === Math.max(...rounds(t))
                        ? 'Final'
                        : `Knockout round ${r}`
                })
                , _jsx('div', { className: "space-y-1.5", children: 
                  t.matches
                    .filter((m) => m.round === r)
                    .map((m) => (
                      _jsxs('div', {

                        className: "flex items-center justify-between rounded-lg bg-muted/40 px-2.5 py-1.5 text-sm"       ,
 children: [
                        _jsxs('span', { className: "min-w-0 flex-1 truncate"  , children: [
                          _jsx('b', { className: m.winner === m.p1 ? 'text-primary' : '', children: 
                            m.p1
                          })
                          , _jsx('span', { className: "mx-1.5 text-muted-foreground" , children: 
                            m.played
                              ? `${m.score1} – ${m.score2}`
                              : 'vs'
                          })
                          , _jsx('b', { className: m.winner === m.p2 ? 'text-primary' : '', children: 
                            m.p2
                          })
                        ]})
                        , !m.played && m.p1 !== 'TBD' && m.p2 !== 'TBD' && (
                          _jsx(Button, {
                            size: "sm",
                            variant: "outline",
                            className: "h-7 text-xs" ,
                            onClick: () => {
                              setMatchCtx({ t, m });
                              setS1('');
                              setS2('');
                            },
 children: "Score"

                          })
                        )
                      ]}, m.id)
                    ))
                })
              ]}, r)
            ))
          ]}, t.id)
        ))
        , active.length === 0 && (
          _jsx('p', { className: "py-8 text-center text-sm text-muted-foreground"   , children: "No running tournaments."

          })
        )
      ]})

      /* History */
      , _jsxs('h2', { className: "mb-2 mt-6 flex items-center gap-2 text-sm font-semibold"      , children: [
        _jsx(History, { className: "h-4 w-4" ,} ), " Tournament history"
      ]})
      , _jsxs('div', { className: "space-y-2", children: [
        past.map((t) => (
          _jsxs('div', {

            className: "flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2.5 text-sm"         ,
 children: [
            _jsxs('div', { children: [
              _jsx('p', { className: "font-medium", children: t.name})
              , _jsxs('p', { className: "text-xs capitalize text-muted-foreground"  , children: [
                t.format, " · ended "   , fmtDateTime(t.completedAt)
              ]})
            ]})
            , _jsxs('span', { className: "flex items-center gap-1 text-sm font-semibold text-amber-500"     , children: [
              _jsx(Crown, { className: "h-4 w-4" ,} ), " " , t.winner
            ]})
          ]}, t.id)
        ))
        , past.length === 0 && (
          _jsx('p', { className: "text-xs text-muted-foreground" , children: "No past tournaments yet."

          })
        )
      ]})

      /* Create dialog */
      , _jsx(Dialog, { open: createOpen, onOpenChange: setCreateOpen, children: 
        _jsxs(DialogContent, { className: "max-w-sm", children: [
          _jsx(DialogHeader, { children: 
            _jsx(DialogTitle, { children: "New tournament" })
          })
          , _jsxs('div', { className: "space-y-3", children: [
            _jsxs('div', { className: "space-y-1", children: [
              _jsx(Label, { children: "Tournament name" })
              , _jsx(Input, {
                value: name,
                onChange: (e) => setName(e.target.value),
                placeholder: "Friday FIFA Cup"  ,}
              )
            ]})
            , _jsxs('div', { className: "space-y-1", children: [
              _jsx(Label, { children: "Format"})
              , _jsx('div', { className: "grid grid-cols-3 gap-2"  , children: 
                (['points', 'knockout', 'mixed'] ).map((f) => (
                  _jsx(Button, {

                    size: "sm",
                    variant: format === f ? 'default' : 'outline',
                    className: "capitalize",
                    onClick: () => setFormat(f),
 children: 
                    f
                  }, f)
                ))
              })
              , _jsxs('p', { className: "text-xs text-muted-foreground" , children: [
                format === 'points' &&
                  'Round-robin. Win = 3 pts, draw = 1 pt. Most points wins.'
                , format === 'knockout' &&
                  'Single elimination. Lose once and you are out.'
                , format === 'mixed' &&
                  'Group stage, then top 4 advance to a knockout bracket.'
              ]})
            ]})
            , _jsxs('div', { className: "space-y-1", children: [
              _jsx(Label, { children: "Participants"})
              , _jsx('div', { className: "max-h-44 space-y-1.5 overflow-y-auto pr-1"   , children: 
                names.map((n, i) => (
                  _jsxs('div', { className: "flex gap-1.5" , children: [
                    _jsx(Input, {
                      value: n,
                      onChange: (e) => setNameAt(i, e.target.value),
                      placeholder: `Player ${i + 1}`,}
                    )
                    , names.length > 2 && (
                      _jsx(Button, {
                        size: "icon",
                        variant: "ghost",
                        className: "shrink-0",
                        onClick: () =>
                          setNames(names.filter((_, idx) => idx !== i))
                        ,
 children: 
                        _jsx(X, { className: "h-4 w-4" ,} )
                      })
                    )
                  ]}, i)
                ))
              })
              , _jsxs(Button, {
                size: "sm",
                variant: "outline",
                className: "w-full",
                onClick: () => setNames([...names, '']),
 children: [
                _jsx(Plus, { className: "mr-1 h-3.5 w-3.5"  ,} ), " Add participant"
              ]})
            ]})
          ]})
          , _jsx(DialogFooter, { children: 
            _jsx(Button, { onClick: createTournament, className: "w-full", children: "Create tournament"

            })
          })
        ]})
      })

      /* Score dialog */
      , _jsx(Dialog, { open: !!matchCtx, onOpenChange: () => setMatchCtx(null), children: 
        _jsxs(DialogContent, { className: "max-w-xs", children: [
          _jsx(DialogHeader, { children: 
            _jsx(DialogTitle, { children: "Record result" })
          })
          , matchCtx && (
            _jsxs('div', { className: "space-y-4", children: [
              _jsxs('div', { className: "flex items-center gap-2"  , children: [
                _jsxs('div', { className: "flex-1 space-y-1 text-center"  , children: [
                  _jsx(Label, { className: "block truncate" , children: matchCtx.m.p1})
                  , _jsx(Input, {
                    type: "number",
                    min: "0",
                    value: s1,
                    onChange: (e) => setS1(e.target.value),
                    className: "text-center text-lg font-bold"  ,}
                  )
                ]})
                , _jsx('span', { className: "pt-5 font-bold text-muted-foreground"  , children: "–"})
                , _jsxs('div', { className: "flex-1 space-y-1 text-center"  , children: [
                  _jsx(Label, { className: "block truncate" , children: matchCtx.m.p2})
                  , _jsx(Input, {
                    type: "number",
                    min: "0",
                    value: s2,
                    onChange: (e) => setS2(e.target.value),
                    className: "text-center text-lg font-bold"  ,}
                  )
                ]})
              ]})
              , matchCtx.m.round > 0 && (
                _jsx('p', { className: "text-center text-xs text-muted-foreground"  , children: "Knockout match — a draw is not allowed."

                })
              )
            ]})
          )
          , _jsx(DialogFooter, { children: 
            _jsx(Button, { onClick: recordResult, className: "w-full", children: "Save result"

            })
          })
        ]})
      })

      , _jsxs(ConfirmDialog, {
        isOpen: !!winnerConfirm,
        variant: "success",
        title: "Declare Winner" ,
        confirmText: "Confirm",
        cancelText: "Cancel",
        onClose: () => setWinnerConfirm(null),
        onConfirm: confirmDeclareWinner,
 children: ["Declare "
         , _jsx('strong', { children: _optionalChain([winnerConfirm, 'optionalAccess', _2 => _2.top, 'access', _3 => _3.name])}), " the winner of \""    , _optionalChain([winnerConfirm, 'optionalAccess', _4 => _4.tournament, 'access', _5 => _5.name]), "\" (" , _optionalChain([winnerConfirm, 'optionalAccess', _6 => _6.top, 'access', _7 => _7.points]), " pts)?"
      ]})
    ]})
  );
}
