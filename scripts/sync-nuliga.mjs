#!/usr/bin/env node
/**
 * Local / Server-side nuLiga sync script -> Supabase (site_data).
 * Useful when Vercel's cloud IP receives HTTP 403 from bhv-handball.liga.nu.
 *
 * Usage:
 *   npm run sync:nuliga
 *
 * Reads credentials strictly from .env.local or process.env:
 *   - NEXT_PUBLIC_SUPABASE_URL
 *   - SUPABASE_SERVICE_ROLE_KEY
 */
import fs from "fs";
import path from "path";

const CLUB_ID = process.env.NULIGA_CLUB_NR || "105665";
const BASE_URL = "https://bhv-handball.liga.nu/cgi-bin/WebObjects/nuLigaHBDE.woa/wa";
const SEASON_URL = `${BASE_URL}/clubMeetings?club=${CLUB_ID}&searchType=0&searchTimeRange=13-7929`;

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
}

function cleanText(s) {
  if (!s) return "";
  return s.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
}

function mapCategory(league) {
  const l = league.trim();
  if (l === "BZL M") return "Herren 1";
  if (l === "BZK M") return "Herren 2";
  if (l === "BOL F") return "Damen 1";
  if (l === "BZK F") return "Damen 2";
  if (l === "BL mB") return "mB-Jugend";
  if (l === "BL mC") return "mC-Jugend";
  if (l === "OL WC" || l === "OL wC") return "wC-Jugend";
  if (l === "BL wB") return "wB-Jugend";
  if (l === "BzK mD VR" || l === "BzK wD VR" || l.includes("mD") || l.includes("wD")) return "D-Jugend";
  const up = l.toUpperCase();
  if (up.includes("BZL M")) return "Herren 1";
  if (up.includes("BZK M")) return "Herren 2";
  if (up.includes("BOL F")) return "Damen 1";
  if (up.includes("BZK F")) return "Damen 2";
  if (up.includes("MC")) return "mC-Jugend";
  if (up.includes("MB")) return "mB-Jugend";
  if (up.includes("WC")) return "wC-Jugend";
  if (up.includes("WB")) return "wB-Jugend";
  if (up.includes("MD") || up.includes("WD")) return "D-Jugend";
  return "Jugend";
}

