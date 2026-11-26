import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

function getLocalIPv4s() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT || 3847);

// --- Compile AudioLoopback.cs & MediaControl.cs if needed ---
const AUDIO_CS = path.join(__dirname, 'AudioLoopback.cs');
const AUDIO_EXE = path.join(__dirname, 'AudioLoopback.exe');
const MEDIA_CTRL_CS = path.join(__dirname, 'MediaControl.cs');
const MEDIA_CTRL_EXE = path.join(__dirname, 'MediaControl.exe');
const CSC_PATH = 'C:\\Windows\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe';

function ensureCSharpHelper(csPath, exePath, label) {
  try {
    const csStat = fs.statSync(csPath);
    const needBuild =
      !fs.existsSync(exePath) || fs.statSync(exePath).mtimeMs < csStat.mtimeMs;
    if (needBuild && fs.existsSync(CSC_PATH)) {
      console.log(`[Build] Compilando ${label}...`);
      execFileSync(CSC_PATH, ['/nologo', '/optimize+', `/out:${exePath}`, csPath], {
        stdio: 'pipe',
      });
    }
    return fs.existsSync(exePath);
  } catch (err) {
    console.warn(`[Build] No se pudo compilar ${label}:`, err.message);
    return false;
  }
}

function ensureAudioHelper() {
  return ensureCSharpHelper(AUDIO_CS, AUDIO_EXE, 'AudioLoopback.exe');
}

function ensureMediaControlHelper() {
  return ensureCSharpHelper(MEDIA_CTRL_CS, MEDIA_CTRL_EXE, 'MediaControl.exe');
}

// --- Lightweight RFC6455 WebSocket broadcaster (zero dependencies) ---
const wsClients = new Set();

function encodeWsFrame(text) {
  const payload = Buffer.from(text, 'utf8');
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x81;
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x81;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payload]);
}

function sendWs(socket, obj) {
  if (socket.destroyed || !socket.writable) {
    wsClients.delete(socket);
    return;
  }
  try {
    socket.write(encodeWsFrame(JSON.stringify(obj)));
  } catch {
    wsClients.delete(socket);
  }
}

function broadcast(obj) {
  if (wsClients.size === 0) return;
  const frame = encodeWsFrame(JSON.stringify(obj));
  for (const socket of wsClients) {
    if (socket.destroyed || !socket.writable) {
      wsClients.delete(socket);
      continue;
    }
    try {
      socket.write(frame);
    } catch {
      wsClients.delete(socket);
    }
  }
}

// --- Local config & persistent AI scene cache (uses AppData when running from packaged Portable .exe!) ---
const DATA_DIR = process.env.KROMA_DATA_DIR ? path.resolve(process.env.KROMA_DATA_DIR) : __dirname;
try { fs.mkdirSync(DATA_DIR, { recursive: true }); } catch {}
const CONFIG_PATH = path.join(DATA_DIR, '.kroma-config.json');
const AI_CACHE_PATH = path.join(DATA_DIR, '.kroma-ai-cache.json');
const MOTION_CACHE_PATH = path.join(DATA_DIR, '.kroma-motion-cache.json');
const CUSTOM_MOTION_DIR = path.join(DATA_DIR, 'custom-motion');
const CUSTOM_MOTION_INDEX = path.join(CUSTOM_MOTION_DIR, 'index.json');
try { fs.mkdirSync(CUSTOM_MOTION_DIR, { recursive: true }); } catch {}

function loadCustomMotionIndex() {
  try {
    const raw = JSON.parse(fs.readFileSync(CUSTOM_MOTION_INDEX, 'utf8'));
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}
let customMotionIndex = loadCustomMotionIndex();
function saveCustomMotionIndex() {
  try {
    fs.mkdirSync(CUSTOM_MOTION_DIR, { recursive: true });
    fs.writeFileSync(CUSTOM_MOTION_INDEX, JSON.stringify(customMotionIndex, null, 2), 'utf8');
  } catch {}
}

function getMotionAlbumKey(artist, album, title) {
  const mainArtist = cleanQuery((artist || '').split(/[,;&]/)[0]);
  const cleanAlbum = cleanQuery(album || '');
  const cleanTitle = cleanQuery(title || '');
  if (!mainArtist || (!cleanAlbum && !cleanTitle)) return '';
  return `${normalizeText(mainArtist)}|${normalizeText(cleanAlbum || cleanTitle)}`;
}

function findCustomMotionForTrack(title, artist, album) {
  const key = getMotionAlbumKey(artist, album, title);
  if (key && customMotionIndex[key]?.file) {
    const fp = path.join(CUSTOM_MOTION_DIR, customMotionIndex[key].file);
    if (fs.existsSync(fp)) {
      const url = `/custom-motion/${encodeURIComponent(customMotionIndex[key].file)}?v=${customMotionIndex[key].addedAt || 1}`;
      return { coverUrl: url, backdropUrl: url, isCustom: true, source: 'custom' };
    }
  }

  // Also auto-match any .mp4/.webm files manually dropped into custom-motion/ folder!
  try {
    const files = fs.readdirSync(CUSTOM_MOTION_DIR).filter((f) => /\.(mp4|webm|mov)$/i.test(f));
    if (files.length === 0) return null;
    const normAlbum = normalizeText(cleanQuery(album || ''));
    const normTitle = normalizeText(cleanQuery(title || ''));
    const normArtist = normalizeText(cleanQuery((artist || '').split(/[,;&]/)[0]));
    for (const file of files) {
      const base = normalizeText(path.basename(file, path.extname(file)));
      if (!base || base.length < 3) continue;
      if (
        (normAlbum && normAlbum.length >= 3 && (base === normAlbum || (base.includes(normAlbum) && (!normArtist || base.includes(normArtist) || normAlbum.length >= 6)))) ||
        (normTitle && normTitle.length >= 4 && base.includes(normTitle) && (!normArtist || base.includes(normArtist)))
      ) {
        const stat = fs.statSync(path.join(CUSTOM_MOTION_DIR, file));
        const url = `/custom-motion/${encodeURIComponent(file)}?v=${Math.floor(stat.mtimeMs)}`;
        return { coverUrl: url, backdropUrl: url, isCustom: true, source: 'custom-folder' };
      }
    }
  } catch {}
  return null;
}
function loadConfig() {
  try {
    return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8')) || {};
  } catch {
    return {};
  }
}
function saveConfig(cfg) {
  try {
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(cfg, null, 2), 'utf8');
  } catch {}
}
let appConfig = loadConfig();

const aiDirectorCache = new Map();
try {
  const savedAi = JSON.parse(fs.readFileSync(AI_CACHE_PATH, 'utf8'));
  if (savedAi && typeof savedAi === 'object') {
    for (const [k, v] of Object.entries(savedAi)) {
      if (v && (Array.isArray(v.emitters) || v.backdrop)) aiDirectorCache.set(k, v);
    }
  }
} catch {}
function persistAiCache() {
  try {
    // Keep up to 120 most recent album scenes on disk
    const entries = Array.from(aiDirectorCache.entries()).slice(-120);
    fs.writeFileSync(AI_CACHE_PATH, JSON.stringify(Object.fromEntries(entries)), 'utf8');
  } catch {}
}

const motionCoverCache = new Map();
try {
  const savedMotion = JSON.parse(fs.readFileSync(MOTION_CACHE_PATH, 'utf8'));
  if (savedMotion && typeof savedMotion === 'object') {
    for (const [k, v] of Object.entries(savedMotion)) {
      if (typeof v === 'string' && v) {
        motionCoverCache.set(k, { coverUrl: v, backdropUrl: v, source: 'apple' });
      } else if (v && typeof v === 'object' && v.coverUrl) {
        motionCoverCache.set(k, v);
      }
    }
  }
} catch {}
function persistMotionCache() {
  try {
    const entries = Array.from(motionCoverCache.entries()).slice(-300);
    fs.writeFileSync(MOTION_CACHE_PATH, JSON.stringify(Object.fromEntries(entries)), 'utf8');
  } catch {}
}

// --- Track state, HD Cover Art, Apple Music Motion Cover, Trivia, Translation, AI Director & Lyrics ---
const lyricsCache = new Map();
const coverCache = new Map();
const triviaCache = new Map();
const translationCache = new Map();
const romanizationCache = new Map();
const NON_LATIN_RE = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u0400-\u04ff\u0600-\u06ff\u0370-\u03ff\u0e00-\u0e7f\u0900-\u097f\u0590-\u05ff\u1100-\u11ff\u3130-\u318f]/;

function setBoundedCache(map, key, value, maxSize = 120) {
  if (map.has(key)) map.delete(key);
  map.set(key, value);
  while (map.size > maxSize) {
    const oldest = map.keys().next().value;
    map.delete(oldest);
  }
}
let aiDebounceTimer = null;
let currentTrack = {
  active: false,
  title: '',
  artist: '',
  album: '',
  appId: '',
  status: 'Stopped',
  positionMs: 0,
  durationMs: 0,
  lastUpdatedMs: Date.now(),
  serverNowMs: Date.now(),
  cover: '',
  motionCoverUrl: '',
  motionBackdropUrl: '',
  motionIsCustom: false,
  lyrics: null,
  trivia: null,
  aiScene: null,
};
let lastTrackKey = '';
let audioConnected = false;

function normalizeText(str) {
  return (str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchJsonWithTimeout(url, headers = {}, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers, signal: controller.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function downloadImageAsDataUrl(imageUrl) {
  if (!imageUrl) return '';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(imageUrl, { signal: controller.signal });
    if (!res.ok) return '';
    const ct = res.headers.get('content-type') || 'image/jpeg';
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 500) return '';
    return `data:${ct};base64,${buf.toString('base64')}`;
  } catch {
    return '';
  } finally {
    clearTimeout(timer);
  }
}

async function fetchCoverArt(title, artist, album) {
  const key = `${title}|${artist}|${album}`;
  if (coverCache.has(key)) return coverCache.get(key);
  if (!title) return '';

  const mainArtist = cleanQuery(artist.split(/[,;&]/)[0]);
  const cleanTitle = cleanQuery(title);
  const normTitle = normalizeText(cleanTitle);
  const normArtist = normalizeText(mainArtist);

  // 1. Try Deezer API (provides crisp 1000x1000 cover_xl)
  let imageUrl = '';
  const dzQuery = encodeURIComponent(`${cleanTitle} ${mainArtist}`.trim());
  const dz = await fetchJsonWithTimeout(`https://api.deezer.com/search?q=${dzQuery}&limit=8`);
  if (dz && Array.isArray(dz.data) && dz.data.length > 0) {
    let best = null;
    let bestScore = -1;
    for (const item of dz.data) {
      let score = 0;
      const t = normalizeText(item.title || '');
      const a = normalizeText(item.artist?.name || '');
      if (t === normTitle) score += 50;
      else if (t.includes(normTitle) || normTitle.includes(t)) score += 25;
      if (a === normArtist) score += 40;
      else if (a.includes(normArtist) || normArtist.includes(a)) score += 20;
      if (album && normalizeText(item.album?.title || '') === normalizeText(album)) score += 20;
      if (score > bestScore) {
        bestScore = score;
        best = item;
      }
    }
    const chosen = best || dz.data[0];
    imageUrl = chosen?.album?.cover_xl || chosen?.album?.cover_big || chosen?.album?.cover_medium || '';
  }

  // 2. Fallback to iTunes Search API (600x600)
  if (!imageUrl) {
    const itQuery = encodeURIComponent(`${cleanTitle} ${mainArtist}`.trim());
    const it = await fetchJsonWithTimeout(`https://itunes.apple.com/search?term=${itQuery}&entity=song&limit=6`);
    if (it && Array.isArray(it.results) && it.results.length > 0) {
      const match =
        it.results.find((r) => normalizeText(r.artistName).includes(normArtist)) ||
        it.results[0];
      if (match?.artworkUrl100) {
        imageUrl = match.artworkUrl100.replace(/100x100bb/i, '600x600bb');
      }
    }
  }

  const dataUrl = await downloadImageAsDataUrl(imageUrl);
  if (dataUrl) setBoundedCache(coverCache, key, dataUrl, 40);
  return dataUrl;
}

async function fetchTextWithTimeout(url, headers = {}, timeoutMs = 7000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers, signal: controller.signal });
    if (!res.ok) return '';
    return await res.text();
  } catch {
    return '';
  } finally {
    clearTimeout(timer);
  }
}

