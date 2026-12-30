/**
 * Official nuPortalRS REST API client (https://hbde-portal.liga.nu/rs)
 * Uses OAuth2 client_credentials flow with scope "nuPortalRS_club".
 *
 * Strictly configured via environment variables (never hardcoded):
 * - NULIGA_CLIENT_ID
 * - NULIGA_CLIENT_SECRET
 * - NULIGA_PORTAL_HOST (optional, default: "hbde-portal.liga.nu")
 * - NULIGA_FEDERATION (optional, default: "BHV")
 * - NULIGA_CLUB_NR (optional, default: "105665")
 */

const PORTAL_HOST = (process.env.NULIGA_PORTAL_HOST || "hbde-portal.liga.nu").trim();
const FEDERATION = (process.env.NULIGA_FEDERATION || "BHV").trim();
const CLUB_NR = (process.env.NULIGA_CLUB_NR || "105665").trim();

let cachedToken: string | null = null;
let cachedTokenExpiresAt = 0;

export function isNuLigaApiConfigured(): boolean {
  return Boolean(
    process.env.NULIGA_CLIENT_ID?.trim() &&
      process.env.NULIGA_CLIENT_SECRET?.trim()
  );
}

async function getAccessToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedTokenExpiresAt - 30_000) {
    return cachedToken;
  }

  const clientId = process.env.NULIGA_CLIENT_ID?.trim() || "";
  const clientSecret = process.env.NULIGA_CLIENT_SECRET?.trim() || "";
  if (!clientId || !clientSecret) {
    throw new Error("NULIGA_CLIENT_ID oder NULIGA_CLIENT_SECRET fehlt.");
  }

  const tokenUrl = `https://${PORTAL_HOST}/rs/auth/token`;
  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: clientId,
    client_secret: clientSecret,
    scope: "nuPortalRS_club",
  }).toString();

  const res = await fetch(tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`nuPortalRS Auth HTTP ${res.status}: ${errText.slice(0, 120)}`);
  }

  const data = await res.json();
  if (!data?.access_token) {
    throw new Error("nuPortalRS Auth lieferte kein access_token.");
  }

  cachedToken = data.access_token;
  cachedTokenExpiresAt = Date.now() + (Number(data.expires_in) || 300) * 1000;
  return cachedToken!;
}

