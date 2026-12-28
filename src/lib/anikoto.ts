const ANIKOTO_BASE_URL = "https://anikototv.bz";
const REQUEST_TIMEOUT_MS = 8000;

const ANIKOTO_HEADERS: Record<string, string> = {
  "X-Requested-With": "XMLHttpRequest",
  Referer: `${ANIKOTO_BASE_URL}/`,
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
};

export interface AnikotoSearchCandidate {
  slug: string;
  title: string;
  year?: string;
}

export interface AnikotoEpisodeEntry {
  num: number;
  malId: number | null;
  sub: boolean;
  dub: boolean;
  serverToken: string;
}

export interface AnikotoServerLink {
  name: string;
  linkId: string;
}

export interface AnikotoServerLinks {
  sub: AnikotoServerLink[];
  dub: AnikotoServerLink[];
}

export interface AnikotoResolveResult {
  megaplayUrl: string | null;
  vidtubeUrl: string | null;
  usedDub: boolean;
  fellBackToSub: boolean;
  skipData?: {
    intro?: [number, number];
    outro?: [number, number];
  };
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&nbsp;/g, " ");
}

function stripTags(input: string): string {
  return decodeHtmlEntities(input.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeTitle(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function getAttr(tag: string, attrName: string): string | null {
  const escaped = attrName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = new RegExp(
    `\\b${escaped}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`,
    "i"
  ).exec(tag);
  if (!match) return null;
  return decodeHtmlEntities(match[1] ?? match[2] ?? match[3] ?? "");
}

export function parseAnikotoSearchHtml(html: string): AnikotoSearchCandidate[] {
  if (!html) return [];
  const candidates: AnikotoSearchCandidate[] = [];
  const seenSlugs = new Set<string>();
  const anchorRegex = /<a\b[^>]*\bhref\s*=\s*["'][^"']*\/watch\/([^"'/?#]+)[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi;

  let match: RegExpExecArray | null;
  while ((match = anchorRegex.exec(html)) !== null) {
    const slug = match[1]?.trim();
    const innerHtml = match[2] ?? "";
    if (!slug || seenSlugs.has(slug)) continue;

    const nameMatch = /<div\b[^>]*class\s*=\s*["'][^"']*\bname\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i.exec(
      innerHtml
    );
    const title = nameMatch ? stripTags(nameMatch[1]) : stripTags(innerHtml);
    if (!title) continue;

    const yearMatch = /<span\b[^>]*class\s*=\s*["'][^"']*\bdot\b[^"']*["'][^>]*>\s*((?:19|20)\d{2})\s*<\/span>/i.exec(
      innerHtml
    );

    seenSlugs.add(slug);
    candidates.push({
      slug,
      title,
      year: yearMatch?.[1],
    });
  }

  return candidates;
}

export function parseAnikotoDataId(watchPageHtml: string): string | null {
  if (!watchPageHtml) return null;

  const watchMainMatch = /<div\b[^>]*id\s*=\s*["']watch-main["'][^>]*>/i.exec(
    watchPageHtml
  );
  if (watchMainMatch) {
    const id = getAttr(watchMainMatch[0], "data-id");
    if (id && /^\d+$/.test(id)) return id;
  }

  const animeIdMatch = /data-anime-id\s*=\s*["'](\d+)["']/i.exec(watchPageHtml);
  if (animeIdMatch?.[1]) return animeIdMatch[1];

  const fallbackMatch = /data-id\s*=\s*["'](\d+)["']/i.exec(watchPageHtml);
  return fallbackMatch?.[1] ?? null;
}

export function parseAnikotoEpisodeListHtml(html: string): AnikotoEpisodeEntry[] {
  if (!html) return [];
  const entries: AnikotoEpisodeEntry[] = [];
  const anchorRegex = /<a\b([^>]*)>/gi;

  let match: RegExpExecArray | null;
  while ((match = anchorRegex.exec(html)) !== null) {
    const attrs = match[1] ?? "";
    const serverToken = getAttr(attrs, "data-ids");
    const rawNum = getAttr(attrs, "data-num");
    if (!serverToken || !rawNum) continue;

    const num = Number(rawNum);
    if (!Number.isFinite(num)) continue;

    const rawMal = getAttr(attrs, "data-mal");
    const parsedMal = rawMal ? Number(rawMal) : NaN;
    const malId =
      Number.isInteger(parsedMal) && parsedMal > 0 ? parsedMal : null;

    const sub = getAttr(attrs, "data-sub") === "1";
    const dub = getAttr(attrs, "data-dub") === "1";

    entries.push({
      num,
      malId,
      sub,
      dub,
      serverToken,
    });
  }

  return entries;
}

export function parseAnikotoServerListHtml(html: string): AnikotoServerLinks {
  const result: AnikotoServerLinks = { sub: [], dub: [] };
  if (!html) return result;

  const parseItems = (sectionHtml: string): AnikotoServerLink[] => {
    const items: AnikotoServerLink[] = [];
    const liRegex = /<li\b([^>]*)>([\s\S]*?)<\/li>/gi;
    let match: RegExpExecArray | null;
    while ((match = liRegex.exec(sectionHtml)) !== null) {
      const linkId = getAttr(match[1] ?? "", "data-link-id");
      const name = stripTags(match[2] ?? "");
      if (linkId && name) {
        items.push({ name, linkId });
      }
    }
    return items;
  };

  const typeBlockRegex = /<div\b[^>]*data-type\s*=\s*["'](sub|dub)["'][^>]*>([\s\S]*?)<\/div>/gi;
  let blockMatch: RegExpExecArray | null;
  while ((blockMatch = typeBlockRegex.exec(html)) !== null) {
    const kind = blockMatch[1]?.toLowerCase();
    const content = blockMatch[2] ?? "";
    if (kind === "sub") {
      result.sub.push(...parseItems(content));
    } else if (kind === "dub") {
      result.dub.push(...parseItems(content));
    }
  }

  return result;
}

function rankCandidates(
  candidates: AnikotoSearchCandidate[],
  targetTitle: string,
  targetYear?: string
): AnikotoSearchCandidate[] {
  const normTarget = normalizeTitle(targetTitle);
  const scored = candidates.map((candidate, index) => {
    const normCandidate = normalizeTitle(candidate.title);
    let score = 0;

    if (normCandidate === normTarget) {
      score += 100;
    } else if (
      normCandidate.includes(normTarget) ||
      normTarget.includes(normCandidate)
    ) {
      score += 50 - Math.abs(normCandidate.length - normTarget.length);
    } else {
      const targetWords = new Set(normTarget.split(" ").filter(Boolean));
      const candidateWords = normCandidate.split(" ").filter(Boolean);
      const overlap = candidateWords.filter((w) => targetWords.has(w)).length;
      score += overlap * 10;
    }

    if (targetYear && candidate.year && candidate.year === targetYear) {
      score += 30;
    }

    return { candidate, score, index };
  });

  scored.sort((a, b) => b.score - a.score || a.index - b.index);
  return scored.slice(0, 4).map((item) => item.candidate);
}

async function fetchAnikotoText(
  url: string,
  referer = `${ANIKOTO_BASE_URL}/`
): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: {
        ...ANIKOTO_HEADERS,
        Referer: referer,
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: "no-store",
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

async function fetchAnikotoJson<T>(
  url: string,
  referer = `${ANIKOTO_BASE_URL}/`
): Promise<T | null> {
  const text = await fetchAnikotoText(url, referer);
  if (!text) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

function validateHttpsUrl(raw: unknown): string | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  const cleaned = raw.replace(/\\\//g, "/").trim();
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol !== "https:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function pickMirrorLinks(links: AnikotoServerLink[]): {
  megaplayLinkId: string | null;
  vidtubeLinkId: string | null;
} {
  const nonVidplay = links.filter((l) => !/vidplay/i.test(l.name));
  const megaplay =
    nonVidplay.find((l) => /^hd-1$/i.test(l.name)) ||
    nonVidplay.find((l) => /^vidstream-2$/i.test(l.name)) ||
    nonVidplay.find((l) => /^vidstream-1$/i.test(l.name)) ||
    nonVidplay[0] ||
    null;

  const remaining = nonVidplay.filter((l) => l.linkId !== megaplay?.linkId);
  const vidtube =
    links.find((l) => /vidplay/i.test(l.name)) ||
    remaining.find((l) => /^vidstream-2$/i.test(l.name)) ||
    remaining.find((l) => /^vidstream-1$/i.test(l.name)) ||
    remaining.find((l) => /^hd-2$/i.test(l.name)) ||
    remaining[0] ||
    null;

  return {
    megaplayLinkId: megaplay?.linkId ?? null,
    vidtubeLinkId: vidtube?.linkId ?? null,
  };
}

interface ResolvedServerPayload {
  url: string | null;
  skipData?: {
    intro?: [number, number];
    outro?: [number, number];
  };
}

async function resolveServerLinkId(
  linkId: string | null,
  referer: string
): Promise<ResolvedServerPayload> {
  if (!linkId) return { url: null };

  const json = await fetchAnikotoJson<{
    status?: number;
    result?: {
      url?: string;
      skip_data?: {
        intro?: [number, number];
        outro?: [number, number];
      };
    };
  }>(
    `${ANIKOTO_BASE_URL}/ajax/server?get=${encodeURIComponent(linkId)}`,
    referer
  );

  if (!json || json.status !== 200 || !json.result) {
    return { url: null };
  }

  return {
    url: validateHttpsUrl(json.result.url),
    skipData: json.result.skip_data,
  };
}

export async function resolveAnikotoEpisode(params: {
  title: string;
  malId?: number | null;
  episode: number;
  dub?: boolean;
  year?: string;
}): Promise<AnikotoResolveResult | null> {
  const { title, malId, episode, dub = false, year } = params;

  const searchJson = await fetchAnikotoJson<{
    status?: number;
    result?: { html?: string };
  }>(
    `${ANIKOTO_BASE_URL}/ajax/anime/search?keyword=${encodeURIComponent(title)}`
  );

  const searchHtml = searchJson?.status === 200 ? searchJson.result?.html : null;
  if (!searchHtml) return null;

  const rawCandidates = parseAnikotoSearchHtml(searchHtml);
  if (rawCandidates.length === 0) return null;

  const ranked = rankCandidates(rawCandidates, title, year);

  let fallbackMatch: {
    slug: string;
    episodeEntry: AnikotoEpisodeEntry;
  } | null = null;
  let exactMatch: {
    slug: string;
    episodeEntry: AnikotoEpisodeEntry;
  } | null = null;

  for (const candidate of ranked) {
    const watchUrl = `${ANIKOTO_BASE_URL}/watch/${encodeURIComponent(candidate.slug)}`;
    const watchHtml = await fetchAnikotoText(watchUrl);
    if (!watchHtml) continue;

    const dataId = parseAnikotoDataId(watchHtml);
    if (!dataId) continue;

    const epJson = await fetchAnikotoJson<{
      status?: number;
      result?: string;
    }>(`${ANIKOTO_BASE_URL}/ajax/episode/list/${dataId}?vrf=`, watchUrl);

    if (!epJson || epJson.status !== 200 || typeof epJson.result !== "string") {
      continue;
    }

    const episodes = parseAnikotoEpisodeListHtml(epJson.result);
    if (episodes.length === 0) continue;

    const hasMalMatch =
      typeof malId === "number" &&
      malId > 0 &&
      episodes.some((ep) => ep.malId === malId);

    const targetEp = episodes.find((ep) => ep.num === episode);
    if (!targetEp) {
      if (hasMalMatch) {
        // Confirmed MAL ID match but requested episode does not exist on Anikoto
        return null;
      }
      continue;
    }

    if (hasMalMatch) {
      exactMatch = { slug: candidate.slug, episodeEntry: targetEp };
      break;
    }

    if (!fallbackMatch) {
      fallbackMatch = { slug: candidate.slug, episodeEntry: targetEp };
    }
  }

  const chosen = exactMatch ?? fallbackMatch;
  if (!chosen) return null;

  const referer = `${ANIKOTO_BASE_URL}/watch/${encodeURIComponent(chosen.slug)}`;
  const serverListJson = await fetchAnikotoJson<{
    status?: number;
    result?: string;
  }>(
    `${ANIKOTO_BASE_URL}/ajax/server/list?servers=${encodeURIComponent(chosen.episodeEntry.serverToken)}`,
    referer
  );

  if (
    !serverListJson ||
    serverListJson.status !== 200 ||
    typeof serverListJson.result !== "string"
  ) {
    return null;
  }

  const serverLinks = parseAnikotoServerListHtml(serverListJson.result);

  let selectedLinks: AnikotoServerLink[] = [];
  let usedDub = false;
  let fellBackToSub = false;

  if (dub && serverLinks.dub.length > 0) {
    selectedLinks = serverLinks.dub;
    usedDub = true;
  } else if (dub && serverLinks.dub.length === 0 && serverLinks.sub.length > 0) {
    selectedLinks = serverLinks.sub;
    fellBackToSub = true;
  } else {
    selectedLinks = serverLinks.sub;
  }

  if (selectedLinks.length === 0) return null;

  const { megaplayLinkId, vidtubeLinkId } = pickMirrorLinks(selectedLinks);
  if (!megaplayLinkId && !vidtubeLinkId) return null;

  const [megaplayRes, vidtubeRes] = await Promise.all([
    resolveServerLinkId(megaplayLinkId, referer),
    resolveServerLinkId(vidtubeLinkId, referer),
  ]);

  if (!megaplayRes.url && !vidtubeRes.url) return null;

  return {
    megaplayUrl: megaplayRes.url,
    vidtubeUrl: vidtubeRes.url,
    usedDub,
    fellBackToSub,
    skipData: megaplayRes.skipData ?? vidtubeRes.skipData,
  };
}