function stripEditionSuffixes(name) {
  return (name || '')
    .replace(/\s*[\(\[](?:deluxe|super deluxe|expanded|remaster(?:ed)?|anniversary|explicit|clean|bonus track|special|collector|live|complete|standard|edition|version)[^\)\]]*[\)\]]/gi, '')
    .replace(/\s*[-–—]\s*(?:single|ep|deluxe|remastered|expanded).*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

async function extractAppleMotionFromPage(albumUrl) {
  const html = await fetchTextWithTimeout(
    albumUrl,
    { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36' },
    7000
  );
  const masterMatches = html.match(/https:\/\/mvod\.itunes\.apple\.com\/[^"\\\s<]+\.m3u8/g);
  if (!masterMatches || masterMatches.length === 0) return null;

  const uniqueMasters = Array.from(new Set(masterMatches));
  let bestSquareVariant = '';
  let bestSquareScore = -1;
  let bestTallVariant = '';
  let bestTallScore = -1;

  for (const masterUrl of uniqueMasters.slice(0, 6)) {
    const m3u8 = await fetchTextWithTimeout(masterUrl, {}, 5500);
    if (!m3u8) continue;
    const lines = m3u8.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!line.startsWith('#EXT-X-STREAM-INF:')) continue;
      const nextUrl = (lines[i + 1] || '').trim();
      if (!nextUrl || nextUrl.startsWith('#')) continue;
      // Prefer H.264 (avc1) for 100% hardware decoding in Electron/Chromium
      if (!/CODECS="[^"]*avc1/i.test(line)) continue;

      const resMatch = /RESOLUTION=(\d+)x(\d+)/i.exec(line);
      const w = resMatch ? parseInt(resMatch[1], 10) : 0;
      const h = resMatch ? parseInt(resMatch[2], 10) : 0;
      if (!w || !h) continue;
      const ratio = w / h;
      const isSquare = Math.abs(ratio - 1.0) <= 0.08;
      const isTallOrWide = ratio < 0.85 || ratio > 1.2;
      const fullUrl = new URL(nextUrl, masterUrl).toString();

      if (isSquare) {
        const sc = Math.min(1400, w);
        if (sc > bestSquareScore) {
          bestSquareScore = sc;
          bestSquareVariant = fullUrl;
        }
      } else if (isTallOrWide) {
        const sc = Math.min(1600, Math.max(w, h));
        if (sc > bestTallScore) {
          bestTallScore = sc;
          bestTallVariant = fullUrl;
        }
      }
    }
  }

  const resolveMp4 = async (variantUrl) => {
    if (!variantUrl) return '';
    const variantM3u8 = await fetchTextWithTimeout(variantUrl, {}, 5500);
    const mapMatch = /#EXT-X-MAP:URI="([^"]+\.mp4)"/i.exec(variantM3u8);
    return mapMatch ? new URL(mapMatch[1], variantUrl).toString() : '';
  };

  const [squareMp4, tallMp4] = await Promise.all([
    resolveMp4(bestSquareVariant),
    resolveMp4(bestTallVariant),
  ]);

  if (!squareMp4 && !tallMp4) return null;
  return {
    coverUrl: squareMp4 || tallMp4,
    backdropUrl: tallMp4 || squareMp4,
    isCustom: false,
    source: 'apple',
  };
}

async function fetchAppleMotionCover(title, artist, album) {
  // 1. Always check user's custom local .mp4/.webm covers FIRST (instant!)
  const customHit = findCustomMotionForTrack(title, artist, album);
  if (customHit) {
    console.log(`[Custom Motion] Video local encontrado para "${album || title}"`);
    return customHit;
  }

  const mainArtist = cleanQuery((artist || '').split(/[,;&]/)[0]);
  const cleanAlbum = cleanQuery(album || '');
  const baseAlbum = stripEditionSuffixes(cleanAlbum);
  const cleanTitle = cleanQuery(title || '');
  if (!mainArtist || (!cleanAlbum && !cleanTitle)) return null;

  const cacheKey = getMotionAlbumKey(artist, album, title);
  if (motionCoverCache.has(cacheKey)) {
    const cached = motionCoverCache.get(cacheKey);
    // Retry misses after 6 hours instead of permanently blocking
    if (cached && cached.coverUrl) return cached;
    if (cached && cached.missedAt && Date.now() - cached.missedAt < 6 * 3600 * 1000) return null;
  }

  try {
    const normArtist = normalizeText(mainArtist);
    const normAlbum = normalizeText(baseAlbum || cleanAlbum || cleanTitle);
    const candidateUrls = [];
    const seenIds = new Set();

    const addCandidates = (results, requireAlbumMatch = false) => {
      if (!Array.isArray(results)) return;
      const scored = [];
      for (const r of results) {
        if (!r?.collectionViewUrl) continue;
        const aName = normalizeText(r.artistName || '');
        const cName = normalizeText(stripEditionSuffixes(r.collectionName || ''));
        if (!aName.includes(normArtist) && !normArtist.includes(aName)) continue;
        // Skip obvious karaoke/tribute knockoffs
        if (/\b(karaoke|tribute|lullaby|piano version|8-bit)\b/i.test(r.collectionName || '')) continue;
        let sc = 10;
        if (aName === normArtist) sc += 30;
        if (normAlbum && cName === normAlbum) sc += 50;
        else if (normAlbum && (cName.includes(normAlbum) || normAlbum.includes(cName))) sc += 25;
        else if (requireAlbumMatch) continue;
        if (/deluxe|expanded|complete|anniversary/i.test(r.collectionName || '')) sc += 4;
        scored.push({ url: r.collectionViewUrl, id: r.collectionId || r.collectionViewUrl, sc });
      }
      scored.sort((a, b) => b.sc - a.sc);
      for (const s of scored) {
        if (!seenIds.has(s.id)) {
          seenIds.add(s.id);
          candidateUrls.push(s.url);
        }
      }
    };

    // Query 1: Artist + exact album (up to 10 editions so we catch Standard + Deluxe + Explicit)
    if (cleanAlbum) {
      const q1 = encodeURIComponent(`${mainArtist} ${cleanAlbum}`.trim());
      const it1 = await fetchJsonWithTimeout(`https://itunes.apple.com/search?term=${q1}&entity=album&limit=10`, {}, 5500);
      addCandidates(it1?.results, true);
    }

    // Query 2: Artist + stripped base album (catches Deluxe/Remastered naming differences between Spotify & Apple)
    if (baseAlbum && normalizeText(baseAlbum) !== normalizeText(cleanAlbum)) {
      const q2 = encodeURIComponent(`${mainArtist} ${baseAlbum}`.trim());
      const it2 = await fetchJsonWithTimeout(`https://itunes.apple.com/search?term=${q2}&entity=album&limit=8`, {}, 5500);
      addCandidates(it2?.results, true);
    }

    // Query 3: Fallback by song title (crucial for singles or mismatched compilation album names)
    if (candidateUrls.length < 2 && cleanTitle) {
      const q3 = encodeURIComponent(`${mainArtist} ${cleanTitle}`.trim());
      const it3 = await fetchJsonWithTimeout(`https://itunes.apple.com/search?term=${q3}&entity=song&limit=8`, {}, 5500);
      addCandidates(it3?.results, false);
    }

    // Inspect up to top 3 distinct Apple Music album editions until we find an animated one!
    for (const albumUrl of candidateUrls.slice(0, 3)) {
      const found = await extractAppleMotionFromPage(albumUrl);
      if (found) {
        console.log(
          `[Apple Motion] Portada animada oficial encontrada para "${album || title}"` +
            (found.backdropUrl !== found.coverUrl ? ' (Cuadrada + Panorámica)' : '')
        );
        motionCoverCache.set(cacheKey, found);
        persistMotionCache();
        return found;
      }
    }

    motionCoverCache.set(cacheKey, { coverUrl: '', missedAt: Date.now() });
    return null;
  } catch {
    return null;
  }
}

function buildVeoProPrompt(trackObj) {
  const scene = trackObj.aiScene;
  const moodHint = scene?.sceneSummary ? ` Atmospheric mood: "${scene.sceneSummary}".` : '';
  const fxLabels = {
    fireJet: 'subtle glowing embers and heat shimmer',
    smokePlume: 'soft curling atmospheric mist and smoke',
    godRay: 'slowly drifting volumetric light beams',
    flare: 'gentle pulsing lens glow and rim lighting',
    lightning: 'distant moody atmospheric light flickers',
    waterSurface: 'soft shimmering liquid reflections',
    rain: 'fine cinematic rain droplets and haze',
    snow: 'delicate floating snow motes',
    petals: 'slowly drifting petals in a gentle breeze',
    embers: 'warm rising sparks and glowing dust',
    stars: 'twinkling cosmic starlight',
    aurora: 'flowing ethereal ambient color ribbons',
    butterflies: 'gentle fluttering silhouettes in the light',
    orbitalRings: 'subtle luminous halo glow',
    cyberGrid: 'pulsing neon ambient reflections',
    dustMotes: 'floating cinematic dust particles in light',
  };
  const emitterHints = Array.isArray(scene?.emitters)
    ? scene.emitters
        .slice(0, 3)
        .map((e) => fxLabels[e.type] || '')
        .filter(Boolean)
        .join(', ')
    : '';
  const fxCue = emitterHints ? ` Focus on: ${emitterHints}.` : '';

  return (
    `Create a seamless, hypnotic, slow-motion cinemagraph loop from this exact image.` +
    ` Keep the exact original framing, palette, art style, and static composition intact with zero jump cuts, no added text, and no sudden camera zooms.` +
    ` Animate only the ambient environment, lighting, shadows, fabric/air movement, and subtle atmospheric depth in smooth 24fps cinematic motion designed to loop smoothly.${moodHint}${fxCue}`
  );
}

async function fetchTrackTrivia(title, artist, album) {
  const key = `${title}|${artist}|${album}`;
  if (triviaCache.has(key)) return triviaCache.get(key);
  if (!title) return null;

  const mainArtist = cleanQuery((artist || '').split(/[,;&]/)[0]);
  const cleanTitle = cleanQuery(title);
  const info = { year: '', genre: '', bpm: 0, albumLabel: '', summary: '' };

  // 1. Deezer track + album metadata (release year, genre, BPM)
  const dzQuery = encodeURIComponent(`${cleanTitle} ${mainArtist}`.trim());
  const dz = await fetchJsonWithTimeout(`https://api.deezer.com/search?q=${dzQuery}&limit=3`, {}, 5000);
  const hit = dz?.data?.[0];
  if (hit?.id) {
    const trackDetail = await fetchJsonWithTimeout(`https://api.deezer.com/track/${hit.id}`, {}, 4500);
    if (trackDetail) {
      if (trackDetail.release_date) info.year = String(trackDetail.release_date).slice(0, 4);
      if (trackDetail.bpm > 40) info.bpm = Math.round(trackDetail.bpm);
    }
    if (hit.album?.id) {
      const albDetail = await fetchJsonWithTimeout(`https://api.deezer.com/album/${hit.album.id}`, {}, 4500);
      if (albDetail) {
        if (!info.year && albDetail.release_date) info.year = String(albDetail.release_date).slice(0, 4);
        if (albDetail.genres?.data?.[0]?.name) info.genre = albDetail.genres.data[0].name;
        if (albDetail.label) info.albumLabel = albDetail.label;
      }
    }
  }

  // 2. Concise Wikipedia artist/song context (ES first, fallback EN)
  const wikiHeaders = { 'User-Agent': 'ArtPulseVisualizer/1.0 (local desktop app)' };
  const tryWiki = async (lang, query) => {
    const url = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(query.replace(/\s+/g, '_'))}`;
    const res = await fetchJsonWithTimeout(url, wikiHeaders, 4500);
    if (res && res.type === 'standard' && res.extract && res.extract.length > 40) {
      // First 1-2 clean sentences (max ~190 chars)
      const sentences = res.extract.match(/[^.!?]+[.!?]+/g) || [res.extract];
      let out = sentences[0].trim();
      if (out.length < 95 && sentences[1]) out += ' ' + sentences[1].trim();
      if (out.length > 210) out = out.slice(0, 207).trim() + '...';
      return out;
    }
    return '';
  };

  if (mainArtist) {
    info.summary =
      (await tryWiki('es', `${cleanTitle} (canción)`)) ||
      (await tryWiki('es', mainArtist)) ||
      (await tryWiki('en', mainArtist)) ||
      '';
  }

  const hasAny = Boolean(info.year || info.genre || info.summary);
  const result = hasAny ? info : null;
  setBoundedCache(triviaCache, key, result, 150);
  return result;
}

async function translateLinesToSpanish(trackKey, lines) {
  if (!Array.isArray(lines) || lines.length === 0) return { sameLang: true, lines: [] };
  if (translationCache.has(trackKey)) return translationCache.get(trackKey);

  // Batch lines using a safe delimiter in chunks of ~22 lines
  const texts = lines.map((l) => (typeof l === 'string' ? l : l.text || ''));
  const translated = new Array(texts.length).fill('');
  let detectedLang = '';

  const CHUNK = 20;
  for (let start = 0; start < texts.length; start += CHUNK) {
    const slice = texts.slice(start, start + CHUNK);
    const joined = slice.join('\n');
    const url =
      'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=es&dt=t&q=' +
      encodeURIComponent(joined);
    const data = await fetchJsonWithTimeout(url, {}, 6500);
    if (!Array.isArray(data)) continue;
    if (!detectedLang && typeof data[2] === 'string') detectedLang = data[2].toLowerCase();
    if (detectedLang === 'es') {
      const res = { sameLang: true, lang: 'es', lines: [] };
      translationCache.set(trackKey, res);
      return res;
    }
    const full = Array.isArray(data[0]) ? data[0].map((seg) => seg[0] || '').join('') : '';
    const parts = full.split('\n');
    for (let i = 0; i < slice.length; i++) {
      translated[start + i] = (parts[i] || '').trim();
    }
  }

  const result = { sameLang: false, lang: detectedLang || 'auto', lines: translated };
  setBoundedCache(translationCache, trackKey, result, 150);
  return result;
}

function cleanRomanizedLine(str) {
  return (str || '')
    .replace(/\s+([',.!?;:])/g, '$1')
    .replace(/([a-zA-Z])'\s+([a-zA-Z])/g, "$1'$2")
    .replace(/\s+/g, ' ')
    .trim();
}

async function romanizeSingleLine(text) {
  const url =
    'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=es&dt=rm&q=' +
    encodeURIComponent(text);
  const data = await fetchJsonWithTimeout(url, {}, 5500);
  if (!Array.isArray(data) || !Array.isArray(data[0])) return '';
  const rm = data[0].map((seg) => (Array.isArray(seg) && typeof seg[3] === 'string' ? seg[3] : '')).join('');
  return cleanRomanizedLine(rm);
}

async function romanizeLines(trackKey, lines) {
  if (!Array.isArray(lines) || lines.length === 0) return { needed: false, lang: '', lines: [] };
  if (romanizationCache.has(trackKey)) return romanizationCache.get(trackKey);

  const texts = lines.map((l) => (typeof l === 'string' ? l : l.text || ''));
  const targetIndices = [];
  for (let i = 0; i < texts.length; i++) {
    if (NON_LATIN_RE.test(texts[i])) targetIndices.push(i);
  }
  if (targetIndices.length === 0) {
    const emptyRes = { needed: false, lang: '', lines: [] };
    romanizationCache.set(trackKey, emptyRes);
    return emptyRes;
  }

  const out = new Array(texts.length).fill('');
  let detectedLang = '';
  const CHUNK = 10;

  for (let start = 0; start < targetIndices.length; start += CHUNK) {
    const idxSlice = targetIndices.slice(start, start + CHUNK);
    const sanitized = idxSlice.map((idx) => texts[idx].replace(/\//g, ', ').replace(/\s+/g, ' ').trim());
    const joined = sanitized.join(' / ');
    const url =
      'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=es&dt=rm&q=' +
      encodeURIComponent(joined);
    const data = await fetchJsonWithTimeout(url, {}, 6500);
    if (Array.isArray(data)) {
      if (!detectedLang && typeof data[2] === 'string') detectedLang = data[2].toLowerCase();
      const rawRm = Array.isArray(data[0])
        ? data[0].map((seg) => (Array.isArray(seg) && typeof seg[3] === 'string' ? seg[3] : '')).join('')
        : '';
      const parts = rawRm.split(/\s*\/\s*/).map(cleanRomanizedLine);
      if (parts.length === idxSlice.length && parts.some(Boolean)) {
        for (let k = 0; k < idxSlice.length; k++) {
          if (parts[k] && parts[k] !== texts[idxSlice[k]]) {
            out[idxSlice[k]] = parts[k];
          }
        }
        continue;
      }
    }
    // Exact per-line fallback if a batch ever mismatches delimiter count
    const fallbackResults = await Promise.all(idxSlice.map((idx) => romanizeSingleLine(texts[idx])));
    for (let k = 0; k < idxSlice.length; k++) {
      if (fallbackResults[k]) out[idxSlice[k]] = fallbackResults[k];
    }
  }

  const hasAny = out.some(Boolean);
  const result = { needed: hasAny, lang: detectedLang || 'auto', lines: hasAny ? out : [] };
  setBoundedCache(romanizationCache, trackKey, result, 150);
  return result;
}

// --- Native Windows Auto-Launch with Spotify (works with both Classic & Microsoft Store Spotify!) ---
const REG_RUN_KEY = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run';
const REG_RUN_NAME = 'LUMINA_SpotifyCompanion';
const LEGACY_REG_RUN_NAME = 'KROMA_SpotifyCompanion';
const COMPANION_PS1 = path.join(DATA_DIR, 'spotify-companion.ps1');
const COMPANION_VBS = path.join(DATA_DIR, 'spotify-companion.vbs');
const COMPANION_STOP = path.join(DATA_DIR, '.companion-stop');
const COMPANION_TARGET_FILE = path.join(DATA_DIR, '.companion-target');

function resolveKromaLaunchTarget() {
  // Prefer instant unpacked LUMINA.exe (~0.4s launch) over compressed Portable!
  const installed = path.join(process.env.LOCALAPPDATA || '', 'Programs', 'LUMINA', 'LUMINA.exe');
  if (fs.existsSync(installed)) return installed;
  if (process.env.KROMA_LAUNCH_TARGET && fs.existsSync(process.env.KROMA_LAUNCH_TARGET)) {
    return process.env.KROMA_LAUNCH_TARGET;
  }
  const unpacked = path.join(__dirname, 'dist', 'win-unpacked', 'LUMINA.exe');
  if (fs.existsSync(unpacked)) return unpacked;
  const bat = path.join(__dirname, 'LUMINA.bat');
  if (fs.existsSync(bat)) return bat;
  return process.execPath;
}

function isSpotifyCompanionEnabled() {
  try {
    execFileSync('reg.exe', ['query', REG_RUN_KEY, '/v', REG_RUN_NAME], { stdio: 'pipe', windowsHide: true });
    return true;
  } catch {
    return false;
  }
}

function setSpotifyCompanionEnabled(enable, silentRefresh = false) {
  appConfig.spotifyAutoLaunch = Boolean(enable);
  saveConfig(appConfig);

  // Always clean up legacy KROMA startup entry so it never conflicts with LUMINA
  try {
    execFileSync('reg.exe', ['delete', REG_RUN_KEY, '/v', LEGACY_REG_RUN_NAME, '/f'], { stdio: 'pipe', windowsHide: true });
  } catch {}

  if (!enable) {
    try { fs.writeFileSync(COMPANION_STOP, String(Date.now()), 'utf8'); } catch {}
    try {
      execFileSync('reg.exe', ['delete', REG_RUN_KEY, '/v', REG_RUN_NAME, '/f'], { stdio: 'pipe', windowsHide: true });
    } catch {}
    return { ok: true, enabled: false };
  }

  const target = resolveKromaLaunchTarget();
  const targetFileEsc = COMPANION_TARGET_FILE.replace(/'/g, "''");
  const stopEsc = COMPANION_STOP.replace(/'/g, "''");
  // v4 Instant Companion (CRITICAL FIX: clears ELECTRON_RUN_AS_NODE so LUMINA.exe ALWAYS opens its GUI window!):
  // - Polls every 600ms (~0.05% CPU) for instant detection!
  // - Triggers on EITHER cold Spotify.exe spawn (ms 0!) OR restoring Spotify from tray!
  // - Handles rapid close/reopen race condition cleanly!
  const ps1Content = [
    `$ErrorActionPreference = 'SilentlyContinue'`,
    `Remove-Item Env:\\ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue`,
    `$createdNew = $false`,
    `$mutex = New-Object System.Threading.Mutex($true, 'Global\\LuminaSpotifyCompanionMutex_v4', [ref]$createdNew)`,
    `if (-not $createdNew) { exit 0 }`,
    `$targetFile = '${targetFileEsc}'`,
    `$stopFile = '${stopEsc}'`,
    `if (Test-Path $stopFile) { Remove-Item -Force $stopFile }`,
    `function Get-SpotifyState {`,
    `  $procs = Get-Process -Name 'Spotify' -ErrorAction SilentlyContinue`,
    `  if (-not $procs) { return @{ proc = $false; vis = $false } }`,
    `  $vis = $false`,
    `  foreach ($p in $procs) { if ($p.MainWindowHandle -ne [IntPtr]::Zero) { $vis = $true; break } }`,
    `  return @{ proc = $true; vis = $vis }`,
    `}`,
    `function Test-LuminaRunning {`,
    `  if (Get-Process -Name 'LUMINA' -ErrorAction SilentlyContinue) { return $true }`,
    `  $ep = Get-Process -Name 'electron' -ErrorAction SilentlyContinue`,
    `  if ($ep) { foreach ($p in $ep) { if ($p.MainWindowTitle -eq 'LUMINA') { return $true } } }`,
    `  return $false`,
    `}`,
    `$prev = Get-SpotifyState`,
    `$lastLaunch = [DateTime]::MinValue`,
    `while ($true) {`,
    `  if (Test-Path $stopFile) { break }`,
    `  $cur = Get-SpotifyState`,
    `  $justOpened = ($cur.proc -and (-not $prev.proc)) -or ($cur.vis -and (-not $prev.vis))`,
    `  if ($justOpened -and (([DateTime]::UtcNow - $lastLaunch).TotalSeconds -gt 4)) {`,
    `    # If LUMINA was mid-closing from a rapid Spotify restart, wait briefly and re-verify!`,
    `    if (Test-LuminaRunning) { Start-Sleep -Milliseconds 1300 }`,
    `    if (-not (Test-LuminaRunning)) {`,
    `      $t = if (Test-Path $targetFile) { (Get-Content -Path $targetFile -Raw).Trim() } else { '' }`,
    `      if ($t -and (Test-Path $t)) {`,
    `        Remove-Item Env:\\ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue`,
    `        $lastLaunch = [DateTime]::UtcNow`,
    `        if ($t.EndsWith('.bat')) {`,
    `          Start-Process -FilePath 'cmd.exe' -ArgumentList '/c', ('"' + $t + '"') -WindowStyle Hidden`,
    `        } else {`,
    `          Start-Process -FilePath $t`,
    `        }`,
    `      }`,
    `    }`,
    `  }`,
    `  $prev = $cur`,
    `  Start-Sleep -Milliseconds 600`,
    `}`,
    `$mutex.ReleaseMutex()`,
  ].join('\r\n');

  const vbsEsc = COMPANION_PS1.replace(/"/g, '""');
  const vbsContent =
    `Set shell = CreateObject("WScript.Shell")\r\n` +
    `shell.Environment("PROCESS").Remove("ELECTRON_RUN_AS_NODE")\r\n` +
    `shell.Run "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File """ & "${vbsEsc}" & """", 0, False\r\n`;

  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(COMPANION_TARGET_FILE, target, 'utf8');
    if (fs.existsSync(COMPANION_STOP)) fs.unlinkSync(COMPANION_STOP);
    fs.writeFileSync(COMPANION_PS1, ps1Content, 'utf8');
    fs.writeFileSync(COMPANION_VBS, vbsContent, 'utf8');
    const regVal = `wscript.exe "${COMPANION_VBS}"`;
    execFileSync(
      'reg.exe',
      ['add', REG_RUN_KEY, '/v', REG_RUN_NAME, '/t', 'REG_SZ', '/d', regVal, '/f'],
      { stdio: 'pipe', windowsHide: true }
    );
    // CRITICAL: Strip ELECTRON_RUN_AS_NODE before spawning wscript so LUMINA.exe opens its GUI window!
    const cleanEnv = { ...process.env };
    delete cleanEnv.ELECTRON_RUN_AS_NODE;
    const child = spawn('wscript.exe', [COMPANION_VBS], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
      env: cleanEnv,
    });
    child.unref();
    if (!silentRefresh) console.log(`[Spotify Companion] Activado -> ${target}`);
    return { ok: true, enabled: true, target };
  } catch (err) {
    return { ok: false, enabled: isSpotifyCompanionEnabled(), error: err.message };
  }
}

// --- Official Spotify Web API (OAuth 2.0 PKCE — Playlists, Liked Songs, Search, Queue & Full Playback Control) ---
const DEFAULT_SPOTIFY_CLIENT_ID = '2f38e5941529410c87d708786bc43221';
const SPOTIFY_REDIRECT_URI = `http://127.0.0.1:${PORT}/api/spotify/callback`;
const SPOTIFY_SCOPES = [
  'user-read-playback-state',
  'user-modify-playback-state',
  'user-read-currently-playing',
  'playlist-read-private',
  'playlist-read-collaborative',
  'user-library-read',
  'user-library-modify',
  'user-read-recently-played',
].join(' ');

let pkceState = '';
let pkceVerifier = '';

function getSpotifyClientId() {
  return (appConfig.spotifyClientId || DEFAULT_SPOTIFY_CLIENT_ID || '').trim();
}

function base64UrlEncode(buf) {
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function getSpotifyAccessToken() {
  const clientId = getSpotifyClientId();
  if (!clientId || !appConfig.spotifyRefreshToken) return '';
  if (appConfig.spotifyAccessToken && Date.now() < (appConfig.spotifyTokenExpiry || 0) - 45000) {
    return appConfig.spotifyAccessToken;
  }
  try {
    const body = new URLSearchParams({
      client_id: clientId,
      grant_type: 'refresh_token',
      refresh_token: appConfig.spotifyRefreshToken,
    });
    const res = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
    if (!res.ok) return '';
    const data = await res.json();
    if (!data?.access_token) return '';
    appConfig.spotifyAccessToken = data.access_token;
    if (data.refresh_token) appConfig.spotifyRefreshToken = data.refresh_token;
    appConfig.spotifyTokenExpiry = Date.now() + Number(data.expires_in || 3600) * 1000;
    saveConfig(appConfig);
    return appConfig.spotifyAccessToken;
  } catch {
    return '';
  }
}

async function spotifyApi(endpoint, method = 'GET', bodyObj = null) {
  const token = await getSpotifyAccessToken();
  if (!token) return { ok: false, status: 401, error: 'Conecta tu cuenta de Spotify primero' };
  const url = endpoint.startsWith('http') ? endpoint : `https://api.spotify.com/v1${endpoint}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const opts = {
      method,
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    };
    if (bodyObj !== null) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(bodyObj);
    }
    const res = await fetch(url, opts);
    if (res.status === 204) return { ok: true, status: 204, data: null };
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch {}
    if (!res.ok) {
      return { ok: false, status: res.status, error: data?.error?.message || `HTTP ${res.status}`, data };
    }
    return { ok: true, status: res.status, data };
  } catch (err) {
    return { ok: false, status: 0, error: err.message };
  } finally {
    clearTimeout(timer);
  }
}

function mapSpotifyTrackItem(t, fallbackCover = '') {
  if (!t || !t.uri) return null;
  const imgs = t.album?.images || [];
  const cover = imgs[1]?.url || imgs[0]?.url || fallbackCover || '';
  return {
    id: t.id || '',
    uri: t.uri,
    name: t.name || '',
    artist: Array.isArray(t.artists) ? t.artists.map((a) => a.name).join(', ') : '',
    album: t.album?.name || '',
    durationMs: Number(t.duration_ms || 0),
    cover,
  };
}

async function playOnSpotifyDevice(payload) {
  let res = await spotifyApi('/me/player/play', 'PUT', payload);
  if (!res.ok && (res.status === 404 || /no active device/i.test(res.error || ''))) {
    // Auto-select Desktop Spotify device if no device is currently active!
    const devs = await spotifyApi('/me/player/devices');
    const list = devs?.data?.devices || [];
    const best = list.find((d) => d.is_active) || list.find((d) => /computer/i.test(d.type || '')) || list[0];
    if (best?.id) {
      res = await spotifyApi(`/me/player/play?device_id=${encodeURIComponent(best.id)}`, 'PUT', payload);
    }
  }
  return res;
}

async function analyzeCoverWithGemini(trackKey, coverDataUrl, title, artist, album) {
  const apiKey = (appConfig.geminiApiKey || process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || !appConfig.aiDirectorEnabled || !coverDataUrl) return null;

  // Cache by album+artist (v5: crash-proof Declarative Cinema VFX Blueprint!)
  const cacheKey = album ? `v5|${artist}|${album}` : `v5|${artist}|${title}`;
  if (aiDirectorCache.has(cacheKey)) return aiDirectorCache.get(cacheKey);

  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(coverDataUrl);
  if (!match) return null;
  const mimeType = match[1];
  const base64Data = match[2];

  const prompt = `Eres el Director de Arte y Supervisor de VFX de Apple Music para "KROMA" (modo Génesis).
Analiza esta obra musical y su portada adjunta:
- Canción: "${title}"
- Artista: "${artist}"
- Álbum: "${album || 'Sencillo'}"

Tu tarea es diseñar una escena cinematográfica ÚNICA, ELEGANTE y 100% COHERENTE con lo que ves en la portada y el género/emoción del tema, devolviendo un plano declarativo JSON (sin código JS) que nuestro motor de estudio ejecutará a 60 FPS.

Devuelve ÚNICAMENTE un JSON válido (sin markdown):
{
  "sceneSummary": "título poético breve en español (máx 5 palabras)",
  "backdrop": {
    "style": "expand_dream",
    "intensity": 0.85
  },
  "coverFx": {
    "style": "diorama",
    "parallaxDepth": 1.3
  },
  "emitters": [
    {
      "type": "godRay",
      "anchor": "cover",
      "nx": 0.5,
      "ny": 0.5,
      "angleDeg": -35,
      "scale": 1.1,
      "intensity": 0.75,
      "colorIdx": 0,
      "reactTo": "bass"
    }
  ]
}

OPCIONES DE "backdrop.style" (el fondo WebGL de toda la pantalla — ¡varía inteligentemente según cada álbum!):
- "expand_dream": Expande pictóricamente los píxeles reales de la portada por toda la pantalla (estilo Apple Music Full-Bleed).
- "cinematic_horizon": Expande la parte superior de la portada en cielo y refleja la inferior en un suelo/agua brillante con ondas.
- "kaleido_silk": Arremolina los colores reales de la portada como seda líquida / óleo vivo.
- "void_spotlight": Sala oscura dramática con reflectores volumétricos teñidos con la paleta de la portada.
- "nebula_warp": Túnel / nebulosa 3D profunda acelerando al BPM (ideal espacio, electrónica, futurista, nocturno).
- "fluid_ink": Simulador fluido de tinta en agua con los 5 colores reales de la portada.

OPCIONES DE "coverFx.style": "diorama" | "flutter" | "liquid" | "hologram" | "flame".

OPCIONES DE "emitters" (diseña entre 3 y 6 capas combinadas con maestría cinematográfica):
- "fireJet": ráfaga real de fuego volumétrico con chispas (úsalas desde la coordenada exacta nx,ny de una boca de dragón, llama o antorcha en la portada con anchor:"cover" y reactTo:"periodic" o "beat"!).
- "smokePlume": humo/bruma/vapor volumétrico rizado saliendo desde (nx,ny).
- "godRay": haces de luz volumétricos suaves (sol, focos, luz divina).
- "flare": lens-flare anamórfico sutil en puntos de luz (faros, sol, estrellas, neón).
- "lightning": relámpagos fractales eléctricos (tormentas, rock/punk/metal/energía).
- "waterSurface": reflejos y ondas de mar/agua en la zona inferior de la pantalla.
- "rain": lluvia atmosférica multicapa con profundidad.
- "snow": nieve suave cayendo con brisa.
- "petals": pétalos/hojas elegantes cayendo con curvas suaves.
- "embers": brasas/chispas ascendentes cálidas.
- "stars": cielo estrellado titilante en la parte superior.
- "aurora": cortinas suaves de aurora/seda luminosa ondulando con las voces.
- "butterflies": mariposas estilizadas con alas batiendo en vuelo suave (solo si encaja con mariposas/naturaleza/sueño!).
- "orbitalRings": anillos planetarios 3D inclinados orbitando suavemente alrededor de la portada.
- "cyberGrid": horizonte de rejilla 3D retro-futurista avanzando al ritmo.
- "dustMotes": motas de luz cinematográficas muy finas flotando en el aire.

REGLAS PARA CADA EMITTER:
- "anchor": "cover" (nx,ny de 0.0 a 1.0 sobre la portada — ideal para que fuego/humo/luz salgan exactamente del dragón, persona u objeto!) o "screen" (nx,ny de 0.0 a 1.0 sobre toda la pantalla).
- "angleDeg": ángulo en grados (-90 es arriba, 0 derecha, 90 abajo, -35 arriba-derecha).
- "scale": 0.6 a 1.6. "intensity": 0.35 a 1.0.
- "colorIdx": 0, 1, 2, 3 o 4 (usa los colores reales de la portada).
- "reactTo": "bass" | "mid" | "high" | "beat" | "periodic" (periodic hace ráfagas dramáticas cada pocos segundos, ¡increíble para fuego de dragón, relámpagos o destellos!).`;

  // Clean multi-model cascade including Gemma 4 31B/26B multimodal (separate free quota pool!)
  const attempts = [
    { model: 'gemini-3-flash-preview', jsonMode: true, delayMs: 0 },
    { model: 'gemini-flash-latest', jsonMode: true, delayMs: 0 },
    { model: 'gemini-flash-lite-latest', jsonMode: true, delayMs: 0 },
    { model: 'gemma-4-31b-it', jsonMode: false, delayMs: 0 },
    { model: 'gemma-4-26b-a4b-it', jsonMode: false, delayMs: 0 },
    { model: 'gemini-flash-lite-latest', jsonMode: true, delayMs: 2500 },
  ];
  for (const { model, jsonMode, delayMs } of attempts) {
    if (delayMs > 0) await new Promise((r) => setTimeout(r, delayMs));
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), model.startsWith('gemma') ? 55000 : 30000);
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const genCfg = { temperature: 0.55 };
      if (jsonMode) genCfg.responseMimeType = 'application/json';
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inline_data: { mime_type: mimeType, data: base64Data } },
              ],
            },
          ],
          generationConfig: genCfg,
        }),
      });
      if (!res.ok) {
        console.warn(`[Génesis] ${model} HTTP ${res.status}, probando respaldo...`);
        clearTimeout(timer);
        continue;
      }
      const json = await res.json();
      let text = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const firstBrace = text.indexOf('{');
      const lastBrace = text.lastIndexOf('}');
      if (firstBrace !== -1 && lastBrace > firstBrace) {
        text = text.slice(firstBrace, lastBrace + 1);
      }
      if (!text) {
        clearTimeout(timer);
        continue;
      }
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object' || (!Array.isArray(parsed.emitters) && !parsed.backdrop && !parsed.sceneSummary)) {
        clearTimeout(timer);
        continue;
      }
      console.log(`[Génesis] Escena creada con ${model}: "${parsed.sceneSummary}" (backdrop=${parsed.backdrop?.style || 'expand_dream'}, emitters=${(parsed.emitters || []).map(e => e.type).join(',')})`);
      aiDirectorCache.set(cacheKey, parsed);
      persistAiCache();
      clearTimeout(timer);
      return parsed;
    } catch (err) {
      console.warn(`[Génesis] ${model} error:`, err.message);
      clearTimeout(timer);
    }
  }
  return null;
}

function parseLrc(lrcText) {
  if (!lrcText) return [];
  const lines = [];
  const regex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;
  for (const rawLine of lrcText.split(/\r?\n/)) {
    const timestamps = [];
    let match;
    regex.lastIndex = 0;
    while ((match = regex.exec(rawLine)) !== null) {
      const min = parseInt(match[1], 10);
      const sec = parseInt(match[2], 10);
      const frac = match[3] ? match[3].padEnd(3, '0').slice(0, 3) : '000';
      timestamps.push(min * 60000 + sec * 1000 + parseInt(frac, 10));
    }
    const text = rawLine.replace(regex, '').trim();
    if (timestamps.length > 0 && text) {
      for (const timeMs of timestamps) {
        lines.push({ timeMs, text });
      }
    }
  }
  lines.sort((a, b) => a.timeMs - b.timeMs);
  return lines;
}

function cleanQuery(str) {
  return (str || '')
    .replace(/\s*\((?:feat\.|ft\.|with|remaster|deluxe|bonus|explicit|radio edit)[^)]*\)/gi, '')
    .replace(/\s*\[(?:feat\.|ft\.|remaster|deluxe)[^\]]*\]/gi, '')
    .replace(/\s*-\s*(?:remastered|deluxe|single|radio edit|live).*$/i, '')
    .trim();
}

function extractVersionTags(str) {
  const n = normalizeText(str);
  const tags = [];
  if (/\bremix\b/.test(n)) tags.push('remix');
  if (/\bacoustic\b|\bacustico\b|\bacustica\b/.test(n)) tags.push('acoustic');
  if (/\blive\b|\ben vivo\b|\bunplugged\b/.test(n)) tags.push('live');
  if (/\bsped up\b|\bspeed up\b/.test(n)) tags.push('spedup');
  if (/\bslowed\b/.test(n)) tags.push('slowed');
  if (/\binstrumental\b/.test(n)) tags.push('instrumental');
  return tags;
}

async function fetchLyrics(title, artist, album, durationMs) {
  const key = `${title}|${artist}|${album}`;
  if (lyricsCache.has(key)) return lyricsCache.get(key);
  if (!title) return null;

  const headers = { 'User-Agent': 'SpotifyArtVisualizer/1.0 (local desktop app)' };
  const cleanTitle = cleanQuery(title);
  const allArtists = (artist || '')
    .split(/[,;&]|\bfeat\.?\b|\bft\.?\b/i)
    .map((a) => normalizeText(a))
    .filter((a) => a.length > 1);
  const mainArtist = cleanQuery((artist || '').split(/[,;&]/)[0]);
  const targetSec = durationMs > 1000 ? durationMs / 1000 : 0;
  const targetTags = extractVersionTags(`${title} ${album}`);

  let data = null;
  const params = new URLSearchParams({
    track_name: title,
    artist_name: artist,
  });
  if (album) params.set('album_name', album);
  if (targetSec > 0) params.set('duration', String(Math.round(targetSec)));

  const exact = await fetchJsonWithTimeout(`https://lrclib.net/api/get?${params.toString()}`, headers);
  if (exact && (exact.syncedLyrics || exact.plainLyrics || exact.instrumental)) {
    const exactTags = extractVersionTags(`${exact.trackName || ''} ${exact.albumName || ''}`);
    const tagsMatch =
      targetTags.every((t) => exactTags.includes(t)) &&
      exactTags.every((t) => targetTags.includes(t));
    const durOk =
      targetSec <= 0 ||
      typeof exact.duration !== 'number' ||
      Math.abs(exact.duration - targetSec) <= 6;
    if (tagsMatch && durOk) {
      data = exact;
    }
  }

  if (!data || !data.syncedLyrics) {
    // Query with full title (preserving "Remix" etc.) + main artist
    const q1 = `${title} ${mainArtist}`.trim();
    const q2 = `${cleanTitle} ${mainArtist}`.trim();
    const queries = q1.toLowerCase() === q2.toLowerCase() ? [q1] : [q1, q2];

    const candidateMap = new Map();
    for (const q of queries) {
      const sp = new URLSearchParams({ q });
      const list = await fetchJsonWithTimeout(`https://lrclib.net/api/search?${sp.toString()}`, headers);
      if (Array.isArray(list)) {
        for (const item of list) {
          if (item && item.id != null) candidateMap.set(item.id, item);
        }
      }
    }

    const candidates = Array.from(candidateMap.values());
    if (candidates.length > 0) {
      const normTitleFull = normalizeText(title);
      const normTitleClean = normalizeText(cleanTitle);
      const normAlbum = normalizeText(album);

      const scored = candidates.map((item) => {
        let score = 0;
        if (item.syncedLyrics) score += 85;
        else if (item.plainLyrics) score += 25;

        const itTitle = normalizeText(item.trackName || '');
        const itArtist = normalizeText(item.artistName || '');
        const itAlbum = normalizeText(item.albumName || '');
        const itTags = extractVersionTags(`${item.trackName || ''} ${item.albumName || ''}`);

        // Strict version-tag matching (Remix vs Original, Live, Acoustic, etc.)
        for (const tag of targetTags) {
          if (itTags.includes(tag)) score += 90;
          else score -= 120;
        }
        for (const tag of itTags) {
          if (!targetTags.includes(tag)) score -= 85;
        }

        // Title matching
        if (itTitle === normTitleFull) score += 65;
        else if (itTitle === normTitleClean && targetTags.length === 0) score += 50;
        else if (itTitle.includes(normTitleClean) || normTitleClean.includes(itTitle)) score += 22;
        else score -= 50;

        // Multi-artist matching (crucial for remixes with featured artists!)
        let matchedArtists = 0;
        for (const a of allArtists) {
          if (itArtist.includes(a) || itTitle.includes(a)) matchedArtists++;
        }
        if (matchedArtists > 0) {
          score += 35 + Math.min(40, (matchedArtists - 1) * 18);
        } else {
          score -= 60;
        }

        if (normAlbum && itAlbum === normAlbum) score += 25;

        // Duration matching
        if (targetSec > 0 && typeof item.duration === 'number') {
          const diff = Math.abs(item.duration - targetSec);
          if (diff <= 1.5) score += 75;
          else if (diff <= 3.5) score += 50;
          else if (diff <= 7) score += 20;
          else score -= Math.min(130, diff * 3.2);
        }

        return { item, score };
      });

      scored.sort((a, b) => b.score - a.score);
      if (scored[0] && scored[0].score >= 30) {
        if (!data || scored[0].item.syncedLyrics || scored[0].score > 140) {
          data = scored[0].item;
        }
      }
    }
  }

  let result = { synced: false, instrumental: false, lines: [], plain: '' };
  if (data) {
    if (data.instrumental) {
      result = { synced: false, instrumental: true, lines: [], plain: '' };
    } else if (data.syncedLyrics) {
      result = {
        synced: true,
        instrumental: false,
        lines: parseLrc(data.syncedLyrics),
        plain: data.plainLyrics || '',
      };
    } else if (data.plainLyrics) {
      result = {
        synced: false,
        instrumental: false,
        lines: data.plainLyrics
          .split(/\r?\n/)
          .map((t) => t.trim())
          .filter(Boolean)
          .map((text, idx) => ({ timeMs: idx * 3500, text })),
        plain: data.plainLyrics,
      };
    }
  }

  setBoundedCache(lyricsCache, key, result, 150);
  return result;
}

// --- Spawn Windows Media Watcher (SMTC) ---
let isShuttingDown = false;
let mediaProc = null;
function startMediaWatcher() {
  if (isShuttingDown) return;
  const scriptPath = path.join(__dirname, 'media-watcher.ps1');
  mediaProc = spawn(
    'powershell.exe',
    ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', scriptPath, '-ParentPid', String(process.pid)],
    { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true }
  );

  let buf = '';
  mediaProc.stdout.on('data', (chunk) => {
    buf += chunk.toString('utf8');
    let nl;
    while ((nl = buf.indexOf('\n')) !== -1) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line) continue;
      try {
        const msg = JSON.parse(line);
        handleMediaUpdate(msg);
      } catch {
        // Ignore non-JSON lines
      }
    }
  });

  mediaProc.on('exit', () => {
    if (!isShuttingDown) setTimeout(startMediaWatcher, 2000);
  });
}