async function portalGet<T = any>(apiPath: string): Promise<T> {
  const token = await getAccessToken();
  const url = `https://${PORTAL_HOST}/rs${apiPath}`;

  const res = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
  });

  if (res.status === 401) {
    // Token might have expired early — clear and retry once
    cachedToken = null;
    cachedTokenExpiresAt = 0;
    const retryToken = await getAccessToken();
    const retryRes = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${retryToken}`,
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });
    if (!retryRes.ok) {
      throw new Error(`nuPortalRS GET ${apiPath} HTTP ${retryRes.status}`);
    }
    return retryRes.json();
  }

  if (!res.ok) {
    throw new Error(`nuPortalRS GET ${apiPath} HTTP ${res.status}`);
  }

  return res.json();
}

const WEEKDAYS_DE = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];

function formatDatePartsDE(rawDate: any): { day: string; date: string; time: string } {
  if (!rawDate) return { day: "Termin offen", date: "Termin offen", time: "" };
  const s = String(rawDate);
  const d = new Date(s);
  if (isNaN(d.getTime())) {
    return { day: "Termin offen", date: s, time: "" };
  }

  const fmtDate = new Intl.DateTimeFormat("de-DE", {
    timeZone: "Europe/Berlin",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);

  const fmtTime = new Intl.DateTimeFormat("de-DE", {
    timeZone: "Europe/Berlin",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);

  const weekdayShort = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Berlin",
    weekday: "short",
  }).format(d);
  const map: Record<string, string> = {
    Sun: "So",
    Mon: "Mo",
    Tue: "Di",
    Wed: "Mi",
    Thu: "Do",
    Fri: "Fr",
    Sat: "Sa",
  };

  return {
    day: map[weekdayShort] || WEEKDAYS_DE[d.getDay()],
    date: fmtDate,
    time: fmtTime,
  };
}

export interface ApiNormalizedMatch {
  id: string;
  matchNr: string;
  day: string;
  date: string;
  time: string;
  league: string;
  home: string;
  guest: string;
  isHome: boolean;
  isGuest: boolean;
  hallName: string;
  hallNr: string;
  result: string | null;
  homeScore: number | null;
  guestScore: number | null;
  outcome: "win" | "loss" | "draw" | null;
}

/**
 * Fetch all club meetings from the official nuPortalRS REST API.
 */
export async function fetchClubMeetingsFromApi(): Promise<ApiNormalizedMatch[]> {
  const data = await portalGet<any>(`/2014/federations/${encodeURIComponent(FEDERATION)}/clubs/${encodeURIComponent(CLUB_NR)}/meetings`);
  const list: any[] = Array.isArray(data)
    ? data
    : Array.isArray(data?.meetings)
    ? data.meetings
    : [];

  return list.map((m: any, idx: number) => {
    const rawDate = m.scheduled ?? m.date ?? m.matchDay ?? m.startDate;
    const { day, date, time } = formatDatePartsDE(rawDate);

    const home = String(m.teamHome?.name ?? m.homeTeamName ?? m.home ?? m.homeTeam ?? "").trim();
    const guest = String(m.teamGuest?.name ?? m.teamAway?.name ?? m.guestTeamName ?? m.awayTeamName ?? m.guest ?? m.away ?? "").trim();
    const league = String(
      m.group?.nickname ??
        m.group?.name ??
        m.championship?.nickname ??
        m.championship?.name ??
        m.leagueName ??
        m.competitionName ??
        ""
    ).trim();

    const hRaw = m.matchesHome ?? m.homeGoals ?? m.scoreHome ?? m.goalsHome ?? m.homePoints ?? null;
    const gRaw = m.matchesGuest ?? m.guestGoals ?? m.awayGoals ?? m.scoreGuest ?? m.scoreAway ?? m.goalsGuest ?? m.goalsAway ?? m.guestPoints ?? null;
    const hasScore = hRaw !== null && hRaw !== undefined && gRaw !== null && gRaw !== undefined && !isNaN(Number(hRaw)) && !isNaN(Number(gRaw));

    const homeScore = hasScore ? Number(hRaw) : null;
    const guestScore = hasScore ? Number(gRaw) : null;
    const result = hasScore ? `${homeScore}:${guestScore}` : null;

    const isHome = !home.includes("ASV") && (home.includes("Eintracht") || home.includes("Dachau-Karlsfeld"));
    const isGuest = !guest.includes("ASV") && (guest.includes("Eintracht") || guest.includes("Dachau-Karlsfeld"));

    let outcome: "win" | "loss" | "draw" | null = null;
    if (hasScore && homeScore !== null && guestScore !== null && (isHome || isGuest)) {
      const eS = isHome ? homeScore : guestScore;
      const oS = isHome ? guestScore : homeScore;
      if (eS > oS) outcome = "win";
      else if (eS < oS) outcome = "loss";
      else outcome = "draw";
    }

    const hallName = String(m.hallName ?? m.court?.name ?? m.venue ?? m.location ?? m.hall?.name ?? "").trim();
    const hallNr = String(m.hallNr ?? m.court?.code ?? m.court?.id ?? m.hallId ?? "").trim();
    const matchNr = String(m.meetingNr ?? m.matchNr ?? m.id ?? m.meetingId ?? `api-${idx}`).trim();

    return {
      id: String(m.meetingId ?? m.id ?? matchNr),
      matchNr,
      day,
      date,
      time: m.time ? String(m.time).slice(0, 5) : time,
      league,
      home,
      guest,
      isHome,
      isGuest,
      hallName,
      hallNr,
      result,
      homeScore,
      guestScore,
      outcome,
    };
  });
}

export interface ApiTableRow {
  rank: number;
  team: string;
  matches: number;
  won: number;
  draw: number;
  lost: number;
  goals: string;
  diff: string;
  points: string;
  isOwnClub: boolean;
}

/**
 * Fetch standings table for a nuLiga groupId from the official nuPortalRS REST API.
 */
export async function fetchGroupTableFromApi(groupId: string): Promise<ApiTableRow[]> {
  const data = await portalGet<any>(`/2014/groups/${encodeURIComponent(groupId)}/table`);
  const entries: any[] = Array.isArray(data)
    ? data
    : Array.isArray(data?.dataList)
    ? data.dataList
    : Array.isArray(data?.entries)
    ? data.entries
    : Array.isArray(data?.rows)
    ? data.rows
    : [];

  return entries.map((e: any, idx: number) => {
    const team = String(e.team?.name ?? e.teamName ?? e.name ?? "").trim();
    const gf = Number(e.goalsFor ?? e.goalsPlus ?? e.ownMatches ?? 0);
    const ga = Number(e.goalsAgainst ?? e.goalsMinus ?? e.otherMatches ?? 0);
    const diffNum = Number(e.goalDifference ?? e.diff ?? gf - ga);
    const ptsPlus = e.pointsPlus ?? e.plusPoints ?? 0;
    const ptsMinus = e.pointsMinus ?? e.minusPoints ?? 0;

    return {
      rank: Number(e.rank ?? e.position ?? idx + 1),
      team,
      matches: Number(e.meetings ?? e.matches ?? e.played ?? 0),
      won: Number(e.wins ?? e.won ?? 0),
      draw: Number(e.ties ?? e.draws ?? e.draw ?? 0),
      lost: Number(e.losses ?? e.lost ?? 0),
      goals: e.goals ? String(e.goals) : `${gf}:${ga}`,
      diff: diffNum > 0 ? `+${diffNum}` : String(diffNum),
      points: e.points ? String(e.points) : `${ptsPlus}:${ptsMinus}`,
      isOwnClub: !team.includes("ASV") && (team.includes("Eintracht") || team.includes("Dachau-Karlsfeld")),
    };
  });
}
