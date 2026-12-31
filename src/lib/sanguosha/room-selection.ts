import { createDeck, shuffled, type RandomIndex } from "./deck";
import { createGame, startPreparedGame } from "./engine";
import { ENABLED_GENERALS, type GeneralId } from "./skills";
import { identityRoles, type Team } from "./modes";
import type { Room, RoomAction, Seat } from "./room";
import { sgsError, type SgsKey } from "./messages";
import type { CommonKey } from "../i18n/common";
import type { Params } from "../i18n/core";

export interface ModeSelection {
  kind: "duel" | "landlord" | "two-v-two" | "three-v-three";
  stage: "draft" | "lineup" | "bid" | "choose" | "first";
  teams: Record<string, Team>;
  leaders: Partial<Record<Team, string>>;
  pool: GeneralId[];
  picks: Record<string, GeneralId[]>;
  lineups: Record<string, GeneralId[]>;
  draft: string[];
  cursor: number;
  bids: { id: string; score: number }[];
  chooser: string;
  comparison: { id: string; rank: number }[];
}
function check(ok: unknown, key: SgsKey | CommonKey, params?: Params): asserts ok {
  if (!ok) throw sgsError(key, params);
}
const modeOf = (r: Room) => r.mode ?? "identity";
export function roomCount(r: Room) {
  return r.playerCount ?? 5;
}
/** Compare independent public setup cards; these are not removed from the game deck. */
function compare(ids: string[], random: RandomIndex) {
  let contenders = [...ids];
  const comparison: { id: string; rank: number }[] = [];
  let cards = shuffled(createDeck(false), random);
  while (contenders.length > 1) {
    if (cards.length < contenders.length) cards = shuffled(createDeck(false), random);
    const round = contenders.map((id) => ({ id, rank: cards.shift()!.rank }));
    comparison.push(...round);
    const high = Math.max(...round.map((x) => x.rank));
    contenders = round.filter((x) => x.rank === high).map((x) => x.id);
  }
  return { winner: contenders[0], comparison };
}
function activate(r: Room, random: RandomIndex, first?: string, deferStart = false) {
  const m = r.modeSelection;
  r.game = createGame(
    r.players.map((s) => ({ id: s.id, name: s.name, general: s.general! })),
    r.includeEx,
    random,
    {
      roles: r.players.map((s) => s.role!),
      mode: r.mode,
      dualRenegade: r.dualRenegade,
      teams: m?.teams,
      leaders: m?.leaders,
      first,
      deferStart,
      reserves:
        m?.kind === "duel"
          ? Object.fromEntries(r.players.map((s) => [s.id, m.lineups[s.id].slice(1)]))
          : undefined,
    },
  );
  r.players.forEach((s) => (s.offers = []));
  if (!deferStart) r.phase = "active";
}
/** Identity selection deliberately keeps the original saved candidates. */
export function selectIdentity(r: Room, seat: Seat, id: GeneralId, random: RandomIndex) {
  seat.general = id;
  seat.offers = [];
  if (seat.role === "lord") {
    const pool = shuffled(
        ENABLED_GENERALS.filter((x) => x !== id),
        random,
      ),
      size = roomCount(r) === 10 ? 2 : 3;
    r.players
      .filter((s) => s.id !== seat.id)
      .forEach((s, i) => (s.offers = pool.slice(i * size, (i + 1) * size)));
  }
  if (r.players.every((s) => s.general)) activate(r, random);
}
export function startSelection(r: Room, random: RandomIndex) {
  const mode = modeOf(r);
  r.players = shuffled(r.players, random);
  r.players.forEach((s) => {
    s.role = null;
    s.general = null;
    s.offers = [];
  });
  r.phase = "selecting";
  if (mode === "identity") {
    const roles = shuffled(identityRoles(roomCount(r), r.dualRenegade), random);
    r.players.forEach((s, i) => (s.role = roles[i]));
    const lord = r.players.find((s) => s.role === "lord")!,
      core: GeneralId[] = ["caocao", "liubei", "sunquan"];
    lord.offers = [
      ...core,
      ...shuffled(
        ENABLED_GENERALS.filter((x) => !core.includes(x)),
        random,
      ).slice(0, 2),
    ];
    return;
  }
  const m: ModeSelection = {
    kind: mode,
    stage: "choose",
    teams: {},
    leaders: {},
    pool: [],
    picks: {},
    lineups: {},
    draft: [],
    cursor: 0,
    bids: [],
    chooser: "",
    comparison: [],
  };
  r.modeSelection = m;
  const pool = shuffled(ENABLED_GENERALS, random);
  if (mode === "duel") {
    r.players.forEach((s, i) => {
      s.role = i === 0 ? "lord" : "rebel";
      m.teams[s.id] = i === 0 ? "warm" : "cool";
      m.picks[s.id] = [];
    });
    m.stage = "draft";
    m.pool = pool.slice(0, 10);
    m.draft = [0, 1, 1, 0, 0, 1, 1, 0, 0, 1].map((i) => r.players[i].id);
    return;
  }
  if (mode === "landlord") {
    r.players.forEach((s, i) => {
      s.offers = pool.slice(i * 3, i * 3 + 3);
      s.role = "rebel";
    });
    const comparison = compare(
      r.players.map((s) => s.id),
      random,
    );
    m.chooser = comparison.winner;
    m.comparison = comparison.comparison;
    const start = r.players.findIndex((s) => s.id === m.chooser);
    m.draft = [...r.players.slice(start), ...r.players.slice(0, start)].map((s) => s.id);
    m.pool = pool.slice(9);
    m.stage = "bid";
    return;
  }
  const capacity = mode === "two-v-two" ? 2 : 3;
  // Team choices are made in the lobby, never reassigned to a different side on start.
  const warm = r.players.filter((s) => s.team === "warm"),
    cool = r.players.filter((s) => s.team === "cool");
  check(warm.length === capacity && cool.length === capacity, "sgs.room.evenTeams");
  if (mode === "two-v-two") {
    const comparison = compare(
      r.players.map((s) => s.id),
      random,
    );
    m.comparison = comparison.comparison;
    const first = r.players.find((s) => s.id === comparison.winner)!;
    const own = first.team === "warm" ? warm : cool,
      other = first.team === "warm" ? cool : warm;
    r.players = [first, other[0], other[1], own.find((s) => s.id !== first.id)!];
    r.players.forEach((s, i) => {
      m.teams[s.id] = s.team!;
      s.role = i === 0 ? "lord" : i === 3 ? "loyalist" : "rebel";
      s.offers = pool.slice(m.teams[s.id] === "warm" ? 0 : 10, m.teams[s.id] === "warm" ? 10 : 20);
    });
  } else {
    r.players = [warm[0], warm[1], warm[2], cool[0], cool[1], cool[2]];
    r.players.forEach((s, i) => {
      m.teams[s.id] = i < 3 ? "warm" : "cool";
      s.role = i === 1 ? "lord" : i < 3 ? "loyalist" : i === 4 ? "renegade" : "rebel";
    });
    m.leaders = { warm: warm[1].id, cool: cool[1].id };
    warm[1].offers = pool.slice(0, 8);
    cool[1].offers = pool.slice(8, 16);
    m.stage = "lineup";
  }
}
function finishBid(r: Room, random: RandomIndex) {
  const m = r.modeSelection!,
    best = [...m.bids].sort((a, b) => b.score - a.score)[0];
  if (!best?.score) {
    // A passed auction is dealt again, as in a physical re-deal.
    startSelection(r, random);
    return;
  }
  for (const s of r.players) {
    s.role = s.id === best.id ? "lord" : "rebel";
    m.teams[s.id] = s.id === best.id ? "warm" : "cool";
  }
  r.players.find((s) => s.id === best.id)!.offers.push(...m.pool.slice(0, 2));
  m.pool = [];
  m.stage = "choose";
}
export function applySelection(r: Room, actor: string, action: RoomAction, random: RandomIndex) {
  const m = r.modeSelection!,
    seat = r.players.find((s) => s.id === actor)!;
  if (action.type === "draft") {
    check(
      m.kind === "duel" && m.stage === "draft" && m.draft[m.cursor] === actor,
      "sgs.room.notYourPick",
    );
    check(
      Number.isInteger(action.index) && action.index >= 0 && action.index < m.pool.length,
      "sgs.room.candidate",
    );
    const id = m.pool[action.index];
    check(!Object.values(m.picks).flat().includes(id), "sgs.room.generalTaken");
    m.picks[actor].push(id);
    m.cursor++;
    if (m.cursor === m.draft.length) {
      m.stage = "lineup";
      r.players.forEach((s) => (s.offers = [...m.picks[s.id]]));
    }
  } else if (action.type === "lineup") {
    check(m.stage === "lineup" && !m.lineups[actor], "sgs.room.lineupNow");
    check(
      Array.isArray(action.generals) &&
        action.generals.length === 3 &&
        new Set(action.generals).size === 3 &&
        action.generals.every((id) => seat.offers.includes(id)),
      "sgs.room.lineupPick",
    );
    if (m.kind === "duel") {
      m.lineups[actor] = [...action.generals];
      seat.general = action.generals[0];
      seat.offers = [];
      if (r.players.every((s) => s.general)) activate(r, random, r.players[1].id);
    } else {
      check(
        m.kind === "three-v-three" && Object.values(m.leaders).includes(actor),
        "sgs.room.commanderDeploys",
      );
      m.lineups[actor] = [...action.generals];
      const team = m.teams[actor],
        members = r.players.filter((s) => m.teams[s.id] === team && s.id !== actor);
      [seat, ...members].forEach((s, i) => {
        s.general = action.generals[i];
        s.offers = [];
      });
      if (r.players.every((s) => s.general)) {
        activate(r, random, m.leaders.warm, true);
        const comparison = compare([m.leaders.warm!, m.leaders.cool!], random);
        m.chooser = comparison.winner;
        m.comparison = comparison.comparison;
        m.stage = "first";
      }
    }
  } else if (action.type === "bid") {
    check(
      m.kind === "landlord" && m.stage === "bid" && m.draft[m.cursor] === actor,
      "sgs.room.notYourBid",
    );
    const high = Math.max(0, ...m.bids.map((b) => b.score));
    check(
      [0, 1, 2, 3].includes(action.score) && (action.score === 0 || action.score > high),
      "sgs.room.bidHigher",
    );
    m.bids.push({ id: actor, score: action.score });
    m.cursor++;
    if (action.score === 3 || m.cursor === 3) finishBid(r, random);
  } else if (action.type === "first-team") {
    check(
      m.kind === "three-v-three" && m.stage === "first" && m.chooser === actor,
      "sgs.room.firstTeamChooser",
    );
    check(action.team === "warm" || action.team === "cool", "sgs.room.team");
    check(r.game, "sgs.room.waitDeal");
    r.game = startPreparedGame(r.game, m.leaders[action.team]!, random);
    r.phase = "active";
  } else if (action.type === "select") {
    check(
      m.stage === "choose" && !seat.general && seat.offers.includes(action.general),
      "sgs.room.ownCandidate",
    );
    seat.general = action.general;
    seat.offers = [];
    if (m.kind === "two-v-two")
      r.players
        .filter((s) => s.id !== actor && m.teams[s.id] === m.teams[actor])
        .forEach((s) => (s.offers = s.offers.filter((id) => id !== action.general)));
    if (r.players.every((s) => s.general))
      activate(
        r,
        random,
        m.kind === "landlord" ? r.players.find((s) => s.role === "lord")!.id : r.players[0].id,
      );
  } else throw sgsError("sgs.room.selectAction");
}
export function timeoutSelection(r: Room, random: RandomIndex) {
  const m = r.modeSelection!;
  if (m.stage === "draft") {
    const index = m.pool.findIndex((id) => !Object.values(m.picks).flat().includes(id));
    applySelection(r, m.draft[m.cursor], { type: "draft", index }, random);
  } else if (m.stage === "bid") {
    applySelection(r, m.draft[m.cursor], { type: "bid", score: 0 }, random);
  } else if (m.stage === "first")
    applySelection(r, m.chooser, { type: "first-team", team: m.teams[m.chooser] }, random);
  else if (m.stage === "lineup") {
    const waiting = r.players.filter((s) => s.offers.length >= 3 && !m.lineups[s.id]);
    for (const s of waiting)
      applySelection(r, s.id, { type: "lineup", generals: s.offers.slice(0, 3) }, random);
  } else
    for (const s of r.players.filter((s) => !s.general && s.offers.length))
      applySelection(r, s.id, { type: "select", general: s.offers[0] }, random);
}
export function projectSelection(r: Room, viewer: string) {
  const m = r.modeSelection;
  if (!m || r.phase === "lobby") return null;
  const isFinished = r.phase === "finished";
  return {
    kind: m.kind,
    stage: m.stage,
    actor:
      m.stage === "draft" || m.stage === "bid"
        ? (m.draft[m.cursor] ?? null)
        : m.stage === "first"
          ? m.chooser
          : null,
    teams: { ...m.teams },
    leaders: { ...m.leaders },
    comparison: m.comparison,
    bids: m.bids,
    ownLineup: m.lineups[viewer] ?? [],
    pool:
      m.kind === "duel"
        ? m.pool.map((id, index) => {
            const owner = Object.keys(m.picks).find((k) => m.picks[k].includes(id)) ?? null;
            return {
              index,
              general: index < 6 || owner === viewer || isFinished ? id : null,
              owner,
            };
          })
        : [],
    picks: m.kind === "duel" ? (isFinished ? m.picks : { [viewer]: m.picks[viewer] }) : {},
  };
}