async function handleMediaUpdate(msg) {
  const trackKey = `${msg.title}|${msg.artist}|${msg.album}`;
  const isNewTrack = trackKey !== lastTrackKey;
  const nowMs = Date.now();

  if (msg.cover) {
    currentTrack.cover = msg.cover;
  } else if (isNewTrack || !msg.active) {
    currentTrack.cover = '';
  }

  let rawLastUpd = Number(msg.lastUpdatedMs || nowMs);
  if (!Number.isFinite(rawLastUpd) || rawLastUpd > nowMs + 5000 || rawLastUpd < nowMs - 3600000) {
    rawLastUpd = nowMs;
  }

  let posMs = Number(msg.positionMs || 0);
  // Guard against Spotify SMTC race where track title updates 0.3s before timeline resets to 0
  if (isNewTrack && posMs > 12000 && (nowMs - rawLastUpd) > 4000) {
    posMs = 0;
    rawLastUpd = nowMs;
  }

  currentTrack = {
    ...currentTrack,
    active: Boolean(msg.active),
    title: msg.title || '',
    artist: msg.artist || '',
    album: msg.album || '',
    appId: msg.appId || '',
    status: msg.status || 'Stopped',
    positionMs: posMs,
    durationMs: Number(msg.durationMs || 0),
    lastUpdatedMs: rawLastUpd,
    serverNowMs: nowMs,
  };

  if (isNewTrack) {
    lastTrackKey = trackKey;
    currentTrack.lyrics = null;
    currentTrack.trivia = null;
    currentTrack.aiScene = null;
    currentTrack.motionCoverUrl = '';
    currentTrack.motionBackdropUrl = '';
    currentTrack.motionIsCustom = false;
    broadcast({ type: 'track', data: currentTrack, audioConnected });

    if (currentTrack.active && currentTrack.title) {
      const expectedKey = trackKey;
      // Fetch HD cover art + Custom/Apple Music Motion Cover + synced lyrics + trivia in parallel!
      const motionPromise = fetchAppleMotionCover(
        currentTrack.title,
        currentTrack.artist,
        currentTrack.album
      ).then((motion) => {
        if (motion?.coverUrl && lastTrackKey === expectedKey) {
          currentTrack.motionCoverUrl = motion.coverUrl;
          currentTrack.motionBackdropUrl = motion.backdropUrl || motion.coverUrl;
          currentTrack.motionIsCustom = Boolean(motion.isCustom);
          broadcast({
            type: 'motionCover',
            trackKey: expectedKey,
            url: currentTrack.motionCoverUrl,
            backdropUrl: currentTrack.motionBackdropUrl,
            isCustom: currentTrack.motionIsCustom,
          });
        }
      });
      const coverPromise = fetchCoverArt(
        currentTrack.title,
        currentTrack.artist,
        currentTrack.album
      ).then(async (hdCover) => {
        if (hdCover && lastTrackKey === expectedKey) {
          currentTrack.cover = hdCover;
          broadcast({ type: 'cover', trackKey: expectedKey, cover: hdCover });

          // Trigger Gemini Vision AI Art Director (1.4s debounce avoids burning RPM quota when skipping tracks quickly!)
          if (appConfig.aiDirectorEnabled && (appConfig.geminiApiKey || process.env.GEMINI_API_KEY)) {
            clearTimeout(aiDebounceTimer);
            const albumKey = currentTrack.album
              ? `v5|${currentTrack.artist}|${currentTrack.album}`
              : `v5|${currentTrack.artist}|${currentTrack.title}`;

            if (aiDirectorCache.has(albumKey)) {
              const cached = aiDirectorCache.get(albumKey);
              currentTrack.aiScene = cached;
              broadcast({ type: 'aiScene', trackKey: expectedKey, data: cached });
            } else {
              broadcast({ type: 'aiLoading', loading: true, trackKey: expectedKey });
              aiDebounceTimer = setTimeout(async () => {
                if (lastTrackKey !== expectedKey) return;
                const aiScene = await analyzeCoverWithGemini(
                  expectedKey,
                  hdCover,
                  currentTrack.title,
                  currentTrack.artist,
                  currentTrack.album
                );
                if (lastTrackKey === expectedKey) {
                  broadcast({ type: 'aiLoading', loading: false, trackKey: expectedKey });
                  if (aiScene) {
                    currentTrack.aiScene = aiScene;
                    broadcast({ type: 'aiScene', trackKey: expectedKey, data: aiScene });
                  } else {
                    broadcast({ type: 'aiError', trackKey: expectedKey, message: 'Límite temporal de Gemini · Clic para reintentar' });
                  }
                }
              }, 1400);
            }
          }
        }
      });

      const lyricsPromise = fetchLyrics(
        currentTrack.title,
        currentTrack.artist,
        currentTrack.album,
        currentTrack.durationMs
      ).then((lyrics) => {
        if (lastTrackKey === expectedKey) {
          currentTrack.lyrics = lyrics;
          broadcast({ type: 'lyrics', trackKey: expectedKey, data: lyrics });
        }
      });

      const triviaPromise = fetchTrackTrivia(
        currentTrack.title,
        currentTrack.artist,
        currentTrack.album
      ).then((trivia) => {
        if (lastTrackKey === expectedKey) {
          currentTrack.trivia = trivia;
          broadcast({ type: 'trivia', trackKey: expectedKey, data: trivia });
        }
      });

      await Promise.allSettled([motionPromise, coverPromise, lyricsPromise, triviaPromise]);
    }
  } else {
    broadcast({
      type: 'timeline',
      data: {
        active: currentTrack.active,
        status: currentTrack.status,
        positionMs: currentTrack.positionMs,
        durationMs: currentTrack.durationMs,
        lastUpdatedMs: currentTrack.lastUpdatedMs,
        serverNowMs: nowMs,
        cover: msg.cover || undefined,
      },
    });
  }
}