async function main() {
  loadEnvLocal();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL oder SUPABASE_SERVICE_ROLE_KEY fehlt in .env.local.");
  }

  console.log(`[sync:nuliga] Fetching ${SEASON_URL} ...`);
  const res = await fetch(SEASON_URL, {
    headers: { "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36" },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    throw new Error(`nuLiga HTTP ${res.status}`);
  }
  const html = await res.text();
  const tableMatch = html.match(/<table class="result-set"[^>]*>([\s\S]*?)<\/table>/);
  if (!tableMatch) {
    throw new Error("Keine result-set Tabelle auf nuLiga gefunden.");
  }

  const rows = tableMatch[1].match(/<tr[^>]*>([\s\S]*?)<\/tr>/g) || [];
  let currentDay = "";
  let currentDate = "";
  const matches = [];

  for (const row of rows) {
    const tds = row.match(/<td[^>]*>([\s\S]*?)<\/td>/g) || [];
    if (tds.length < 7) continue;

    const isColspan2 = /colspan="?2"?/i.test(tds[0]);
    let colIdx = 0;
    if (isColspan2) {
      currentDay = cleanText(tds[0].replace(/<[^>]+>/g, " ")) || "Termin offen";
      currentDate = currentDay;
      colIdx = 1;
    } else {
      const dRaw = cleanText(tds[0].replace(/<[^>]+>/g, " "));
      const dtRaw = cleanText(tds[1].replace(/<[^>]+>/g, " "));
      if (dRaw) currentDay = dRaw;
      if (dtRaw) currentDate = dtRaw;
      colIdx = 2;
    }

    const timeRaw = tds[colIdx] ? cleanText(tds[colIdx].replace(/<[^>]+>/g, " ")) : "";
    const timeMatch = timeRaw.match(/\d{2}:\d{2}/);
    const time = timeMatch ? timeMatch[0] : (timeRaw.includes(":") ? timeRaw : "");

    const hallTd = tds[colIdx + 1];
    const hallNameMatch = hallTd ? hallTd.match(/title="([^"]+)"/) : null;
    const hallName = hallNameMatch ? cleanText(hallNameMatch[1]) : "";
    const hallNr = hallTd ? cleanText(hallTd.replace(/<[^>]+>/g, " ")) : "";
    const courtUrlMatch = hallTd ? hallTd.match(/href="([^"]+)"/) : null;
    const courtUrl = courtUrlMatch ? `https://bhv-handball.liga.nu${courtUrlMatch[1]}`.replace(/&amp;/g, "&") : null;

    const matchNr = tds[colIdx + 2] ? cleanText(tds[colIdx + 2].replace(/<[^>]+>/g, " ")) : "";
    const league = tds[colIdx + 3] ? cleanText(tds[colIdx + 3].replace(/<[^>]+>/g, " ")) : "";
    const home = tds[colIdx + 4] ? cleanText(tds[colIdx + 4].replace(/<[^>]+>/g, " ")) : "";
    const guest = tds[colIdx + 5] ? cleanText(tds[colIdx + 5].replace(/<[^>]+>/g, " ")) : "";

    let result = null;
    let homeScore = null;
    let guestScore = null;
    for (let i = colIdx + 6; i < tds.length; i++) {
      const txt = cleanText(tds[i].replace(/<[^>]+>/g, " "));
      const sm = txt.match(/^(\d+)\s*:\s*(\d+)$/);
      if (sm) {
        homeScore = parseInt(sm[1], 10);
        guestScore = parseInt(sm[2], 10);
        result = `${homeScore}:${guestScore}`;
        break;
      } else if (txt === "NG" || txt.toLowerCase().includes("nicht gewertet")) {
        result = "NG";
        break;
      }
    }

    const isHome = !home.includes("ASV") && (home.includes("Eintracht") || home.includes("Dachau-Karlsfeld"));
    const isGuest = !guest.includes("ASV") && (guest.includes("Eintracht") || guest.includes("Dachau-Karlsfeld"));
    let outcome = null;
    if (result && result !== "NG" && homeScore !== null && guestScore !== null && (isHome || isGuest)) {
      const eS = isHome ? homeScore : guestScore;
      const oS = isHome ? guestScore : homeScore;
      outcome = eS > oS ? "win" : eS < oS ? "loss" : "draw";
    }

    matches.push({
      id: matchNr || `m-${matches.length}`,
      matchNr,
      day: currentDay,
      date: currentDate,
      time,
      league,
      home,
      guest,
      isHome,
      category: mapCategory(league),
      hallName,
      hallNr,
      courtUrl,
      result,
      homeScore,
      guestScore,
      outcome,
    });
  }

  if (matches.length === 0) {
    throw new Error("0 Spiele aus nuLiga extrahiert.");
  }

  const halls = [
    { name: "Dachau, Sporthalle Berufschule", nr: "260060", url: "http://bhv-handball.liga.nu/cgi-bin/WebObjects/nuLigaHBDE.woa/wa/courtInfo?federation=BHV&location=4936" },
    { name: "Dachau, Dr. Josef Schwalber Realschule", nr: "260068", url: "http://bhv-handball.liga.nu/cgi-bin/WebObjects/nuLigaHBDE.woa/wa/courtInfo?federation=BHV&location=16006" },
    { name: "Dachau, Sporthalle Augustenfeld", nr: "260069", url: "http://bhv-handball.liga.nu/cgi-bin/WebObjects/nuLigaHBDE.woa/wa/courtInfo?federation=BHV&location=17707" },
    { name: "Karlsfeld, Sporthalle Mittelschule (MSK)", nr: "260180", url: "http://bhv-handball.liga.nu/cgi-bin/WebObjects/nuLigaHBDE.woa/wa/courtInfo?federation=BHV&location=5254" },
    { name: "Karlsfeld, Sporthalle Grundschule (GSK)", nr: "260181", url: "http://bhv-handball.liga.nu/cgi-bin/WebObjects/nuLigaHBDE.woa/wa/courtInfo?federation=BHV&location=43209" },
  ];

  const now = new Date().toISOString();
  const matchesPayload = {
    clubId: CLUB_ID,
    clubName: "Eintracht Dachau-Karlsfeld",
    federation: "BHV",
    lastSynced: now,
    nuLigaUrl: `${BASE_URL}/clubInfoDisplay?club=${CLUB_ID}`,
    halls,
    totalMatches: matches.length,
    matches,
  };

  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    "Content-Type": "application/json",
    Prefer: "resolution=merge-duplicates",
  };

  const mRes = await fetch(`${supabaseUrl}/rest/v1/site_data`, {
    method: "POST",
    headers,
    body: JSON.stringify({ key: "matches", data: matchesPayload, updated_at: now }),
  });
  if (!mRes.ok) throw new Error(`Supabase matches save HTTP ${mRes.status}`);

  const resultsCount = matches.filter((m) => m.result !== null).length;

  // 2. Sync league tables for all teams in Supabase with a nuLiga groupUrl
  let tablesSynced = 0;
  try {
    const tRes = await fetch(`${supabaseUrl}/rest/v1/site_data?key=eq.teams&select=data`, {
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
    });
    const tRows = tRes.ok ? await tRes.json() : [];
    const teams = Array.isArray(tRows?.[0]?.data) ? tRows[0].data : [];
    const teamsWithUrl = teams.filter(
      (t) => t.groupUrl && t.groupUrl.startsWith("https://") && t.groupUrl.includes("liga.nu") && t.groupUrl.includes("groupPage")
    );

    const existingTablesRes = await fetch(`${supabaseUrl}/rest/v1/site_data?key=eq.tables&select=data`, {
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
    });
    const existingTablesRows = existingTablesRes.ok ? await existingTablesRes.json() : [];
    const allTables = existingTablesRows?.[0]?.data && typeof existingTablesRows[0].data === "object"
      ? { ...existingTablesRows[0].data }
      : {};

    for (const t of teamsWithUrl) {
      try {
        const gRes = await fetch(t.groupUrl, {
          headers: { "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36" },
          signal: AbortSignal.timeout(10000),
        });
        if (!gRes.ok) continue;
        const gHtml = await gRes.text();
        const tblMatches = gHtml.match(/<table[^>]*class=["']result-set["'][^>]*>([\s\S]*?)<\/table>/gi);
        if (!tblMatches || tblMatches.length === 0) continue;
        const trMatches = tblMatches[0].match(/<tr[^>]*>([\s\S]*?)<\/tr>/gi) || [];
        const rowsOut = [];
        for (let i = 1; i < trMatches.length; i++) {
          const cellMatches = trMatches[i].match(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi);
          if (!cellMatches) continue;
          const cells = cellMatches.map((c) => cleanText(c.replace(/<[^>]+>/g, "")));
          const numIdx = cells.findIndex((c) => /^\d+$/.test(c));
          if (numIdx !== -1 && cells.length > numIdx + 7) {
            const teamName = cells[numIdx + 1] || "";
            rowsOut.push({
              rank: parseInt(cells[numIdx], 10),
              team: teamName,
              matches: parseInt(cells[numIdx + 2], 10) || 0,
              won: parseInt(cells[numIdx + 3], 10) || 0,
              draw: parseInt(cells[numIdx + 4], 10) || 0,
              lost: parseInt(cells[numIdx + 5], 10) || 0,
              goals: cells[numIdx + 6] || "0:0",
              diff: cells[numIdx + 7] || "0",
              points: cells[numIdx + 8] || "0:0",
              isOwnClub: !teamName.includes("ASV") && (teamName.includes("Eintracht") || teamName.includes("Dachau-Karlsfeld")),
            });
          }
        }
        if (rowsOut.length > 0) {
          allTables[t.slug] = { url: t.groupUrl, lastUpdated: now, rows: rowsOut };
          tablesSynced++;
        }
      } catch (tblErr) {
        console.warn(`[sync:nuliga] Tabelle übersprungen (${t.slug}):`, tblErr.message);
      }
    }

    if (tablesSynced > 0) {
      await fetch(`${supabaseUrl}/rest/v1/site_data`, {
        method: "POST",
        headers,
        body: JSON.stringify({ key: "tables", data: allTables, updated_at: now }),
      });
    }
  } catch (err) {
    console.warn("[sync:nuliga] Tabellen-Sync Warnung:", err.message);
  }

  await fetch(`${supabaseUrl}/rest/v1/site_data`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      key: "sync_status",
      data: {
        error: null,
        isSyncing: false,
        matchesCount: matches.length,
        tablesSynced,
        autoSyncEnabled: true,
        intervalMinutes: 30,
        lastSyncAttempt: now,
        lastSuccessfulSync: now,
      },
      updated_at: now,
    }),
  });

  console.log(`[sync:nuliga] OK — ${matches.length} Spiele (${resultsCount} Ergebnisse) & ${tablesSynced} Tabellen in Supabase gespeichert.`);
}

main().catch((err) => {
  console.error("[sync:nuliga] FEHLER:", err.message || err);
  process.exit(1);
});