// --- Spawn WASAPI Loopback Audio Helper ---
let audioProc = null;
function startAudioLoopback() {
  if (isShuttingDown) return;
  if (!ensureAudioHelper()) {
    console.warn('[Audio] Modo loopback nativo no disponible; se usará captura opcional desde navegador.');
    return;
  }

  audioProc = spawn(AUDIO_EXE, [String(process.pid)], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  let buf = '';
  let silentFrames = 0;
  audioProc.stdout.on('data', (chunk) => {
    buf += chunk.toString('utf8');
    let nl;
    while ((nl = buf.indexOf('\n')) !== -1) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line) continue;
      if (!audioConnected) {
        audioConnected = true;
        broadcast({ type: 'audioStatus', connected: true });
      }
      if (wsClients.size === 0) continue;
      try {
        const audio = JSON.parse(line);
        if ((audio.energy || 0) < 0.002 && (audio.beat || 0) < 0.002) {
          silentFrames++;
          // Emit first 35 silent frames so bars decay smoothly to 0, then throttle to save CPU/battery!
          if (silentFrames > 35 && (silentFrames % 12) !== 0) continue;
        } else {
          silentFrames = 0;
        }
        broadcast({ type: 'audio', data: audio });
      } catch {
        // Ignore malformed frame
      }
    }
  });

  audioProc.stderr.on('data', (chunk) => {
    const txt = chunk.toString('utf8').trim();
    if (txt) console.warn('[Audio]', txt);
  });

  audioProc.on('exit', () => {
    audioConnected = false;
    broadcast({ type: 'audioStatus', connected: false });
    if (!isShuttingDown) setTimeout(startAudioLoopback, 2500);
  });
}

// --- HTTP Server ---
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/api/state') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ track: currentTrack, audioConnected }));
    return;
  }

  if (urlPath === '/api/shutdown' && req.method === 'POST') {
    const remote = req.socket?.remoteAddress || '';
    if (remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end('{"ok":true}');
      setTimeout(shutdown, 40);
      return;
    }
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  if (urlPath === '/api/network') {
    const ips = getLocalIPv4s();
    const urls = ips.map((ip) => `http://${ip}:${PORT}`);
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ port: PORT, ips, urls }));
    return;
  }

  // Serve user's custom animated cover videos with HTTP Range streaming (smooth 60 FPS looping)
  if (urlPath.startsWith('/custom-motion/')) {
    const safeName = path.basename(decodeURIComponent(urlPath.slice('/custom-motion/'.length)));
    const filePath = path.join(CUSTOM_MOTION_DIR, safeName);
    if (!filePath.startsWith(CUSTOM_MOTION_DIR) || !fs.existsSync(filePath)) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
    const stat = fs.statSync(filePath);
    const total = stat.size;
    const ext = path.extname(filePath).toLowerCase();
    const ct = MIME[ext] || 'video/mp4';
    const range = req.headers.range;
    if (range) {
      const m = /bytes=(\d*)-(\d*)/.exec(range);
      const start = m && m[1] ? parseInt(m[1], 10) : 0;
      const end = m && m[2] ? Math.min(parseInt(m[2], 10), total - 1) : total - 1;
      if (start >= total || start > end) {
        res.writeHead(416, { 'Content-Range': `bytes */${total}` });
        res.end();
        return;
      }
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${total}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': end - start + 1,
        'Content-Type': ct,
        'Cache-Control': 'no-cache',
      });
      fs.createReadStream(filePath, { start, end }).pipe(res);
    } else {
      res.writeHead(200, {
        'Content-Length': total,
        'Accept-Ranges': 'bytes',
        'Content-Type': ct,
        'Cache-Control': 'no-cache',
      });
      fs.createReadStream(filePath).pipe(res);
    }
    return;
  }

  // Serve current HD cover art as a downloadable JPG for 1-click upload to Google AI Pro (Veo / Flow)
  if (urlPath === '/api/current-cover.jpg') {
    const m = /^data:image\/([a-z0-9+.-]+);base64,(.+)$/i.exec(currentTrack.cover || '');
    if (!m) {
      res.writeHead(404);
      res.end('No cover');
      return;
    }
    const ext = m[1].toLowerCase().includes('png') ? 'png' : 'jpg';
    const buf = Buffer.from(m[2], 'base64');
    const safeSlug = `${currentTrack.artist || 'KROMA'} - ${currentTrack.album || currentTrack.title || 'cover'}`
      .replace(/[<>:"/\\|?*]+/g, '')
      .trim()
      .slice(0, 80) || 'kroma-cover';
    res.writeHead(200, {
      'Content-Type': ext === 'png' ? 'image/png' : 'image/jpeg',
      'Content-Disposition': `attachment; filename="${safeSlug}.${ext}"`,
      'Content-Length': buf.length,
    });
    res.end(buf);
    return;
  }

  // 1-Click Gemini Pro Animation Pack (returns bespoke Veo prompt + cover download + custom status)
  if (urlPath === '/api/pro-animate-pack') {
    const key = getMotionAlbumKey(currentTrack.artist, currentTrack.album, currentTrack.title);
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(
      JSON.stringify({
        ok: Boolean(currentTrack.active && currentTrack.title),
        albumLabel: currentTrack.album || currentTrack.title || '',
        artist: currentTrack.artist || '',
        prompt: buildVeoProPrompt(currentTrack),
        coverUrl: '/api/current-cover.jpg',
        hasCustom: Boolean(key && customMotionIndex[key]?.file),
        folderPath: CUSTOM_MOTION_DIR,
      })
    );
    return;
  }

  // Upload or remove custom .mp4/.webm animated cover for the currently playing album
  if (urlPath === '/api/custom-motion' && req.method === 'POST') {
    if (!currentTrack.active || !currentTrack.title) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'Reproduce una canción primero' }));
      return;
    }
    const rawExt = String(req.headers['x-kroma-ext'] || '.mp4').toLowerCase();
    const ext = ['.mp4', '.webm', '.mov'].includes(rawExt) ? rawExt : '.mp4';
    const key = getMotionAlbumKey(currentTrack.artist, currentTrack.album, currentTrack.title);
    const slugBase = normalizeText(`${currentTrack.artist} ${currentTrack.album || currentTrack.title}`)
      .replace(/\s+/g, '-')
      .slice(0, 64) || `custom-${Date.now()}`;
    const filename = `${slugBase}${ext}`;
    const destPath = path.join(CUSTOM_MOTION_DIR, filename);
    const MAX_BYTES = 160 * 1024 * 1024;
    let totalBytes = 0;
    let aborted = false;

    try { fs.mkdirSync(CUSTOM_MOTION_DIR, { recursive: true }); } catch {}
    const out = fs.createWriteStream(destPath);
    req.on('data', (chunk) => {
      if (aborted) return;
      totalBytes += chunk.length;
      if (totalBytes > MAX_BYTES) {
        aborted = true;
        out.destroy();
        try { fs.unlinkSync(destPath); } catch {}
        res.writeHead(413, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: 'El video supera el límite de 160 MB' }));
        return;
      }
      out.write(chunk);
    });
    req.on('end', () => {
      if (aborted) return;
      out.end(() => {
        if (totalBytes < 1024) {
          try { fs.unlinkSync(destPath); } catch {}
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: 'Archivo vacío o inválido' }));
          return;
        }
        // Clean up previous custom file for same album if extension changed
        const prev = customMotionIndex[key]?.file;
        if (prev && prev !== filename) {
          try { fs.unlinkSync(path.join(CUSTOM_MOTION_DIR, prev)); } catch {}
        }
        const addedAt = Date.now();
        customMotionIndex[key] = {
          file: filename,
          artist: currentTrack.artist,
          album: currentTrack.album || currentTrack.title,
          addedAt,
        };
        saveCustomMotionIndex();
        const url = `/custom-motion/${encodeURIComponent(filename)}?v=${addedAt}`;
        currentTrack.motionCoverUrl = url;
        currentTrack.motionBackdropUrl = url;
        currentTrack.motionIsCustom = true;
        broadcast({
          type: 'motionCover',
          trackKey: lastTrackKey,
          url,
          backdropUrl: url,
          isCustom: true,
        });
        console.log(`[Custom Motion] Guardado "${filename}" (${(totalBytes / 1048576).toFixed(1)} MB) para "${currentTrack.album || currentTrack.title}"`);
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: true, url, album: currentTrack.album || currentTrack.title }));
      });
    });
    req.on('error', () => {
      aborted = true;
      out.destroy();
      try { fs.unlinkSync(destPath); } catch {}
    });
    return;
  }

  if (urlPath === '/api/custom-motion' && req.method === 'DELETE') {
    const key = getMotionAlbumKey(currentTrack.artist, currentTrack.album, currentTrack.title);
    if (key && customMotionIndex[key]?.file) {
      try { fs.unlinkSync(path.join(CUSTOM_MOTION_DIR, customMotionIndex[key].file)); } catch {}
      delete customMotionIndex[key];
      saveCustomMotionIndex();
    }
    currentTrack.motionCoverUrl = '';
    currentTrack.motionBackdropUrl = '';
    currentTrack.motionIsCustom = false;
    broadcast({ type: 'motionCover', trackKey: lastTrackKey, url: '', backdropUrl: '', isCustom: false });
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end('{"ok":true}');
    // Re-check official Apple Music motion cover in background
    if (currentTrack.active && currentTrack.title) {
      const expectedKey = lastTrackKey;
      fetchAppleMotionCover(currentTrack.title, currentTrack.artist, currentTrack.album).then((motion) => {
        if (motion?.coverUrl && lastTrackKey === expectedKey) {
          currentTrack.motionCoverUrl = motion.coverUrl;
          currentTrack.motionBackdropUrl = motion.backdropUrl || motion.coverUrl;
          currentTrack.motionIsCustom = Boolean(motion.isCustom);
          broadcast({
            type: 'motionCover',
            trackKey: expectedKey,
            url: currentTrack.motionCoverUrl,
            backdropUrl: currentTrack.motionBackdropUrl,
            isCustom: currentTrack.motionIsCustom,
          });
        }
      });
    }
    return;
  }

  if (urlPath === '/api/ai-reset' && req.method === 'POST') {
    aiDirectorCache.clear();
    try { fs.unlinkSync(AI_CACHE_PATH); } catch {}
    currentTrack.aiScene = null;
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end('{"ok":true}');
    if (appConfig.aiDirectorEnabled && currentTrack.active && currentTrack.cover) {
      const expectedKey = lastTrackKey;
      broadcast({ type: 'aiScene', trackKey: expectedKey, data: null });
      broadcast({ type: 'aiLoading', loading: true, trackKey: expectedKey });
      analyzeCoverWithGemini(
        expectedKey,
        currentTrack.cover,
        currentTrack.title,
        currentTrack.artist,
        currentTrack.album
      ).then((aiScene) => {
        if (lastTrackKey !== expectedKey) return;
        broadcast({ type: 'aiLoading', loading: false, trackKey: expectedKey });
        if (aiScene) {
          currentTrack.aiScene = aiScene;
          broadcast({ type: 'aiScene', trackKey: expectedKey, data: aiScene });
        } else {
          broadcast({ type: 'aiError', trackKey: expectedKey, message: 'Límite temporal de Gemini · Clic para reintentar' });
        }
      });
    }
    return;
  }

  if (urlPath === '/api/ai-retry' && req.method === 'POST') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end('{"ok":true}');
    if (appConfig.aiDirectorEnabled && currentTrack.active && currentTrack.cover) {
      const expectedKey = lastTrackKey;
      broadcast({ type: 'aiLoading', loading: true, trackKey: expectedKey });
      analyzeCoverWithGemini(
        expectedKey,
        currentTrack.cover,
        currentTrack.title,
        currentTrack.artist,
        currentTrack.album
      ).then((aiScene) => {
        if (lastTrackKey !== expectedKey) return;
        broadcast({ type: 'aiLoading', loading: false, trackKey: expectedKey });
        if (aiScene) {
          currentTrack.aiScene = aiScene;
          broadcast({ type: 'aiScene', trackKey: expectedKey, data: aiScene });
        } else {
          broadcast({ type: 'aiError', trackKey: expectedKey, message: 'Límite temporal de Gemini · Clic para reintentar' });
        }
      });
    }
    return;
  }

  if (urlPath === '/api/ai-config') {
    if (req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(
        JSON.stringify({
          hasKey: Boolean((appConfig.geminiApiKey || process.env.GEMINI_API_KEY || '').trim()),
          enabled: Boolean(appConfig.aiDirectorEnabled),
        })
      );
      return;
    }
    if (req.method === 'POST') {
      let body = '';
      req.on('data', (c) => { body += c.toString('utf8'); });
      req.on('end', async () => {
        try {
          const parsed = JSON.parse(body || '{}');
          if (typeof parsed.apiKey === 'string') {
            appConfig.geminiApiKey = parsed.apiKey.trim();
          }
          if (typeof parsed.enabled === 'boolean') {
            appConfig.aiDirectorEnabled = parsed.enabled;
          }
          saveConfig(appConfig);
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(
            JSON.stringify({
              ok: true,
              hasKey: Boolean((appConfig.geminiApiKey || process.env.GEMINI_API_KEY || '').trim()),
              enabled: Boolean(appConfig.aiDirectorEnabled),
            })
          );

          // Immediately direct the currently playing cover if enabled!
          if (appConfig.aiDirectorEnabled && currentTrack.active && currentTrack.cover) {
            const expectedKey = lastTrackKey;
            broadcast({ type: 'aiLoading', loading: true, trackKey: expectedKey });
            const aiScene = await analyzeCoverWithGemini(
              expectedKey,
              currentTrack.cover,
              currentTrack.title,
              currentTrack.artist,
              currentTrack.album
            );
            if (lastTrackKey === expectedKey) {
              broadcast({ type: 'aiLoading', loading: false, trackKey: expectedKey });
              if (aiScene) {
                currentTrack.aiScene = aiScene;
                broadcast({ type: 'aiScene', trackKey: expectedKey, data: aiScene });
              }
            }
          }
        } catch {
          res.writeHead(400);
          res.end('{"ok":false}');
        }
      });
      return;
    }
  }

  if (urlPath === '/api/translate') {
    if (!currentTrack.active || !currentTrack.lyrics?.lines?.length) {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ sameLang: true, lines: [] }));
      return;
    }
    translateLinesToSpanish(lastTrackKey, currentTrack.lyrics.lines)
      .then((tr) => {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(tr));
      })
      .catch(() => {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ sameLang: true, lines: [] }));
      });
    return;
  }

  if (urlPath === '/api/romanize') {
    if (!currentTrack.active || !currentTrack.lyrics?.lines?.length) {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ needed: false, lang: '', lines: [] }));
      return;
    }
    romanizeLines(lastTrackKey, currentTrack.lyrics.lines)
      .then((rm) => {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(rm));
      })
      .catch(() => {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ needed: false, lang: '', lines: [] }));
      });
    return;
  }

  if (urlPath === '/api/spotify-autolaunch') {
    if (req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ enabled: isSpotifyCompanionEnabled(), target: resolveKromaLaunchTarget() }));
      return;
    }
    if (req.method === 'POST') {
      let body = '';
      req.on('data', (c) => { body += c.toString('utf8'); });
      req.on('end', () => {
        try {
          const parsed = JSON.parse(body || '{}');
          const result = setSpotifyCompanionEnabled(Boolean(parsed.enabled));
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify(result));
        } catch {
          res.writeHead(400);
          res.end('{"ok":false}');
        }
      });
      return;
    }
  }

  // --- Spotify Web API Endpoints (PKCE Auth, Playlists, Liked Songs, Search, Playback & Seek) ---
  if (urlPath === '/api/spotify/status') {
    const activeCid = getSpotifyClientId();
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(
      JSON.stringify({
        connected: Boolean(activeCid && appConfig.spotifyRefreshToken),
        hasClientId: Boolean(activeCid),
        customClientId: (appConfig.spotifyClientId || '').trim(),
        user: appConfig.spotifyUser || null,
        redirectUri: SPOTIFY_REDIRECT_URI,
      })
    );
    return;
  }

  if (urlPath === '/api/spotify/config' && req.method === 'POST') {
    let body = '';
    req.on('data', (c) => { body += c.toString('utf8'); });
    req.on('end', () => {
      try {
        const parsed = JSON.parse(body || '{}');
        if (typeof parsed.clientId === 'string') {
          const cid = parsed.clientId.trim();
          if (cid !== (appConfig.spotifyClientId || '')) {
            appConfig.spotifyClientId = cid;
            appConfig.spotifyAccessToken = '';
            appConfig.spotifyRefreshToken = '';
            appConfig.spotifyTokenExpiry = 0;
            appConfig.spotifyUser = null;
            saveConfig(appConfig);
          }
        }
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: true, hasClientId: Boolean(getSpotifyClientId()) }));
      } catch {
        res.writeHead(400);
        res.end('{"ok":false}');
      }
    });
    return;
  }

  if (urlPath === '/api/spotify/login') {
    const clientId = getSpotifyClientId();
    if (!clientId) {
      res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<h3>Primero configura tu Spotify Client ID en LUMINA.</h3>');
      return;
    }
    pkceVerifier = base64UrlEncode(crypto.randomBytes(48));
    pkceState = base64UrlEncode(crypto.randomBytes(16));
    const challenge = base64UrlEncode(crypto.createHash('sha256').update(pkceVerifier).digest());
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: clientId,
      scope: SPOTIFY_SCOPES,
      redirect_uri: SPOTIFY_REDIRECT_URI,
      state: pkceState,
      code_challenge_method: 'S256',
      code_challenge: challenge,
    });
    res.writeHead(302, { Location: `https://accounts.spotify.com/authorize?${params.toString()}` });
    res.end();
    return;
  }

  if (urlPath === '/api/spotify/callback') {
    const reqUrl = new URL(req.url, `http://127.0.0.1:${PORT}`);
    const code = reqUrl.searchParams.get('code') || '';
    const state = reqUrl.searchParams.get('state') || '';
    const err = reqUrl.searchParams.get('error') || '';
    if (err || !code || state !== pkceState || !pkceVerifier) {
      res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(
        `<!doctype html><body style="background:#090b12;color:#fff;font-family:Segoe UI,sans-serif;display:grid;place-items:center;height:100vh;margin:0"><div style="text-align:center"><h2>No se pudo conectar Spotify</h2><p style="opacity:.7">${err || 'Autorización cancelada o expirada'}</p></div></body>`
      );
      return;
    }
    (async () => {
      try {
        const body = new URLSearchParams({
          client_id: getSpotifyClientId(),
          grant_type: 'authorization_code',
          code,
          redirect_uri: SPOTIFY_REDIRECT_URI,
          code_verifier: pkceVerifier,
        });
        const tokRes = await fetch('https://accounts.spotify.com/api/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: body.toString(),
        });
        const tokData = await tokRes.json();
        if (!tokRes.ok || !tokData?.access_token) {
          throw new Error(tokData?.error_description || 'Token inválido');
        }
        appConfig.spotifyAccessToken = tokData.access_token;
        appConfig.spotifyRefreshToken = tokData.refresh_token || appConfig.spotifyRefreshToken || '';
        appConfig.spotifyTokenExpiry = Date.now() + Number(tokData.expires_in || 3600) * 1000;
        const me = await spotifyApi('/me');
        if (me.ok && me.data) {
          appConfig.spotifyUser = {
            name: me.data.display_name || me.data.id || 'Spotify',
            product: me.data.product || '',
            avatar: me.data.images?.[0]?.url || '',
          };
        }
        saveConfig(appConfig);
        broadcast({ type: 'spotifyAuth', connected: true, user: appConfig.spotifyUser });
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(
          `<!doctype html><body style="background:#090b12;color:#fff;font-family:Segoe UI,sans-serif;display:grid;place-items:center;height:100vh;margin:0"><div style="text-align:center"><h2 style="margin-bottom:8px">✨ Spotify conectado a LUMINA</h2><p style="opacity:.72">Ya puedes cerrar esta pestaña y volver a LUMINA.</p><script>setTimeout(()=>window.close(),1200)</script></div></body>`
        );
      } catch (e) {
        res.writeHead(500, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(
          `<!doctype html><body style="background:#090b12;color:#fff;font-family:Segoe UI,sans-serif;display:grid;place-items:center;height:100vh;margin:0"><div style="text-align:center"><h2>Error al conectar Spotify</h2><p style="opacity:.7">${e.message}</p></div></body>`
        );
      }
    })();
    return;
  }

  if (urlPath === '/api/spotify/logout' && req.method === 'POST') {
    appConfig.spotifyAccessToken = '';
    appConfig.spotifyRefreshToken = '';
    appConfig.spotifyTokenExpiry = 0;
    appConfig.spotifyUser = null;
    saveConfig(appConfig);
    broadcast({ type: 'spotifyAuth', connected: false, user: null });
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end('{"ok":true}');
    return;
  }

  if (urlPath === '/api/spotify/playlists') {
    spotifyApi('/me/playlists?limit=50').then((r) => {
      if (!r.ok) {
        const msg = r.status === 403
          ? 'Tu cuenta aún no está en la lista beta de LUMINA. Pídele al creador que agregue tu correo de Spotify.'
          : r.error;
        res.writeHead(r.status || 500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: msg }));
        return;
      }
      const items = (r.data?.items || []).filter(Boolean).map((p) => ({
        id: p.id,
        uri: p.uri,
        name: p.name || 'Playlist',
        tracksTotal: Number(p.items?.total ?? p.tracks?.total ?? 0),
        owner: p.owner?.display_name || '',
        cover: p.images?.[1]?.url || p.images?.[0]?.url || '',
      }));
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: true, items }));
    });
    return;
  }

  if (urlPath === '/api/spotify/playlist') {
    const reqUrl = new URL(req.url, `http://127.0.0.1:${PORT}`);
    const id = (reqUrl.searchParams.get('id') || '').trim();
    (async () => {
      let r;
      let contextUri = '';
      if (id === 'liked') {
        r = await spotifyApi('/me/tracks?limit=50');
      } else if (id === 'recent') {
        r = await spotifyApi('/me/player/recently-played?limit=40');
      } else if (id) {
        contextUri = `spotify:playlist:${id}`;
        // Spotify 2026 Web API uses /playlists/{id}/items (old /tracks returns 403 Forbidden!)
        r = await spotifyApi(`/playlists/${encodeURIComponent(id)}/items?limit=50`);
        if (!r.ok && r.status === 404) {
          r = await spotifyApi(`/playlists/${encodeURIComponent(id)}/tracks?limit=50`);
        }
      } else {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end('{"ok":false}');
        return;
      }
      if (!r.ok) {
        res.writeHead(r.status || 500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, status: r.status, contextUri, error: r.error }));
        return;
      }
      const items = (r.data?.items || [])
        .map((it) => mapSpotifyTrackItem(it?.item || it?.track || it))
        .filter(Boolean);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: true, contextUri, items }));
    })();
    return;
  }

  if (urlPath === '/api/spotify/album') {
    const reqUrl = new URL(req.url, `http://127.0.0.1:${PORT}`);
    const id = (reqUrl.searchParams.get('id') || '').trim();
    if (!id) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end('{"ok":false}');
      return;
    }
    spotifyApi(`/albums/${encodeURIComponent(id)}`).then((r) => {
      if (!r.ok) {
        res.writeHead(r.status || 500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: r.error }));
        return;
      }
      const albCover = r.data?.images?.[1]?.url || r.data?.images?.[0]?.url || '';
      const items = (r.data?.tracks?.items || [])
        .map((t) => mapSpotifyTrackItem({ ...t, album: { name: r.data?.name, images: r.data?.images } }, albCover))
        .filter(Boolean);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: true, contextUri: r.data?.uri || `spotify:album:${id}`, items }));
    });
    return;
  }

  if (urlPath === '/api/spotify/search') {
    const reqUrl = new URL(req.url, `http://127.0.0.1:${PORT}`);
    const q = (reqUrl.searchParams.get('q') || '').trim();
    if (!q) {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: true, tracks: [], albums: [], playlists: [] }));
      return;
    }
    // Spotify 2026 Web API search max limit is 10 per type!
    const sp = new URLSearchParams({ q, type: 'track,album,playlist', limit: '10' });
    spotifyApi(`/search?${sp.toString()}`).then((r) => {
      if (!r.ok) {
        res.writeHead(r.status || 500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: r.error }));
        return;
      }
      const tracks = (r.data?.tracks?.items || []).map((t) => mapSpotifyTrackItem(t)).filter(Boolean);
      const albums = (r.data?.albums?.items || []).filter(Boolean).map((a) => ({
        id: a.id,
        uri: a.uri,
        name: a.name || '',
        artist: Array.isArray(a.artists) ? a.artists.map((x) => x.name).join(', ') : '',
        cover: a.images?.[1]?.url || a.images?.[0]?.url || '',
        year: String(a.release_date || '').slice(0, 4),
      }));
      const playlists = (r.data?.playlists?.items || []).filter(Boolean).map((p) => ({
        id: p.id,
        uri: p.uri,
        name: p.name || '',
        owner: p.owner?.display_name || '',
        cover: p.images?.[1]?.url || p.images?.[0]?.url || '',
      }));
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: true, tracks, albums, playlists }));
    });
    return;
  }

  if (urlPath === '/api/spotify/play' && req.method === 'POST') {
    let body = '';
    req.on('data', (c) => { body += c.toString('utf8'); });
    req.on('end', async () => {
      try {
        const parsed = JSON.parse(body || '{}');
        const payload = {};
        if (parsed.contextUri) {
          payload.context_uri = parsed.contextUri;
          if (parsed.uri) payload.offset = { uri: parsed.uri };
        } else if (Array.isArray(parsed.uris) && parsed.uris.length) {
          payload.uris = parsed.uris;
        } else if (parsed.uri) {
          payload.uris = [parsed.uri];
        }
        const r = await playOnSpotifyDevice(payload);
        res.writeHead(r.ok ? 200 : (r.status || 500), { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: r.ok, error: r.error || '' }));
      } catch {
        res.writeHead(400);
        res.end('{"ok":false}');
      }
    });
    return;
  }

  if (urlPath === '/api/spotify/queue' && req.method === 'POST') {
    let body = '';
    req.on('data', (c) => { body += c.toString('utf8'); });
    req.on('end', async () => {
      try {
        const parsed = JSON.parse(body || '{}');
        if (!parsed.uri) {
          res.writeHead(400);
          res.end('{"ok":false}');
          return;
        }
        const r = await spotifyApi(`/me/player/queue?uri=${encodeURIComponent(parsed.uri)}`, 'POST');
        res.writeHead(r.ok ? 200 : (r.status || 500), { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: r.ok, error: r.error || '' }));
      } catch {
        res.writeHead(400);
        res.end('{"ok":false}');
      }
    });
    return;
  }

  if (urlPath === '/api/spotify/seek' && req.method === 'POST') {
    let body = '';
    req.on('data', (c) => { body += c.toString('utf8'); });
    req.on('end', async () => {
      try {
        const parsed = JSON.parse(body || '{}');
        const pos = Math.max(0, Math.round(Number(parsed.positionMs || 0)));
        const r = await spotifyApi(`/me/player/seek?position_ms=${pos}`, 'PUT');
        res.writeHead(r.ok ? 200 : (r.status || 500), { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: r.ok, error: r.error || '' }));
      } catch {
        res.writeHead(400);
        res.end('{"ok":false}');
      }
    });
    return;
  }

  if (urlPath.startsWith('/api/control/') && req.method === 'POST') {
    const action = urlPath.slice('/api/control/'.length);
    if (['toggle', 'next', 'prev'].includes(action)) {
      try {
        fs.writeFileSync(path.join(__dirname, '.control.cmd'), action, 'utf8');
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end('{"ok":true}');
      } catch {
        res.writeHead(500);
        res.end('{"ok":false}');
      }
      return;
    }
    res.writeHead(400);
    res.end('{"ok":false}');
    return;
  }

  const filePath = path.join(PUBLIC_DIR, urlPath === '/' ? 'index.html' : urlPath);
  if (!filePath.startsWith(PUBLIC_DIR) || !fs.existsSync(filePath)) {
    res.writeHead(404);
    res.end('Not Found');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

server.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  if (!key) {
    socket.destroy();
    return;
  }
  const accept = crypto
    .createHash('sha1')
    .update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
    .digest('base64');

  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\n' +
      'Upgrade: websocket\r\n' +
      'Connection: Upgrade\r\n' +
      `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
  );

  wsClients.add(socket);
  sendWs(socket, { type: 'init', data: currentTrack, audioConnected });

  socket.on('close', () => wsClients.delete(socket));
  socket.on('error', () => wsClients.delete(socket));
});

function shutdown() {
  if (isShuttingDown) return;
  isShuttingDown = true;
  try { mediaProc?.kill(); } catch {}
  try { audioProc?.kill(); } catch {}
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

server.listen(PORT, '0.0.0.0', () => {
  const ips = getLocalIPv4s();
  console.log(`\n  LUMINA listo en: http://localhost:${PORT}`);
  if (ips.length) console.log(`  Red local / Smart TV: http://${ips[0]}:${PORT}\n`);
  // Start helpers on next tick so HTTP/WS serves the UI at millisecond 1!
  setImmediate(() => {
    // Always keep Spotify Auto-Launch ON by default unless user explicitly disabled it
    if (appConfig.spotifyAutoLaunch !== false) {
      setSpotifyCompanionEnabled(true, true);
    }
    startMediaWatcher();
    startAudioLoopback();
  });
});
