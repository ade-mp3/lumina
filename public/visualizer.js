(() => {
  'use strict';

  // --- DOM refs ---
  const bgGlCanvas = document.getElementById('bg-gl-canvas');
  const coverGlCanvas = document.getElementById('cover-gl-canvas');
  const canvas = document.getElementById('fx-canvas');
  const ctx = canvas.getContext('2d', { alpha: true, desynchronized: true });
  const coverFxCanvas = document.getElementById('cover-fx-canvas');
  const coverFxCtx = coverFxCanvas.getContext('2d', { alpha: true, desynchronized: true });

  const bgGL = window.ArtPulseGL ? new window.ArtPulseGL.BgWebGLRenderer(bgGlCanvas) : null;
  const coverGL = window.ArtPulseGL ? new window.ArtPulseGL.Cover3DRenderer(coverGlCanvas) : null;

  const backdropA = document.getElementById('backdrop-img-a');
  const backdropB = document.getElementById('backdrop-img-b');
  const backdropVideo = document.getElementById('backdrop-video');
  const coverAnchor = document.getElementById('cover-anchor');
  const coverTilt = document.getElementById('cover-tilt');
  const coverAura = document.getElementById('cover-aura');
  const coverFrame = document.getElementById('cover-frame');
  const coverImg = document.getElementById('cover-img');
  const coverVideo = document.getElementById('cover-video');
  const coverSheen = document.getElementById('cover-sheen');
  const coverReflection = document.getElementById('cover-reflection');
  const coverChromaR = document.getElementById('cover-chroma-r');
  const coverChromaB = document.getElementById('cover-chroma-b');

  const trackMetaEl = document.querySelector('.track-meta');
  const trackTitleEl = document.getElementById('track-title');
  const trackArtistEl = document.getElementById('track-artist');
  const trackAlbumEl = document.getElementById('track-album');
  const miniLyricEl = document.getElementById('mini-lyric');
  const timeCurrentEl = document.getElementById('time-current');
  const timeTotalEl = document.getElementById('time-total');
  const progressFillEl = document.getElementById('progress-fill');

  const lyricsBadgeEl = document.getElementById('lyrics-badge');
  const lyricsViewport = document.getElementById('lyrics-viewport');
  const lyricsList = document.getElementById('lyrics-list');

  const audioDot = document.getElementById('audio-dot');
  const audioLabel = document.getElementById('audio-label');
  const swatchNodes = Array.from(document.querySelectorAll('#palette-swatches .swatch'));
  const bpmPill = document.getElementById('bpm-pill');
  const bpmLabel = document.getElementById('bpm-label');
  const aiPill = document.getElementById('ai-pill');
  const aiSpinner = document.getElementById('ai-spinner');
  const aiSceneLabel = document.getElementById('ai-scene-label');
  const btnSettings = document.getElementById('btn-settings');
  const settingsPanel = document.getElementById('settings-panel');
  const worldSegBtns = Array.from(document.querySelectorAll('#world-segmented .seg-btn'));
  const optMotion = document.getElementById('opt-motion');
  const opt3d = document.getElementById('opt-3d');
  const optVinyl = document.getElementById('opt-vinyl');
  const optCinema = document.getElementById('opt-cinema');
  const optLyrics = document.getElementById('opt-lyrics');
  const optRomanize = document.getElementById('opt-romanize');
  const optTranslate = document.getElementById('opt-translate');
  const optTrivia = document.getElementById('opt-trivia');
  const optSpotifyAutoLaunch = document.getElementById('opt-spotify-autolaunch');
  const optSpotifyAutoClose = document.getElementById('opt-spotify-autoclose');
  const updatePill = document.getElementById('update-pill');
  const updateSection = document.getElementById('update-section');
  const kromaVersionLabel = document.getElementById('kroma-version-label');
  const btnCheckUpdate = document.getElementById('btn-check-update');
  const optAiDirector = document.getElementById('opt-ai-director');
  const aiKeyInput = document.getElementById('ai-key-input');
  const btnSaveAiKey = document.getElementById('btn-save-ai-key');
  const btnResetAi = document.getElementById('btn-reset-ai');
  const btnProAnimate = document.getElementById('btn-pro-animate');
  const btnOpenGeminiPro = document.getElementById('btn-open-gemini-pro');
  const btnUploadMotion = document.getElementById('btn-upload-motion');
  const btnRemoveMotion = document.getElementById('btn-remove-motion');
  const customMotionFileInput = document.getElementById('custom-motion-file');
  const dropOverlay = document.getElementById('drop-overlay');
  const dropSub = document.getElementById('drop-sub');
  const tvUrlText = document.getElementById('tv-url-text');
  const btnCopyTv = document.getElementById('btn-copy-tv');
  const btnPoster = document.getElementById('btn-poster');
  const btnLibrary = document.getElementById('btn-library');
  const libraryDrawer = document.getElementById('library-drawer');
  const btnCloseLibrary = document.getElementById('btn-close-library');
  const libUserSub = document.getElementById('lib-user-sub');
  const libSetup = document.getElementById('lib-setup');
  const libConnected = document.getElementById('lib-connected');
  const spRedirectUriEl = document.getElementById('sp-redirect-uri');
  const btnCopySpUri = document.getElementById('btn-copy-sp-uri');
  const btnOpenSpDash = document.getElementById('btn-open-sp-dash');
  const spClientIdInput = document.getElementById('sp-client-id-input');
  const btnSaveSpCid = document.getElementById('btn-save-sp-cid');
  const btnConnectSpotify = document.getElementById('btn-connect-spotify');
  const libSearchInput = document.getElementById('lib-search-input');
  const libTabs = Array.from(document.querySelectorAll('#lib-tabs .lib-tab'));
  const libCrumb = document.getElementById('lib-crumb');
  const btnLibBack = document.getElementById('btn-lib-back');
  const libCrumbTitle = document.getElementById('lib-crumb-title');
  const libContent = document.getElementById('lib-content');
  const libUserBadge = document.getElementById('lib-user-badge');
  const btnSpLogout = document.getElementById('btn-sp-logout');
  const progressBarEl = document.querySelector('.progress-bar');
  const btnHistory = document.getElementById('btn-history');
  const btnCloseHistory = document.getElementById('btn-close-history');
  const btnBrowserAudio = document.getElementById('btn-browser-audio');
  const btnFullscreen = document.getElementById('btn-fullscreen');
  const btnPrev = document.getElementById('btn-prev');
  const btnPlay = document.getElementById('btn-play');
  const btnNext = document.getElementById('btn-next');
  const winControlsEl = document.getElementById('win-controls');
  const btnPin = document.getElementById('btn-pin');
  const btnLayoutMenu = document.getElementById('btn-layout-menu');
  const layoutPopover = document.getElementById('layout-popover');
  const btnWinMin = document.getElementById('btn-win-min');
  const btnWinMax = document.getElementById('btn-win-max');
  const btnWinClose = document.getElementById('btn-win-close');
  const triviaCard = document.getElementById('trivia-card');
  const triviaTags = document.getElementById('trivia-tags');
  const triviaText = document.getElementById('trivia-text');
  const historyDrawer = document.getElementById('history-drawer');
  const historyList = document.getElementById('history-list');
  const sessionStatsEl = document.getElementById('session-stats');
  const sessionMoodBar = document.getElementById('session-mood-bar');
  const toastEl = document.getElementById('toast');

  // --- Persistent User Preferences (remembered across every restart!) ---
  const PREFS_KEY = 'kroma_prefs_v1';
  function loadPrefs() {
    try {
      return JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') || {};
    } catch {
      return {};
    }
  }
  const savedPrefs = loadPrefs();
  function savePrefs() {
    try {
      localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({
          worldMode,
          motionCoverEnabled,
          relief3dEnabled,
          vinylMode,
          cinemaMode,
          lyricsVisible,
          romanizeEnabled,
          translateEnabled,
          triviaVisible,
        })
      );
    } catch {}
  }

  // --- State ---
  let autoGain = 1.18;
  let rollingEnergy = 0.28;
  let vinylMode = Boolean(savedPrefs.vinylMode);
  let cinemaMode = Boolean(savedPrefs.cinemaMode);
  let lyricsVisible = savedPrefs.lyricsVisible !== undefined ? Boolean(savedPrefs.lyricsVisible) : true;
  let vinylAngle = 0;
  let activeBackdropSlot = 0;
  let syncBasePosMs = 0;
  let syncBasePerfMs = performance.now();

  const WORLD_NAMES = { 1: 'Fluido', 2: 'Nebulosa 3D', 0: 'Clásico', 3: '✨ Génesis' };
  let worldMode =
    typeof savedPrefs.worldMode === 'number' && [0, 1, 2, 3].includes(savedPrefs.worldMode)
      ? savedPrefs.worldMode
      : (bgGL && bgGL.ok ? 1 : 0);
  if (!bgGL || !bgGL.ok) worldMode = 0;

  let motionCoverEnabled = savedPrefs.motionCoverEnabled !== undefined ? Boolean(savedPrefs.motionCoverEnabled) : true;
  let activeMotionUrl = '';
  let activeBackdropMotionUrl = '';
  let relief3dEnabled =
    savedPrefs.relief3dEnabled !== undefined
      ? Boolean(savedPrefs.relief3dEnabled) && Boolean(coverGL && coverGL.ok)
      : Boolean(coverGL && coverGL.ok);

  let dropIntensity = 0;
  let lastDropTime = 0;
  const NON_LATIN_RE = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u0400-\u04ff\u0600-\u06ff\u0370-\u03ff\u0e00-\u0e7f\u0900-\u097f\u0590-\u05ff\u1100-\u11ff\u3130-\u318f]/;
  let romanizeEnabled = savedPrefs.romanizeEnabled !== undefined ? Boolean(savedPrefs.romanizeEnabled) : true;
  let currentRomanization = null;
  let translateEnabled = Boolean(savedPrefs.translateEnabled);
  let currentTranslation = null;
  let spotifyAutoLaunchEnabled = false;
  let triviaVisible = Boolean(savedPrefs.triviaVisible);
  let currentCoverImgObj = null;
  let toastTimer = null;

  // Session Visual History
  const sessionHistory = [];
  let lastLoggedKey = '';

  // Live BPM detector state
  const beatTimes = [];
  let lastBeatStamp = 0;
  let estimatedBpm = 0;
  let horizonGrad = null;
  let horizonGradDirty = true;

  // Cached layout geometry (eliminates per-frame getBoundingClientRect reflow!)
  let viewW = window.innerWidth;
  let viewH = window.innerHeight;
  let coverCX = viewW * 0.3;
  let coverCY = viewH * 0.45;
  let coverW = 320;
  let coverH = 320;
  let coverFxW = 320;
  let coverFxH = 320;

  let lastSecText = '';
  let lastProgressUpdateMs = 0;
  let dnaDirty = true;
  let lastCssSyncMs = 0;
  let isMiniLayout = false;
  let coverFxDirty = true;

  let track = {
    active: false,
    title: '',
    artist: '',
    album: '',
    status: 'Stopped',
    positionMs: 0,
    durationMs: 0,
    lastUpdatedMs: Date.now(),
    serverNowMs: Date.now(),
    cover: '',
    lyrics: null,
  };
  let lastCoverData = '';
  let activeLyricIdx = -1;
  let lyricNodes = [];

  // Audio state
  const NUM_BANDS = 48;
  const audio = {
    bands: new Float32Array(NUM_BANDS),
    smoothBands: new Float32Array(NUM_BANDS),
    bass: 0, lowMid: 0, mid: 0, high: 0, energy: 0, beat: 0,
    sBass: 0, sLowMid: 0, sMid: 0, sHigh: 0, sEnergy: 0, sBeat: 0,
    usingBrowserAudio: false,
  };

  // --- Pure Artwork-Driven Continuous DNA (ZERO preset themes) ---
  const EDGE_SAMPLES = 72;
  const defaultColor = () => [110, 140, 235];

  function createEmptyDNA() {
    return {
      deep: [10, 12, 22],
      palette: [
        [108, 140, 255],
        [185, 115, 255],
        [94, 215, 212],
        [240, 165, 120],
        [235, 240, 255],
      ],
      highlight: [242, 246, 255],
      quadrants: [
        [80, 110, 220],
        [160, 90, 220],
        [60, 160, 200],
        [120, 90, 210],
      ],
      edgeColors: Array.from({ length: EDGE_SAMPLES }, defaultColor),
      edgeLum: new Float32Array(EDGE_SAMPLES).fill(0.45),
      edgeStrength: new Float32Array(EDGE_SAMPLES).fill(0.5),
      hotspots: [],
      luminance: 0.38,
      saturation: 0.55,
      contrast: 0.5,
      edgeDensity: 0.4,
      warmth: 0.5,
      colorDiversity: 0.5,
    };
  }

  const liveDNA = createEmptyDNA();
  const targetDNA = createEmptyDNA();

  // Pre-baked blurred backdrop canvas (replaces expensive real-time CSS filter: blur(85px)!)
  const blurCanvas = document.createElement('canvas');
  blurCanvas.width = 160;
  blurCanvas.height = 160;
  const blurCtx = blurCanvas.getContext('2d');

  // Pre-baked fluid mesh offscreen canvas (rendered at 1/4 res -> 16x fewer pixels, identical silky look!)
  const meshCanvas = document.createElement('canvas');
  const meshCtx = meshCanvas.getContext('2d');

  // Pre-computed trig table for EDGE_SAMPLES (zero Math.cos/sin in hot loops!)
  const edgeCos = new Float32Array(EDGE_SAMPLES);
  const edgeSin = new Float32Array(EDGE_SAMPLES);
  const edgeSquareScale = new Float32Array(EDGE_SAMPLES);
  const edgeBandMap = new Uint8Array(EDGE_SAMPLES);
  for (let i = 0; i < EDGE_SAMPLES; i++) {
    const a = (i / EDGE_SAMPLES) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    edgeCos[i] = c;
    edgeSin[i] = s;
    const sc = 1 / Math.max(Math.abs(c), Math.abs(s));
    const roundness = 0.88 + 0.12 * (1 - Math.abs(Math.abs(c) - Math.abs(s)));
    edgeSquareScale[i] = sc * roundness;
    edgeBandMap[i] = Math.floor((i % (EDGE_SAMPLES / 2)) / (EDGE_SAMPLES / 2) * NUM_BANDS);
  }

  // Reusable contour point buffers (zero GC allocations per frame!)
  const auraX = new Float32Array(EDGE_SAMPLES);
  const auraY = new Float32Array(EDGE_SAMPLES);
  const auraX2 = new Float32Array(EDGE_SAMPLES);
  const auraY2 = new Float32Array(EDGE_SAMPLES);
  const auraBX = new Float32Array(EDGE_SAMPLES);
  const auraBY = new Float32Array(EDGE_SAMPLES);
  const auraMag = new Float32Array(EDGE_SAMPLES);

  const particles = [];
  const ripples = [];
  let uiTimer = null;
  let prevBeatTrigger = 0;

  // --- Utilities ---
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const rgbStr = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

  function lerpColor(cur, dst, t) {
    const dr = dst[0] - cur[0];
    const dg = dst[1] - cur[1];
    const db = dst[2] - cur[2];
    cur[0] += dr * t;
    cur[1] += dg * t;
    cur[2] += db * t;
    return Math.abs(dr) + Math.abs(dg) + Math.abs(db);
  }

  function colorDistSq(a, b) {
    const dr = a[0] - b[0], dg = a[1] - b[1], db = a[2] - b[2];
    return dr * dr + dg * dg + db * db;
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (max + min) * 0.5;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      else if (max === g) h = ((b - r) / d + 2) / 6;
      else h = ((r - g) / d + 4) / 6;
    }
    return [h * 360, s, l];
  }

  function formatTime(ms) {
    const totalSec = Math.max(0, (ms / 1000) | 0);
    const m = (totalSec / 60) | 0;
    const s = totalSec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }

  function rgbToHex(c) {
    const h = (v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
    return `#${h(c[0])}${h(c[1])}${h(c[2])}`.toUpperCase();
  }

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }

  function bakeBlurredBackdrop(img) {
    blurCtx.save();
    blurCtx.clearRect(0, 0, 160, 160);
    blurCtx.filter = 'blur(14px) saturate(1.55) brightness(0.45)';
    blurCtx.drawImage(img, -16, -16, 192, 192);
    blurCtx.restore();
    return blurCanvas.toDataURL('image/jpeg', 0.72);
  }

  // --- Deep Artwork Vision Analyzer (runs ONLY once per new song!) ---
  const AN_SIZE = 96;
  const analysisCanvas = document.createElement('canvas');
  analysisCanvas.width = AN_SIZE;
  analysisCanvas.height = AN_SIZE;
  const analysisCtx = analysisCanvas.getContext('2d', { willReadFrequently: true });

  // Subject-vs-Background Depth Map Canvas (96x96 uploaded to GPU uDepthTex!)
  const depthCanvas = document.createElement('canvas');
  depthCanvas.width = AN_SIZE;
  depthCanvas.height = AN_SIZE;
  const depthCtx = depthCanvas.getContext('2d');

  // 4-Channel Semantic Physics Mask Canvas (R=water, G=fire/neon, B=sky/wind, A=pinpoint glints)
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = AN_SIZE;
  maskCanvas.height = AN_SIZE;
  const maskCtx = maskCanvas.getContext('2d');

  // Adaptive cover & fullscreen environment state (local vision OR Gemini Vision AI Director!)
  const coverWeather = {
    rainStrength: 0,
    emberStrength: 0,
    waterStrength: 0,
    starStrength: 0,
    snowStrength: 0,
    petalStrength: 0,
    lightningStrength: 0,
    sunbeamStrength: 0,
    lightningFlash: 0,
    lastLightningTime: 0,
    // Smoothly interpolated fullscreen environment passed to GPU & Canvas
    liveEnv: { water: 0, fire: 0, rain: 0, stars: 0, snow: 0, petals: 0, lightning: 0, sunbeams: 0 },
    drops: Array.from({ length: 28 }, () => ({
      x: Math.random(),
      y: Math.random(),
      speed: 0.45 + Math.random() * 0.65,
      len: 0.05 + Math.random() * 0.08,
    })),
    bgRain: Array.from({ length: 65 }, () => ({
      x: Math.random(),
      y: Math.random(),
      z: 0.4 + Math.random() * 0.85,
      len: 14 + Math.random() * 24,
    })),
    bgEmbers: Array.from({ length: 42 }, () => ({
      x: Math.random(),
      y: Math.random(),
      speed: 0.08 + Math.random() * 0.18,
      size: 1.4 + Math.random() * 2.8,
      phase: Math.random() * Math.PI * 2,
    })),
    bgSnow: Array.from({ length: 52 }, () => ({
      x: Math.random(),
      y: Math.random(),
      z: 0.4 + Math.random() * 0.9,
      phase: Math.random() * Math.PI * 2,
    })),
    bgPetals: Array.from({ length: 30 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: 0.03 + Math.random() * 0.05,
      vy: 0.04 + Math.random() * 0.07,
      rot: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 2.2,
      size: 4 + Math.random() * 5,
    })),
    // Génesis procedural motifs state
    motif: 'none',
    genesisBaseWorld: 1,
    fireflies: Array.from({ length: 34 }, () => ({
      x: Math.random(),
      y: Math.random(),
      phase: Math.random() * Math.PI * 2,
      speed: 0.4 + Math.random() * 0.8,
      r: 2 + Math.random() * 3,
    })),
    shards: Array.from({ length: 18 }, () => ({
      angle: Math.random() * Math.PI * 2,
      dist: 0.25 + Math.random() * 0.45,
      size: 10 + Math.random() * 22,
      rot: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 1.1,
    })),
    streams: Array.from({ length: 28 }, (_, i) => ({
      x: (i + 0.5) / 28,
      y: Math.random(),
      speed: 0.25 + Math.random() * 0.45,
      len: 40 + Math.random() * 90,
    })),
    orbs: Array.from({ length: 14 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 18 + Math.random() * 44,
      vx: (Math.random() - 0.5) * 0.04,
      vy: -(0.02 + Math.random() * 0.04),
      phase: Math.random() * Math.PI * 2,
    })),
    // Declarative Cinema VFX Blueprint directed by Gemini (0% crash rate, 60 FPS!)
    emitters: [],
    butterflies: Array.from({ length: 14 }, () => ({
      x: Math.random(),
      y: 0.1 + Math.random() * 0.8,
      speed: 0.035 + Math.random() * 0.04,
      scale: 0.65 + Math.random() * 0.75,
      phase: Math.random() * Math.PI * 2,
    })),
    dust: Array.from({ length: 55 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.025,
      vy: -(0.01 + Math.random() * 0.03),
      r: 1.0 + Math.random() * 2.2,
      phase: Math.random() * Math.PI * 2,
    })),
    coverStyleInt: 0,
    parallaxDepth: 1.0,
    embers: [],
  };
  let aiDirectorEnabled = false;
  let aiHasKey = false;

  function buildSubjectDepthMap(data, lumGrid) {
    const N = AN_SIZE;
    // 1. Collect border/background reference colors (top, left, right edges)
    const bgCols = [];
    for (let i = 0; i < N; i += 6) {
      const idxT = (2 * N + i) * 4;
      bgCols.push([data[idxT], data[idxT + 1], data[idxT + 2]]);
      const idxL = (i * N + 2) * 4;
      bgCols.push([data[idxL], data[idxL + 1], data[idxL + 2]]);
      const idxR = (i * N + (N - 3)) * 4;
      bgCols.push([data[idxR], data[idxR + 1], data[idxR + 2]]);
    }

    const raw = new Float32Array(N * N);
    let minV = Infinity, maxV = -Infinity;

    for (let y = 1; y < N - 1; y++) {
      const ny = y / (N - 1);
      for (let x = 1; x < N - 1; x++) {
        const nx = x / (N - 1);
        const idx = (y * N + x) * 4;
        const r = data[idx], g = data[idx + 1], b = data[idx + 2];

        // A. Boundary Connectivity: color distance from nearest border/background color
        let minBgDistSq = Infinity;
        for (let k = 0; k < bgCols.length; k++) {
          const bc = bgCols[k];
          const dr = r - bc[0], dg = g - bc[1], db = b - bc[2];
          const d2 = dr * dr + dg * dg + db * db;
          if (d2 < minBgDistSq) minBgDistSq = d2;
        }
        const fgColorCue = clamp(Math.sqrt(minBgDistSq) / 145, 0, 1);

        // B. Local Sobel sharpness (subjects are in sharp focus; backgrounds are softer)
        const gx =
          -lumGrid[(y - 1) * N + (x - 1)] + lumGrid[(y - 1) * N + (x + 1)]
          - 2 * lumGrid[y * N + (x - 1)] + 2 * lumGrid[y * N + (x + 1)]
          - lumGrid[(y + 1) * N + (x - 1)] + lumGrid[(y + 1) * N + (x + 1)];
        const gy =
          -lumGrid[(y - 1) * N + (x - 1)] - 2 * lumGrid[(y - 1) * N + x] - lumGrid[(y - 1) * N + (x + 1)]
          + lumGrid[(y + 1) * N + (x - 1)] + 2 * lumGrid[(y + 1) * N + x] + lumGrid[(y + 1) * N + (x + 1)];
        const focusCue = clamp(Math.sqrt(gx * gx + gy * gy) * 0.65, 0, 1);

        // C. Portrait/Subject spatial prior (center & lower-center torso/head anchor)
        const dx = (nx - 0.5) * 1.85;
        const dy = (ny - 0.56) * 1.55;
        const centerPrior = Math.exp(-(dx * dx + dy * dy) * 1.15);

        // Combine cues into foreground depth probability
        const depth = (fgColorCue * 0.62 + focusCue * 0.22 + 0.16) * (0.32 + centerPrior * 0.68);
        raw[y * N + x] = depth;
        if (depth < minV) minV = depth;
        if (depth > maxV) maxV = depth;
      }
    }

    // Normalize contrast so subject stands out cleanly from background
    const span = Math.max(0.05, maxV - minV);
    for (let i = 0; i < raw.length; i++) {
      const n = clamp((raw[i] - minV) / span, 0, 1);
      // Soft S-curve to separate foreground subject vs background cleanly
      raw[i] = n * n * (3 - 2 * n);
    }

    // Fast 2-pass separable box blur (radius 4) for silky-smooth depth transitions
    const tmp = new Float32Array(N * N);
    const out = new Float32Array(N * N);
    const R = 4;
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        let sum = 0, cnt = 0;
        for (let k = -R; k <= R; k++) {
          const xx = clamp(x + k, 0, N - 1);
          sum += raw[y * N + xx];
          cnt++;
        }
        tmp[y * N + x] = sum / cnt;
      }
    }
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        let sum = 0, cnt = 0;
        for (let k = -R; k <= R; k++) {
          const yy = clamp(y + k, 0, N - 1);
          sum += tmp[yy * N + x];
          cnt++;
        }
        out[y * N + x] = sum / cnt;
      }
    }

    const imgData = depthCtx.createImageData(N, N);
    const dst = imgData.data;
    for (let i = 0; i < N * N; i++) {
      const v = clamp(Math.round(out[i] * 255), 0, 255);
      const p = i * 4;
      dst[p] = v;
      dst[p + 1] = v;
      dst[p + 2] = v;
      dst[p + 3] = 255;
    }
    depthCtx.putImageData(imgData, 0, 0);

    // --- Build 4-Channel Semantic Physics Mask (R=water, G=fire/neon, B=sky, A=pinpoint glints) ---
    const maskImg = maskCtx.createImageData(N, N);
    const md = maskImg.data;
    let waterSum = 0, fireSum = 0, coolDarkSum = 0, glintSum = 0, darkSkySum = 0;
    const fireSpots = [];

    for (let y = 1; y < N - 1; y++) {
      const ny = y / (N - 1);
      for (let x = 1; x < N - 1; x++) {
        const idx = (y * N + x) * 4;
        const r = data[idx], g = data[idx + 1], b = data[idx + 2];
        const lum = lumGrid[y * N + x];
        const [h, s] = rgbToHsl(r, g, b);
        const depth = out[y * N + x];

        // R: Water/Ocean zone (lower half + cool blue/teal/dark reflective tones)
        let mWater = 0;
        if (ny > 0.48 && depth < 0.72) {
          const isBlueTeal = (h >= 165 && h <= 255 && s > 0.14) || (b > r + 10 && lum < 0.65);
          if (isBlueTeal) {
            mWater = clamp((ny - 0.48) * 2.2 * (0.45 + s * 0.8), 0, 1);
          }
        }

        // G: Fire / Neon / Hot light emitter (bright warm OR intense glowing neon)
        let mFire = 0;
        const isWarmFlame = (h < 58 || h > 325) && s > 0.42 && lum > 0.34;
        const isIntenseNeon = s > 0.72 && lum > 0.44;
        if (isWarmFlame || isIntenseNeon) {
          mFire = clamp((lum - 0.25) * 1.45 * s, 0, 1);
          if (mFire > 0.45 && fireSpots.length < 40 && (x % 3 === 0)) {
            fireSpots.push({ x: x / N, y: y / N, r, g, b });
          }
        }

        // B: Sky / Wind / Cloud zone (upper background, smooth & not foreground subject)
        let mSky = 0;
        if (ny < 0.56 && depth < 0.48) {
          mSky = clamp((0.56 - ny) * 2.1 * (0.52 - depth) * 2.0, 0, 1);
        }

        // A: Pinpoint light / Star / Glint (sharply brighter than surrounding pixels!)
        const avgNbr =
          (lumGrid[(y - 1) * N + x] + lumGrid[(y + 1) * N + x] + lumGrid[y * N + (x - 1)] + lumGrid[y * N + (x + 1)]) * 0.25;
        let mGlint = 0;
        if (lum > 0.66 && (lum - avgNbr) > 0.08) {
          mGlint = clamp((lum - avgNbr) * 5.5, 0, 1);
        }

        if (lum < 0.42 && (h >= 175 && h <= 265 || s < 0.22)) coolDarkSum++;
        if (ny < 0.5 && lum < 0.28) darkSkySum++;
        waterSum += mWater;
        fireSum += mFire;
        glintSum += mGlint;

        md[idx] = (mWater * 255) | 0;
        md[idx + 1] = (mFire * 255) | 0;
        md[idx + 2] = (mSky * 255) | 0;
        md[idx + 3] = (mGlint * 255) | 0;
      }
    }
    maskCtx.putImageData(maskImg, 0, 0);

    // Compute adaptive micro-weather & fullscreen environment affinities from real artwork content
    const totalPx = (N - 2) * (N - 2);
    const coolDarkRatio = coolDarkSum / totalPx;
    const fireRatio = fireSum / totalPx;
    const waterRatio = waterSum / totalPx;
    const darkSkyRatio = darkSkySum / (totalPx * 0.5);
    const glintRatio = glintSum / totalPx;

    // Compute adaptive micro-weather affinities ONLY outside ✨ Génesis mode (in Génesis, ONLY Gemini controls env!)
    if (worldMode !== 3) {
      coverWeather.rainStrength = coolDarkRatio > 0.42 && fireRatio < 0.04 ? clamp((coolDarkRatio - 0.38) * 1.9, 0, 1) : 0;
      coverWeather.emberStrength = fireRatio > 0.025 ? clamp(fireRatio * 9.0, 0, 1) : 0;
      coverWeather.waterStrength = waterRatio > 0.04 ? clamp(waterRatio * 5.2, 0, 1) : 0;
      coverWeather.starStrength = darkSkyRatio > 0.35 && glintRatio > 0.002 ? clamp(darkSkyRatio * 0.9 + glintRatio * 22, 0, 1) : 0;
      coverWeather.snowStrength = 0;
      coverWeather.petalStrength = 0;
      coverWeather.lightningStrength = 0;
      coverWeather.sunbeamStrength = 0;
    } else if (track.aiScene) {
      applyAIScene(track.aiScene);
    }
    coverWeather.embers = fireSpots.slice(0, 22).map((sp) => ({
      bx: sp.x, by: sp.y,
      x: sp.x, y: sp.y,
      life: Math.random(),
      speed: 0.22 + Math.random() * 0.35,
      r: sp.r, g: sp.g, b: sp.b,
    }));
  }

  function extractKMeansPalette(samples, k = 5) {
    if (samples.length === 0) return [defaultColor(), defaultColor(), defaultColor(), defaultColor(), defaultColor()];
    const centroids = [samples[0].slice()];
    while (centroids.length < k) {
      let bestSample = samples[0];
      let bestDist = -1;
      for (let i = 0; i < samples.length; i += 2) {
        const s = samples[i];
        let minD = Infinity;
        for (let c = 0; c < centroids.length; c++) {
          const d = colorDistSq(s, centroids[c]);
          if (d < minD) minD = d;
        }
        if (minD > bestDist) {
          bestDist = minD;
          bestSample = s;
        }
      }
      centroids.push(bestSample.slice());
    }

    const counts = new Float64Array(k);
    const sums = Array.from({ length: k }, () => [0, 0, 0]);

    for (let iter = 0; iter < 6; iter++) {
      counts.fill(0);
      for (let c = 0; c < k; c++) { sums[c][0] = 0; sums[c][1] = 0; sums[c][2] = 0; }
      for (let i = 0; i < samples.length; i++) {
        const s = samples[i];
        let bestIdx = 0;
        let bestD = Infinity;
        for (let c = 0; c < k; c++) {
          const d = colorDistSq(s, centroids[c]);
          if (d < bestD) { bestD = d; bestIdx = c; }
        }
        counts[bestIdx]++;
        sums[bestIdx][0] += s[0];
        sums[bestIdx][1] += s[1];
        sums[bestIdx][2] += s[2];
      }
      for (let c = 0; c < k; c++) {
        if (counts[c] > 0) {
          centroids[c][0] = sums[c][0] / counts[c];
          centroids[c][1] = sums[c][1] / counts[c];
          centroids[c][2] = sums[c][2] / counts[c];
        }
      }
    }

    const ranked = centroids.map((rgb, i) => {
      const [, sat, lum] = rgbToHsl(rgb[0], rgb[1], rgb[2]);
      const area = counts[i] / samples.length;
      const lumScore = 1 - Math.abs(lum - 0.52) * 1.1;
      return { rgb, score: area * (0.55 + sat * 2.1) * Math.max(0.2, lumScore) };
    });
    ranked.sort((a, b) => b.score - a.score);
    return ranked.map((r) => r.rgb);
  }

  function analyzeArtwork(img) {
    analysisCtx.clearRect(0, 0, AN_SIZE, AN_SIZE);
    analysisCtx.drawImage(img, 0, 0, AN_SIZE, AN_SIZE);
    const data = analysisCtx.getImageData(0, 0, AN_SIZE, AN_SIZE).data;

    const lumGrid = new Float32Array(AN_SIZE * AN_SIZE);
    const getRGB = (x, y) => {
      const xi = clamp(Math.round(x), 0, AN_SIZE - 1);
      const yi = clamp(Math.round(y), 0, AN_SIZE - 1);
      const idx = (yi * AN_SIZE + xi) * 4;
      return [data[idx], data[idx + 1], data[idx + 2]];
    };

    for (let y = 0; y < AN_SIZE; y++) {
      for (let x = 0; x < AN_SIZE; x++) {
        const idx = (y * AN_SIZE + x) * 4;
        lumGrid[y * AN_SIZE + x] = (0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]) / 255;
      }
    }

    // Build Subject-vs-Background Depth Map for 2.5D Parallax!
    buildSubjectDepthMap(data, lumGrid);

    // 1. Sample perimeter colors + brightness + volumetric ray strength
    const half = (AN_SIZE - 1) * 0.5;
    for (let i = 0; i < EDGE_SAMPLES; i++) {
      const cos = edgeCos[i];
      const sin = edgeSin[i];
      const scale = 1 / Math.max(Math.abs(cos), Math.abs(sin));
      const cOuter = getRGB(half + cos * scale * (half - 2), half + sin * scale * (half - 2));
      const cInner = getRGB(half + cos * scale * (half - 7), half + sin * scale * (half - 7));
      const avg = [
        cOuter[0] * 0.6 + cInner[0] * 0.4,
        cOuter[1] * 0.6 + cInner[1] * 0.4,
        cOuter[2] * 0.6 + cInner[2] * 0.4,
      ];
      const lum = (0.299 * avg[0] + 0.587 * avg[1] + 0.114 * avg[2]) / 255;
      const [, sat] = rgbToHsl(avg[0], avg[1], avg[2]);
      targetDNA.edgeColors[i] = avg;
      targetDNA.edgeLum[i] = lum;
      targetDNA.edgeStrength[i] = clamp(lum * 0.7 + sat * 0.45, 0, 1);
    }

    // 2. Global pixels, 4 quadrants, Sobel detail map & salient hotspots
    const colorSamples = [];
    const quadSums = [[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]];
    let sumLum = 0, sumLumSq = 0, sumSat = 0, sumEdge = 0;
    let warmW = 0, coolW = 0;
    let darkR = 0, darkG = 0, darkB = 0, darkN = 0;
    let pxCount = 0;

    const CELL = 6;
    const cellBest = Array.from({ length: CELL * CELL }, () => null);

    for (let y = 2; y < AN_SIZE - 2; y += 2) {
      for (let x = 2; x < AN_SIZE - 2; x += 2) {
        const idx = (y * AN_SIZE + x) * 4;
        const r = data[idx], g = data[idx + 1], b = data[idx + 2];
        const lum = lumGrid[y * AN_SIZE + x];
        const [h, s] = rgbToHsl(r, g, b);

        sumLum += lum;
        sumLumSq += lum * lum;
        sumSat += s;
        pxCount++;

        if (lum < 0.24) {
          darkR += r; darkG += g; darkB += b; darkN++;
        }

        if (s > 0.15) {
          if (h < 68 || h > 315) warmW += s;
          else if (h >= 150 && h <= 295) coolW += s;
        }

        const qIdx = (y >= AN_SIZE / 2 ? 2 : 0) + (x >= AN_SIZE / 2 ? 1 : 0);
        const qw = 0.25 + s * 1.6 + (lum > 0.15 && lum < 0.88 ? 0.5 : 0.1);
        quadSums[qIdx][0] += r * qw;
        quadSums[qIdx][1] += g * qw;
        quadSums[qIdx][2] += b * qw;
        quadSums[qIdx][3] += qw;

        colorSamples.push([r, g, b]);

        const gx =
          -lumGrid[(y - 1) * AN_SIZE + (x - 1)] + lumGrid[(y - 1) * AN_SIZE + (x + 1)]
          - 2 * lumGrid[y * AN_SIZE + (x - 1)] + 2 * lumGrid[y * AN_SIZE + (x + 1)]
          - lumGrid[(y + 1) * AN_SIZE + (x - 1)] + lumGrid[(y + 1) * AN_SIZE + (x + 1)];
        const gy =
          -lumGrid[(y - 1) * AN_SIZE + (x - 1)] - 2 * lumGrid[(y - 1) * AN_SIZE + x] - lumGrid[(y - 1) * AN_SIZE + (x + 1)]
          + lumGrid[(y + 1) * AN_SIZE + (x - 1)] + 2 * lumGrid[(y + 1) * AN_SIZE + x] + lumGrid[(y + 1) * AN_SIZE + (x + 1)];
        const edgeMag = Math.min(1, Math.sqrt(gx * gx + gy * gy) * 0.5);
        sumEdge += edgeMag;

        const salience = lum * 0.65 + s * 0.55 + edgeMag * 0.85;
        const cx = Math.min(CELL - 1, Math.floor((x / AN_SIZE) * CELL));
        const cy = Math.min(CELL - 1, Math.floor((y / AN_SIZE) * CELL));
        const cKey = cy * CELL + cx;
        if (!cellBest[cKey] || salience > cellBest[cKey].salience) {
          cellBest[cKey] = {
            nx: x / AN_SIZE,
            ny: y / AN_SIZE,
            color: [r, g, b],
            lum,
            edge: edgeMag,
            salience,
            phase: Math.random() * Math.PI * 2,
          };
        }
      }
    }

    const avgLum = sumLum / Math.max(1, pxCount);
    const variance = Math.max(0, sumLumSq / Math.max(1, pxCount) - avgLum * avgLum);
    const contrast = clamp(Math.sqrt(variance) * 2.4, 0, 1);
    const avgSat = sumSat / Math.max(1, pxCount);
    const edgeDensity = clamp((sumEdge / Math.max(1, pxCount)) * 2.6, 0, 1);
    const warmth = warmW / Math.max(0.001, warmW + coolW);

    const palette = extractKMeansPalette(colorSamples, 5);
    targetDNA.palette = palette;

    let pairDist = 0, pairs = 0;
    for (let i = 0; i < palette.length; i++) {
      for (let j = i + 1; j < palette.length; j++) {
        pairDist += Math.sqrt(colorDistSq(palette[i], palette[j])) / 441.67;
        pairs++;
      }
    }
    targetDNA.colorDiversity = clamp((pairDist / Math.max(1, pairs)) * 1.8, 0, 1);

    for (let q = 0; q < 4; q++) {
      const w = Math.max(0.001, quadSums[q][3]);
      targetDNA.quadrants[q] = [quadSums[q][0] / w, quadSums[q][1] / w, quadSums[q][2] / w];
    }

    targetDNA.deep = darkN > 12
      ? [(darkR / darkN) * 0.42, (darkG / darkN) * 0.42, (darkB / darkN) * 0.42]
      : [palette[0][0] * 0.12, palette[0][1] * 0.12, palette[0][2] * 0.12];

    targetDNA.highlight = [
      lerp(palette[0][0], 255, 0.72),
      lerp(palette[0][1], 255, 0.72),
      lerp(palette[0][2], 255, 0.72),
    ];

    targetDNA.luminance = avgLum;
    targetDNA.saturation = avgSat;
    targetDNA.contrast = contrast;
    targetDNA.edgeDensity = edgeDensity;
    targetDNA.warmth = warmth;

    targetDNA.hotspots = cellBest
      .filter(Boolean)
      .sort((a, b) => b.salience - a.salience)
      .slice(0, 14);
    liveDNA.hotspots = targetDNA.hotspots;

    dnaDirty = true;

    for (let i = 0; i < swatchNodes.length; i++) {
      const col = palette[i] || palette[0];
      swatchNodes[i].style.backgroundColor = rgbStr(col, 1);
      swatchNodes[i].style.boxShadow = `0 0 10px ${rgbStr(col, 0.75)}`;
    }
  }

  function stepDNAInterpolation(dt, now) {
    if (!dnaDirty) return;
    const rate = Math.min(1, dt * 2.8);
    let delta = 0;
    delta += lerpColor(liveDNA.deep, targetDNA.deep, rate);
    delta += lerpColor(liveDNA.highlight, targetDNA.highlight, rate);
    for (let i = 0; i < 5; i++) delta += lerpColor(liveDNA.palette[i], targetDNA.palette[i], rate);
    for (let q = 0; q < 4; q++) delta += lerpColor(liveDNA.quadrants[q], targetDNA.quadrants[q], rate);
    for (let i = 0; i < EDGE_SAMPLES; i++) {
      delta += lerpColor(liveDNA.edgeColors[i], targetDNA.edgeColors[i], rate);
      liveDNA.edgeLum[i] = lerp(liveDNA.edgeLum[i], targetDNA.edgeLum[i], rate);
      liveDNA.edgeStrength[i] = lerp(liveDNA.edgeStrength[i], targetDNA.edgeStrength[i], rate);
    }
    liveDNA.luminance = lerp(liveDNA.luminance, targetDNA.luminance, rate);
    liveDNA.saturation = lerp(liveDNA.saturation, targetDNA.saturation, rate);
    liveDNA.contrast = lerp(liveDNA.contrast, targetDNA.contrast, rate);
    liveDNA.edgeDensity = lerp(liveDNA.edgeDensity, targetDNA.edgeDensity, rate);
    liveDNA.warmth = lerp(liveDNA.warmth, targetDNA.warmth, rate);
    liveDNA.colorDiversity = lerp(liveDNA.colorDiversity, targetDNA.colorDiversity, rate);

    // Throttle CSS variable updates (avoids full-DOM style recalc at 60fps!)
    if (now - lastCssSyncMs > 75 || delta < 2) {
      lastCssSyncMs = now;
      horizonGradDirty = true;
      const root = document.documentElement.style;
      root.setProperty('--bg-deep', rgbStr(liveDNA.deep, 1));
      root.setProperty('--accent', rgbStr(liveDNA.palette[0], 1));
      root.setProperty('--accent-2', rgbStr(liveDNA.palette[1], 1));
      root.setProperty('--accent-3', rgbStr(liveDNA.palette[2], 1));
      root.setProperty('--highlight', rgbStr(liveDNA.highlight, 1));
    }

    if (delta < 1.5) dnaDirty = false;
  }

  // --- Organic Artwork-Sourced Particles ---
  function spawnArtworkParticle(beatBurst = false) {
    const hw = coverW * 0.5;
    const hh = coverH * 0.5;
    const fromHotspot = !beatBurst && liveDNA.hotspots.length > 0 && Math.random() < 0.35;
    let x, y, col, angle;

    if (fromHotspot) {
      const hs = liveDNA.hotspots[(Math.random() * liveDNA.hotspots.length) | 0];
      x = coverCX - hw + hs.nx * coverW;
      y = coverCY - hh + hs.ny * coverH;
      col = hs.color;
      angle = Math.atan2(y - coverCY, x - coverCX);
    } else {
      const edgeIdx = (Math.random() * EDGE_SAMPLES) | 0;
      angle = (edgeIdx / EDGE_SAMPLES) * Math.PI * 2;
      const cos = edgeCos[edgeIdx];
      const sin = edgeSin[edgeIdx];
      if (vinylMode) {
        x = coverCX + cos * hw;
        y = coverCY + sin * hh;
      } else {
        const sc = 1 / Math.max(Math.abs(cos), Math.abs(sin));
        x = coverCX + cos * sc * hw;
        y = coverCY + sin * sc * hh;
      }
      col = liveDNA.edgeColors[edgeIdx];
    }

    const outwardSpeed = (beatBurst ? 1.8 : 0.45) + Math.random() * (0.9 + liveDNA.contrast * 1.4);
    const buoyancy = (liveDNA.warmth - 0.45) * -1.4;
    const isSoftBokeh = !beatBurst && Math.random() < (1 - liveDNA.edgeDensity) * 0.5;

    particles.push({
      x, y,
      vx: Math.cos(angle) * outwardSpeed,
      vy: Math.sin(angle) * outwardSpeed + buoyancy * 0.45,
      buoyancy,
      size: isSoftBokeh
        ? 8 + Math.random() * 18
        : (1.5 + Math.random() * (2.2 + liveDNA.contrast * 1.6)),
      soft: isSoftBokeh,
      life: 0,
      maxLife: isSoftBokeh ? 3.0 + Math.random() * 2.8 : 1.4 + Math.random() * 2.0,
      r: col[0] | 0,
      g: col[1] | 0,
      b: col[2] | 0,
      phase: Math.random() * Math.PI * 2,
      curlDir: Math.random() < 0.5 ? 1 : -1,
    });
  }

  // --- Track & Lyrics ---
  function syncTimelineAnchor(data, forceSnap = false) {
    const serverNow = data.serverNowMs || Date.now();
    const lastUpd = data.lastUpdatedMs || serverNow;
    let pos = Number(data.positionMs || 0);
    if (data.status === 'Playing') {
      pos += Math.max(0, serverNow - lastUpd);
    }
    if (data.durationMs > 0) pos = Math.min(pos, data.durationMs);

    // Avoid micro-jitter snaps while smoothly playing; only re-anchor on seeks/pauses/real drift (>420ms)
    const curEst = getEstimatedPositionMs();
    if (forceSnap || data.status !== 'Playing' || Math.abs(pos - curEst) > 420) {
      syncBasePosMs = pos;
      syncBasePerfMs = performance.now();
    }

    if (btnPlay) {
      btnPlay.textContent = data.status === 'Playing' ? '⏸' : '▶';
    }
    if (activeMotionUrl && coverVideo && backdropVideo) {
      if (data.status === 'Playing') {
        coverVideo.play().catch(() => {});
        backdropVideo.play().catch(() => {});
      } else {
        coverVideo.pause();
        backdropVideo.pause();
      }
    }
  }

  function applyMotionCover(mp4Url, backdropMp4Url) {
    const targetUrl = motionCoverEnabled && mp4Url ? mp4Url : '';
    const targetBackdrop = motionCoverEnabled && (backdropMp4Url || mp4Url) ? (backdropMp4Url || mp4Url) : '';
    if (btnRemoveMotion) {
      btnRemoveMotion.classList.toggle('hidden', !Boolean(track.motionIsCustom));
    }
    if (!targetUrl) {
      activeMotionUrl = '';
      activeBackdropMotionUrl = '';
      document.body.classList.remove('has-motion-video');
      if (coverVideo) {
        coverVideo.classList.remove('active');
        coverVideo.pause();
        coverVideo.removeAttribute('src');
        coverVideo.load();
      }
      if (backdropVideo) {
        backdropVideo.classList.remove('active');
        backdropVideo.pause();
        backdropVideo.removeAttribute('src');
        backdropVideo.load();
      }
      return;
    }
    if (targetUrl === activeMotionUrl && targetBackdrop === activeBackdropMotionUrl) return;
    activeMotionUrl = targetUrl;
    activeBackdropMotionUrl = targetBackdrop;

    if (coverVideo) {
      coverVideo.classList.remove('active');
      coverVideo.src = targetUrl;
      coverVideo.onloadeddata = () => {
        if (activeMotionUrl === targetUrl && motionCoverEnabled) {
          coverVideo.classList.add('active');
          document.body.classList.add('has-motion-video');
          if (track.status === 'Playing') coverVideo.play().catch(() => {});
        }
      };
      coverVideo.play().catch(() => {});
    }
    if (backdropVideo) {
      backdropVideo.classList.remove('active');
      backdropVideo.src = targetBackdrop;
      backdropVideo.onloadeddata = () => {
        if (activeBackdropMotionUrl === targetBackdrop && motionCoverEnabled) {
          backdropVideo.classList.add('active');
          if (track.status === 'Playing') backdropVideo.play().catch(() => {});
        }
      };
      backdropVideo.play().catch(() => {});
    }
  }

  function applyCover(coverDataUrl) {
    if (!coverDataUrl || coverDataUrl === lastCoverData) return;
    lastCoverData = coverDataUrl;
    const img = new Image();
    img.onload = () => {
      currentCoverImgObj = img;
      analyzeArtwork(img);
      const blurredUrl = bakeBlurredBackdrop(img);
      coverImg.src = coverDataUrl;
      coverImg.classList.add('loaded');
      coverChromaR.style.backgroundImage = `url("${coverDataUrl}")`;
      coverChromaB.style.backgroundImage = `url("${coverDataUrl}")`;
      coverReflection.style.backgroundImage = `url("${coverDataUrl}")`;

      if (bgGL && bgGL.ok) {
        bgGL.setCoverImage(img);
      }
      if (coverGL && coverGL.ok) {
        coverGL.setImage(img, depthCanvas, maskCanvas);
        coverGlCanvas.classList.toggle('active', relief3dEnabled);
      }

      const nextLayer = activeBackdropSlot === 0 ? backdropB : backdropA;
      const prevLayer = activeBackdropSlot === 0 ? backdropA : backdropB;
      nextLayer.style.backgroundImage = `url("${blurredUrl}")`;
      nextLayer.classList.add('active');
      prevLayer.classList.remove('active');
      activeBackdropSlot = 1 - activeBackdropSlot;

      recordSessionTrack(coverDataUrl);
    };
    img.src = coverDataUrl;
  }

  function recordSessionTrack(coverDataUrl) {
    if (!track.active || !track.title) return;
    const key = `${track.title}|${track.artist}`;
    const existing = sessionHistory.find((it) => it.key === key);
    const pal = targetDNA.palette.map((c) => c.slice());
    if (existing) {
      if (coverDataUrl) existing.cover = coverDataUrl;
      existing.palette = pal;
      renderSessionDrawer();
      return;
    }
    if (key === lastLoggedKey && !coverDataUrl) return;
    lastLoggedKey = key;
    const nowDate = new Date();
    const timeStr = `${String(nowDate.getHours()).padStart(2, '0')}:${String(nowDate.getMinutes()).padStart(2, '0')}`;
    sessionHistory.unshift({
      key,
      title: track.title,
      artist: track.artist || 'Artista',
      cover: coverDataUrl || '',
      palette: pal,
      bpm: 0,
      time: timeStr,
    });
    if (sessionHistory.length > 40) sessionHistory.pop();
    renderSessionDrawer();
  }

  function renderSessionDrawer() {
    if (!historyList || !sessionStatsEl || !sessionMoodBar) return;
    const count = sessionHistory.length;
    const bpms = sessionHistory.map((h) => h.bpm).filter((b) => b > 40);
    const avgBpm = bpms.length ? Math.round(bpms.reduce((a, b) => a + b, 0) / bpms.length) : 0;
    sessionStatsEl.textContent =
      `${count} ${count === 1 ? 'canción' : 'canciones'} en esta sesión` +
      (avgBpm ? ` · ~${avgBpm} BPM promedio` : '');

    if (count > 0) {
      const stops = sessionHistory
        .slice(0, 12)
        .reverse()
        .map((h) => rgbStr(h.palette[0], 1));
      sessionMoodBar.style.background =
        stops.length === 1 ? stops[0] : `linear-gradient(90deg, ${stops.join(', ')})`;
    }

    if (count === 0) return;
    historyList.innerHTML = '';
    const frag = document.createDocumentFragment();
    for (const item of sessionHistory) {
      const row = document.createElement('div');
      row.className = 'history-item';

      const img = document.createElement('img');
      img.className = 'history-thumb';
      if (item.cover) img.src = item.cover;
      row.appendChild(img);

      const info = document.createElement('div');
      info.className = 'history-info';

      const name = document.createElement('div');
      name.className = 'history-name';
      name.textContent = item.title;
      info.appendChild(name);

      const art = document.createElement('div');
      art.className = 'history-artist';
      art.textContent = item.artist + (item.bpm ? ` · ${item.bpm} BPM` : '');
      info.appendChild(art);

      const dots = document.createElement('div');
      dots.className = 'history-dots';
      for (const c of item.palette.slice(0, 5)) {
        const s = document.createElement('span');
        s.style.backgroundColor = rgbStr(c, 1);
        dots.appendChild(s);
      }
      info.appendChild(dots);
      row.appendChild(info);

      const tm = document.createElement('span');
      tm.className = 'history-time';
      tm.textContent = item.time;
      row.appendChild(tm);

      frag.appendChild(row);
    }
    historyList.appendChild(frag);
  }

  const COVER_STYLE_MAP = {
    diorama: 0,
    flutter: 1,
    liquid: 2,
    hologram: 3,
    flame: 4,
    glitch: 5,
  };

  const BACKDROP_STYLE_MAP = {
    fluid_ink: 1,
    fluid: 1,
    nebula_warp: 2,
    nebula: 2,
    expand_dream: 3,
    kaleido_silk: 4,
    cinematic_horizon: 5,
    void_spotlight: 6,
  };

  // =========================================================================
  // CINEMA VFX ENGINE (env.fx) — Studio-grade, 60 FPS primitives for ✨ Génesis
  // =========================================================================
  function vfxHash2(x, y) {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  function vfxNoise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = vfxHash2(ix, iy);
    const b = vfxHash2(ix + 1, iy);
    const c = vfxHash2(ix, iy + 1);
    const d = vfxHash2(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }

  function parseVfxColor(c, fb) {
    if (Array.isArray(c) && c.length >= 3) return c;
    if (typeof c === 'string') {
      const s = c.trim();
      if (s[0] === '#') {
        if (s.length === 4) {
          return [parseInt(s[1] + s[1], 16), parseInt(s[2] + s[2], 16), parseInt(s[3] + s[3], 16)];
        }
        if (s.length >= 7) {
          return [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
        }
      }
      const m = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(s);
      if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
    }
    return fb;
  }

  function createVfxLib(targetCtx, getDims) {
    const pickCol = (c, fb) => parseVfxColor(c, fb);

    return {
      noise: vfxNoise,

      // Subtle photographic bokeh (clamped so it NEVER looks like giant solid circles!)
      bokeh(x, y, r, col, alpha = 0.2) {
        const rr = clamp(r, 2, 46);
        const aa = clamp(alpha, 0, 0.28);
        if (aa <= 0.004) return;
        const c = pickCol(col, liveDNA.highlight);
        const g = targetCtx.createRadialGradient(x, y, 0, x, y, rr);
        g.addColorStop(0, rgbStr(c, aa * 0.55));
        g.addColorStop(0.65, rgbStr(c, aa * 0.25));
        g.addColorStop(1, rgbStr(c, 0));
        targetCtx.fillStyle = g;
        targetCtx.beginPath();
        targetCtx.arc(x, y, rr, 0, Math.PI * 2);
        targetCtx.fill();
      },

      // Tasteful cinema lens flare (subtle & refined, never blinding!)
      flare(x, y, r, col, intensity = 0.45, anamorphic = true) {
        const I = clamp(intensity, 0, 0.55);
        const rr = clamp(r, 4, 90);
        if (I <= 0.01) return;
        const c = pickCol(col, liveDNA.highlight);
        targetCtx.save();
        targetCtx.globalCompositeOperation = 'lighter';
        const g = targetCtx.createRadialGradient(x, y, 0, x, y, rr);
        g.addColorStop(0, `rgba(255,255,255,${(I * 0.7).toFixed(3)})`);
        g.addColorStop(0.28, rgbStr(c, I * 0.45));
        g.addColorStop(1, rgbStr(c, 0));
        targetCtx.fillStyle = g;
        targetCtx.beginPath();
        targetCtx.arc(x, y, rr, 0, Math.PI * 2);
        targetCtx.fill();

        if (anamorphic) {
          const sw = rr * 2.1;
          const sh = Math.max(1.5, rr * 0.07);
          const sg = targetCtx.createLinearGradient(x - sw, y, x + sw, y);
          sg.addColorStop(0, rgbStr(c, 0));
          sg.addColorStop(0.5, rgbStr(c, I * 0.45));
          sg.addColorStop(1, rgbStr(c, 0));
          targetCtx.fillStyle = sg;
          targetCtx.beginPath();
          targetCtx.ellipse(x, y, sw, sh, 0, 0, Math.PI * 2);
          targetCtx.fill();
        }
        targetCtx.restore();
      },

      // Volumetric turbulent fire jet / dragon breath (multi-layered plasma core + outer flames + sparks!)
      fireJet(x, y, angle, length, spread = 0.45, intensity = 1.0, colCore, colOuter) {
        const I = clamp(intensity, 0, 1.5);
        if (I <= 0.02 || length <= 4) return;
        const core = pickCol(colCore, [255, 245, 190]);
        const outer = pickCol(colOuter, [255, 115, 25]);
        const t = performance.now() * 0.001;

        targetCtx.save();
        targetCtx.globalCompositeOperation = 'lighter';
        const steps = 16;
        const ca = Math.cos(angle), sa = Math.sin(angle);
        const px = -sa, py = ca;

        for (let i = 0; i < steps; i++) {
          const u = i / (steps - 1);
          const turb = (vfxNoise(u * 4.5 - t * 6.5, i * 0.7 + t * 2.0) - 0.5) * 2.0;
          const dist = u * length * (0.85 + I * 0.25);
          const sway = turb * length * spread * (0.15 + u * 0.65);
          const fx = x + ca * dist + px * sway;
          const fy = y + sa * dist + py * sway;
          const rad = (8 + u * length * spread * 0.58) * (1.15 - u * 0.45) * (0.7 + I * 0.4);
          const a = Math.sin((1 - u * 0.85) * Math.PI * 0.5) * I * (0.55 - u * 0.3);
          const col = u < 0.3 ? core : [
            lerp(core[0], outer[0], (u - 0.3) / 0.7),
            lerp(core[1], outer[1], (u - 0.3) / 0.7),
            lerp(core[2], outer[2], (u - 0.3) / 0.7),
          ];
          const g = targetCtx.createRadialGradient(fx, fy, 0, fx, fy, rad);
          g.addColorStop(0, rgbStr(col, clamp(a, 0, 0.9)));
          g.addColorStop(0.55, rgbStr(outer, clamp(a * 0.42, 0, 0.7)));
          g.addColorStop(1, rgbStr(outer, 0));
          targetCtx.fillStyle = g;
          targetCtx.beginPath();
          targetCtx.arc(fx, fy, rad, 0, Math.PI * 2);
          targetCtx.fill();
        }

        // Flying embers carried by the fire jet
        for (let k = 0; k < 7; k++) {
          const phase = (t * 2.2 + k * 0.37) % 1;
          const d = phase * length * 1.25;
          const side = (vfxNoise(k * 3.1, t * 2.5) - 0.5) * length * spread * 1.4;
          const ex = x + ca * d + px * side;
          const ey = y + sa * d + py * side - phase * 18;
          const ea = Math.sin(phase * Math.PI) * I * 0.85;
          targetCtx.fillStyle = rgbStr(core, ea);
          targetCtx.beginPath();
          targetCtx.arc(ex, ey, 1.3 + (1 - phase) * 2.0, 0, Math.PI * 2);
          targetCtx.fill();
        }
        targetCtx.restore();
      },

      // Silky curling volumetric smoke / mist / steam puff
      smokePlume(x, y, angle, length, radius = 38, intensity = 0.45, col) {
        const I = clamp(intensity, 0, 1.0);
        if (I <= 0.01) return;
        const c = pickCol(col, liveDNA.palette[1]);
        const t = performance.now() * 0.001;
        const ca = Math.cos(angle), sa = Math.sin(angle);
        const px = -sa, py = ca;

        targetCtx.save();
        targetCtx.globalCompositeOperation = 'screen';
        for (let i = 0; i < 8; i++) {
          const u = ((t * 0.32 + i / 8) % 1);
          const sway = Math.sin(u * 5.0 + t * 1.4 + i) * radius * 0.8;
          const sx = x + ca * u * length + px * sway;
          const sy = y + sa * u * length + py * sway;
          const r = radius * (0.45 + u * 1.35);
          const a = Math.sin(u * Math.PI) * I * 0.32;
          const g = targetCtx.createRadialGradient(sx, sy, 0, sx, sy, r);
          g.addColorStop(0, rgbStr(c, a));
          g.addColorStop(1, rgbStr(c, 0));
          targetCtx.fillStyle = g;
          targetCtx.beginPath();
          targetCtx.arc(sx, sy, r, 0, Math.PI * 2);
          targetCtx.fill();
        }
        targetCtx.restore();
      },

      // Real fractal midpoint-displacement lightning / electric arc
      lightning(x1, y1, x2, y2, col, intensity = 0.9, jitter = 28) {
        const I = clamp(intensity, 0, 1.2);
        if (I <= 0.02) return;
        const c = pickCol(col, liveDNA.highlight);
        const segs = 12;
        const dx = x2 - x1, dy = y2 - y1;
        const len = Math.max(1, Math.hypot(dx, dy));
        const nx = -dy / len, ny = dx / len;
        const tSeed = Math.floor(performance.now() / 55);

        const pts = [{ x: x1, y: y1 }];
        for (let i = 1; i < segs; i++) {
          const u = i / segs;
          const off = (vfxHash2(i * 7.3, tSeed) - 0.5) * 2 * jitter * Math.sin(u * Math.PI);
          pts.push({ x: x1 + dx * u + nx * off, y: y1 + dy * u + ny * off });
        }
        pts.push({ x: x2, y: y2 });

        targetCtx.save();
        targetCtx.globalCompositeOperation = 'lighter';
        targetCtx.lineCap = 'round';
        targetCtx.lineJoin = 'round';
        const trace = () => {
          targetCtx.beginPath();
          targetCtx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < pts.length; i++) targetCtx.lineTo(pts[i].x, pts[i].y);
        };
        trace();
        targetCtx.strokeStyle = rgbStr(c, I * 0.35);
        targetCtx.lineWidth = 8;
        targetCtx.stroke();
        trace();
        targetCtx.strokeStyle = `rgba(255,255,255,${clamp(I * 0.92, 0, 1).toFixed(3)})`;
        targetCtx.lineWidth = 2;
        targetCtx.stroke();
        targetCtx.restore();
      },

      // Volumetric feathered god-ray / spotlight cone
      godRay(x, y, angle, length, spread = 0.12, col, intensity = 0.3) {
        const I = clamp(intensity, 0, 1);
        if (I <= 0.01) return;
        const c = pickCol(col, liveDNA.highlight);
        targetCtx.save();
        targetCtx.globalCompositeOperation = 'lighter';
        const g = targetCtx.createRadialGradient(x, y, 4, x, y, length);
        g.addColorStop(0, rgbStr(c, I));
        g.addColorStop(0.55, rgbStr(c, I * 0.35));
        g.addColorStop(1, rgbStr(c, 0));
        targetCtx.fillStyle = g;
        targetCtx.beginPath();
        targetCtx.moveTo(x, y);
        targetCtx.lineTo(x + Math.cos(angle - spread) * length, y + Math.sin(angle - spread) * length);
        targetCtx.lineTo(x + Math.cos(angle + spread) * length, y + Math.sin(angle + spread) * length);
        targetCtx.closePath();
        targetCtx.fill();
        targetCtx.restore();
      },

      // Animated shimmering water/ocean reflection band with caustic highlights
      waterSurface(yStart, height, col, intensity = 0.55) {
        const { w } = getDims();
        const I = clamp(intensity, 0, 1);
        if (I <= 0.01 || height <= 2) return;
        const c = pickCol(col, liveDNA.palette[0]);
        const t = performance.now() * 0.001;
        targetCtx.save();
        targetCtx.globalCompositeOperation = 'lighter';
        const rows = 16;
        for (let r = 0; r < rows; r++) {
          const u = r / (rows - 1);
          const y = yStart + u * height;
          const waveAmp = (2 + u * 6) * (0.7 + audio.sBass * 1.2);
          targetCtx.strokeStyle = rgbStr(c, (0.06 + (1 - u) * 0.14) * I);
          targetCtx.lineWidth = 1.2 + u * 2.2;
          targetCtx.beginPath();
          for (let x = 0; x <= w; x += 28) {
            const wy = y + Math.sin(x * 0.018 + t * (2.2 + u * 1.4) + r) * waveAmp;
            if (x === 0) targetCtx.moveTo(x, wy);
            else targetCtx.lineTo(x, wy);
          }
          targetCtx.stroke();
        }
        targetCtx.restore();
      },

      // Multi-depth atmospheric rain
      rain(intensity = 0.6, slant = -0.14, col) {
        const { w, h } = getDims();
        const I = clamp(intensity, 0, 1);
        if (I <= 0.01) return;
        const c = pickCol(col, liveDNA.highlight);
        const t = performance.now() * 0.001;
        const count = Math.round(32 + I * 52);
        targetCtx.save();
        targetCtx.globalCompositeOperation = 'lighter';
        targetCtx.strokeStyle = rgbStr(c, 0.22 * I + audio.sHigh * 0.14);
        targetCtx.lineWidth = 1.1;
        targetCtx.beginPath();
        for (let i = 0; i < count; i++) {
          const seed = i * 19.37;
          const depth = 0.45 + (i % 5) * 0.18;
          const speed = (0.75 + audio.sEnergy * 0.6) * depth;
          const y = ((vfxHash2(seed, 1.1) + t * speed) % 1.15) - 0.08;
          const x = ((vfxHash2(seed, 2.7) + y * slant) % 1.1 + 1.1) % 1.1 - 0.05;
          const len = (18 + depth * 24) * (h / 720);
          targetCtx.moveTo(x * w, y * h);
          targetCtx.lineTo(x * w - len * slant, y * h - len);
        }
        targetCtx.stroke();
        targetCtx.restore();
      },
    };
  }

  const bgVfx = createVfxLib(ctx, () => ({ w: viewW, h: viewH }));
  const coverVfx = createVfxLib(coverFxCtx, () => ({ w: coverFxW, h: coverFxH }));

  function makeGlowHelper(targetCtx) {
    return (x, y, r, col, alpha = 0.35) => {
      if (r <= 0 || alpha <= 0.005) return;
      const c = parseVfxColor(col, liveDNA.highlight);
      const g = targetCtx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, rgbStr(c, alpha));
      g.addColorStop(0.5, rgbStr(c, alpha * 0.35));
      g.addColorStop(1, rgbStr(c, 0));
      targetCtx.fillStyle = g;
      targetCtx.beginPath();
      targetCtx.arc(x, y, r, 0, Math.PI * 2);
      targetCtx.fill();
    };
  }
  const bgGlowHelper = makeGlowHelper(ctx);
  const coverGlowHelper = makeGlowHelper(coverFxCtx);

  function drawCoverBgHelper(alpha = 0.5, scale = 1.15, ox = 0, oy = 0) {
    const src =
      activeMotionUrl && coverVideo && coverVideo.readyState >= 2
        ? coverVideo
        : blurCanvas;
    if (!src || alpha <= 0.005) return;
    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 1);
    const dw = viewW * scale;
    const dh = viewH * scale;
    const dx = (viewW - dw) * 0.5 + ox;
    const dy = (viewH - dh) * 0.5 + oy;
    ctx.drawImage(src, dx, dy, dw, dh);
    ctx.restore();
  }

  function setAILoading(loading) {
    if (!aiPill || !aiSpinner || !aiSceneLabel) return;
    if (loading) {
      aiPill.classList.remove('hidden');
      aiSpinner.classList.remove('hidden');
      aiSceneLabel.textContent = 'Creando escena...';
    } else {
      aiSpinner.classList.add('hidden');
      if (!track.aiScene) aiPill.classList.add('hidden');
    }
  }

  function compileSandboxedSceneCode(codeStr) {
    if (typeof codeStr !== 'string' || codeStr.trim().length < 12 || codeStr.length > 16000) return null;
    // Block access to DOM, network, storage, or infinite loops
    const forbidden = /\b(window|document|globalThis|fetch|XMLHttpRequest|WebSocket|eval|Function|import|require|localStorage|sessionStorage|cookie|constructor|__proto__|prototype|alert|prompt|confirm)\b|while\s*\(\s*true\s*\)|for\s*\(\s*;\s*;\s*\)/i;
    if (forbidden.test(codeStr)) return null;
    // Only pre-declare env vars that the generated code doesn't re-declare with const/let/var
    const vars = [
      'w', 'h', 't', 'dt', 'bass', 'mid', 'high', 'beat', 'energy',
      'cx', 'cy', 'cw', 'ch', 'coverLeft', 'coverTop', 'coverPoint',
      'palette', 'deep', 'highlight', 'rgb', 'glow', 'drawCoverBg', 'fx',
    ];
    const prelude = vars
      .filter((v) => !new RegExp(`\\b(?:const|let|var)\\s+${v}\\b`).test(codeStr))
      .map((v) => `var ${v} = env.${v};`)
      .join('\n');
    try {
      return new Function('ctx', 'state', 'env', `"use strict";\n${prelude}\n${codeStr}`);
    } catch (err) {
      console.warn('[Génesis] Error compilando escena:', err.message);
      return null;
    }
  }

  function applyAIScene(scene) {
    setAILoading(false);
    if (!scene || typeof scene !== 'object') {
      coverWeather.emitters = [];
      coverWeather.genesisBaseWorld = 3;
      coverWeather.coverStyleInt = 0;
      coverWeather.parallaxDepth = 1.0;
      aiPill?.classList.add('hidden');
      return;
    }

    const bgStyleKey = scene.backdrop?.style || scene.backdropStyle || 'expand_dream';
    coverWeather.genesisBaseWorld = BACKDROP_STYLE_MAP[bgStyleKey] ?? 3;

    const cfx = scene.coverFx || {};
    coverWeather.coverStyleInt = COVER_STYLE_MAP[cfx.style] ?? 0;
    coverWeather.parallaxDepth = clamp(Number(cfx.parallaxDepth || 1.25), 0.7, 1.85);

    coverWeather.emitters = Array.isArray(scene.emitters) ? scene.emitters.slice(0, 8) : [];

    // Also sync WebGL ambient env from emitters for seamless GPU lighting!
    coverWeather.waterStrength = 0;
    coverWeather.emberStrength = 0;
    coverWeather.rainStrength = 0;
    coverWeather.starStrength = 0;
    for (const em of coverWeather.emitters) {
      const inten = clamp(Number(em.intensity ?? 0.7), 0, 1);
      if (em.type === 'waterSurface') coverWeather.waterStrength = Math.max(coverWeather.waterStrength, inten);
      if (em.type === 'fireJet' || em.type === 'embers') coverWeather.emberStrength = Math.max(coverWeather.emberStrength, inten * 0.7);
      if (em.type === 'rain') coverWeather.rainStrength = Math.max(coverWeather.rainStrength, inten * 0.6);
      if (em.type === 'stars') coverWeather.starStrength = Math.max(coverWeather.starStrength, inten);
    }

    if (scene.sceneSummary && aiPill && aiSceneLabel) {
      aiSceneLabel.textContent = `✨ ${scene.sceneSummary}`;
      aiPill.classList.remove('hidden');
    }
    syncSettingsUI();
  }

  function renderTrivia(trivia) {
    if (!triviaCard || !triviaTags || !triviaText) return;
    if (!trivia || !triviaVisible) {
      triviaCard.classList.add('hidden');
      return;
    }
    triviaTags.innerHTML = '';
    const tags = [];
    if (trivia.year) tags.push(trivia.year);
    if (trivia.genre) tags.push(trivia.genre);
    if (trivia.bpm) tags.push(`${trivia.bpm} BPM`);
    if (trivia.albumLabel) tags.push(trivia.albumLabel);
    for (const t of tags) {
      const sp = document.createElement('span');
      sp.className = 'trivia-tag';
      sp.textContent = t;
      triviaTags.appendChild(sp);
    }
    triviaText.textContent = trivia.summary || '';
    triviaText.style.display = trivia.summary ? 'block' : 'none';
    triviaCard.classList.toggle('hidden', tags.length === 0 && !trivia.summary);
  }

  async function loadRomanizationIfEnabled() {
    if (!romanizeEnabled || !track.lyrics?.lines?.length) return;
    const hasNonLatin = track.lyrics.lines.some((l) => NON_LATIN_RE.test(l.text || ''));
    if (!hasNonLatin) {
      currentRomanization = null;
      return;
    }
    const reqKey = `${track.title}|${track.artist}`;
    try {
      const res = await fetch('/api/romanize');
      const data = await res.json();
      if (`${track.title}|${track.artist}` !== reqKey) return;
      if (data?.needed && Array.isArray(data.lines) && data.lines.some(Boolean)) {
        currentRomanization = data.lines;
        if (lyricsBadgeEl && track.lyrics) {
          lyricsBadgeEl.textContent = track.lyrics.synced
            ? 'LETRA SINCRONIZADA · PRONUNCIACIÓN'
            : 'LETRA · PRONUNCIACIÓN';
        }
        refreshLyricNodesContent();
      } else {
        currentRomanization = null;
      }
    } catch {}
  }

  async function loadTranslationIfEnabled() {
    if (!translateEnabled || !track.lyrics?.lines?.length) return;
    const reqKey = `${track.title}|${track.artist}`;
    try {
      const res = await fetch('/api/translate');
      const data = await res.json();
      if (`${track.title}|${track.artist}` !== reqKey) return;
      if (data.sameLang) {
        currentTranslation = null;
        showToast('La letra ya está en español');
        return;
      }
      currentTranslation = data.lines || [];
      refreshLyricNodesContent();
    } catch {}
  }

  function refreshLyricNodesContent() {
    const lines = track.lyrics?.lines || [];
    for (let i = 0; i < lyricNodes.length; i++) {
      const node = lyricNodes[i];
      const origText = lines[i]?.text || '';
      const phonetic = romanizeEnabled && currentRomanization ? currentRomanization[i] : '';
      const trans = translateEnabled && currentTranslation ? currentTranslation[i] : '';

      node.textContent = '';
      if (phonetic) {
        const origEl = document.createElement('span');
        origEl.className = 'lyric-orig';
        origEl.textContent = origText;
        const phonEl = document.createElement('span');
        phonEl.className = 'lyric-phonetic';
        phonEl.textContent = phonetic;
        node.appendChild(origEl);
        node.appendChild(phonEl);
      } else {
        node.appendChild(document.createTextNode(origText));
      }

      if (trans) {
        const sub = document.createElement('span');
        sub.className = 'lyric-trans';
        sub.textContent = trans;
        node.appendChild(sub);
      }
    }
    if (miniLyricEl && activeLyricIdx >= 0 && lines[activeLyricIdx]) {
      const ph = romanizeEnabled && currentRomanization?.[activeLyricIdx];
      miniLyricEl.textContent = ph || lines[activeLyricIdx].text || '';
    }
  }

  function applyTranslationToNodes() {
    refreshLyricNodesContent();
  }

  function exportPoster() {
    if (!track.active || !currentCoverImgObj) {
      showToast('Reproduce una canción para generar un póster');
      return;
    }
    const W = 1080, H = 1350;
    const pc = document.createElement('canvas');
    pc.width = W;
    pc.height = H;
    const pctx = pc.getContext('2d');

    // Deep blurred artwork backdrop
    pctx.fillStyle = rgbStr(liveDNA.deep, 1);
    pctx.fillRect(0, 0, W, H);
    pctx.save();
    pctx.filter = 'blur(52px) saturate(1.45) brightness(0.45)';
    pctx.drawImage(currentCoverImgObj, -120, -120, W + 240, H + 240);
    pctx.restore();

    const vig = pctx.createLinearGradient(0, 0, 0, H);
    vig.addColorStop(0, 'rgba(5,7,14,0.28)');
    vig.addColorStop(0.55, 'rgba(5,7,14,0.35)');
    vig.addColorStop(1, 'rgba(5,7,14,0.88)');
    pctx.fillStyle = vig;
    pctx.fillRect(0, 0, W, H);

    // Crisp album cover with soft glow
    const cSize = 680;
    const cx = (W - cSize) * 0.5;
    const cy = 110;
    pctx.save();
    pctx.shadowColor = rgbStr(liveDNA.palette[0], 0.55);
    pctx.shadowBlur = 64;
    pctx.beginPath();
    pctx.roundRect(cx, cy, cSize, cSize, 32);
    pctx.fillStyle = '#000';
    pctx.fill();
    pctx.clip();
    pctx.shadowBlur = 0;
    pctx.drawImage(currentCoverImgObj, cx, cy, cSize, cSize);
    pctx.restore();

    // 5-color extracted palette strip with hex codes
    const palY = cy + cSize + 48;
    const chipW = 112, chipGap = 24;
    const palStartX = (W - (5 * chipW + 4 * chipGap)) * 0.5;
    pctx.font = '600 18px "Segoe UI", sans-serif';
    pctx.textAlign = 'center';
    for (let i = 0; i < 5; i++) {
      const col = liveDNA.palette[i];
      const x = palStartX + i * (chipW + chipGap);
      pctx.fillStyle = rgbStr(col, 1);
      pctx.beginPath();
      pctx.roundRect(x, palY, chipW, 24, 12);
      pctx.fill();
      pctx.fillStyle = 'rgba(255,255,255,0.68)';
      pctx.fillText(rgbToHex(col), x + chipW * 0.5, palY + 48);
    }

    // Track title & artist
    pctx.fillStyle = '#ffffff';
    pctx.font = '700 46px "Segoe UI", sans-serif';
    pctx.fillText(track.title.slice(0, 34), W * 0.5, palY + 116);
    pctx.fillStyle = rgbStr(liveDNA.highlight, 0.88);
    pctx.font = '500 28px "Segoe UI", sans-serif';
    const metaSub = track.artist + (estimatedBpm ? `  ·  ${Math.round(estimatedBpm)} BPM` : '');
    pctx.fillText(metaSub.slice(0, 48), W * 0.5, palY + 158);

    // Active lyric quote (if any)
    const activeLine =
      activeLyricIdx >= 0 && track.lyrics?.lines?.[activeLyricIdx]?.text
        ? `“${track.lyrics.lines[activeLyricIdx].text}”`
        : '';
    if (activeLine) {
      pctx.fillStyle = 'rgba(255,255,255,0.85)';
      pctx.font = 'italic 600 26px "Segoe UI", sans-serif';
      pctx.fillText(activeLine.slice(0, 56), W * 0.5, palY + 224);
    }

    // Frozen live waveform at bottom
    const wfY = H - 108;
    const wfW = 760;
    const wfX = (W - wfW) * 0.5;
    const wfGrad = pctx.createLinearGradient(wfX, 0, wfX + wfW, 0);
    wfGrad.addColorStop(0, rgbStr(liveDNA.palette[0], 0.9));
    wfGrad.addColorStop(0.5, rgbStr(liveDNA.palette[1], 0.95));
    wfGrad.addColorStop(1, rgbStr(liveDNA.palette[2], 0.9));
    pctx.fillStyle = wfGrad;
    const bars = 48;
    const bw = wfW / bars;
    for (let i = 0; i < bars; i++) {
      const m = Math.max(0.08, audio.smoothBands[i] || 0.12);
      const bh = m * 58;
      pctx.beginPath();
      pctx.roundRect(wfX + i * bw + 3, wfY - bh * 0.5, bw - 6, bh, 4);
      pctx.fill();
    }

    pctx.fillStyle = 'rgba(255,255,255,0.38)';
    pctx.font = '600 16px "Segoe UI", sans-serif';
    pctx.fillText('LUMINA  ·  LIVING MUSIC ATMOSPHERE', W * 0.5, H - 36);

    const a = document.createElement('a');
    const safeName = `${track.artist} - ${track.title}`.replace(/[\\/:*?"<>|]/g, '').trim();
    a.download = `${safeName || 'LUMINA-Poster'}.png`;
    a.href = pc.toDataURL('image/png');
    a.click();
    showToast('Póster artístico descargado');
  }

  function applyTrack(data) {
    const isNew = data.title !== track.title || data.artist !== track.artist;
    track = { ...track, ...data };
    syncTimelineAnchor(track, isNew);
    if (isNew) {
      beatTimes.length = 0;
      estimatedBpm = 0;
      currentRomanization = null;
      currentTranslation = null;
      bpmPill?.classList.add('hidden');
      aiPill?.classList.add('hidden');
      renderTrivia(track.trivia);
      if (track.motionCoverUrl) {
        applyMotionCover(track.motionCoverUrl, track.motionBackdropUrl);
      } else {
        applyMotionCover('', '');
      }
      if (track.aiScene) {
        applyAIScene(track.aiScene);
      } else {
        // Hard-reset ALL previous song effects immediately so nothing carries over!
        coverWeather.emitters = [];
        coverWeather.coverStyleInt = 0;
        coverWeather.parallaxDepth = 1.0;
        coverWeather.genesisBaseWorld = 3; // Clean expanded artwork backdrop while Gemini prepares new scene
        coverWeather.waterStrength = 0;
        coverWeather.emberStrength = 0;
        coverWeather.rainStrength = 0;
        coverWeather.starStrength = 0;
        coverWeather.snowStrength = 0;
        coverWeather.petalStrength = 0;
        coverWeather.lightningStrength = 0;
        coverWeather.sunbeamStrength = 0;
        coverWeather.lightningFlash = 0;
        coverWeather.liveEnv.water = 0;
        coverWeather.liveEnv.fire = 0;
        coverWeather.liveEnv.rain = 0;
        coverWeather.liveEnv.stars = 0;
        coverWeather.liveEnv.snow = 0;
        coverWeather.liveEnv.petals = 0;
        coverWeather.liveEnv.lightning = 0;
        coverWeather.liveEnv.sunbeams = 0;
        particles.length = 0;
        ripples.length = 0;
        coverFxCtx.clearRect(0, 0, coverFxW, coverFxH);
      }
    }

    if (!track.active || !track.title) {
      trackTitleEl.textContent = 'Esperando música en Spotify...';
      trackArtistEl.textContent = 'Reproduce cualquier canción para despertar el visualizador';
      trackAlbumEl.textContent = '';
      coverImg.classList.remove('loaded');
      return;
    }

    const titleChanged = trackTitleEl.textContent !== track.title;
    trackTitleEl.textContent = track.title;
    trackArtistEl.textContent = track.artist || 'Artista desconocido';
    trackAlbumEl.textContent = track.album || '';
    timeTotalEl.textContent = formatTime(track.durationMs);

    if (titleChanged && trackMetaEl) {
      trackMetaEl.classList.remove('entering');
      void trackMetaEl.offsetWidth;
      trackMetaEl.classList.add('entering');
    }

    if (track.cover) {
      applyCover(track.cover);
    } else {
      lastCoverData = '';
      coverImg.classList.remove('loaded');
    }

    if (data.lyrics !== undefined) {
      renderLyrics(data.lyrics);
    }
  }

  function renderLyrics(lyrics) {
    activeLyricIdx = -1;
    lyricNodes = [];
    lyricsList.innerHTML = '';

    if (lyrics === null) {
      lyricsBadgeEl.textContent = 'BUSCANDO LETRA...';
      lyricsList.innerHTML = '<p class="lyric-placeholder">Buscando letra sincronizada...</p>';
      return;
    }

    if (lyrics.instrumental) {
      lyricsBadgeEl.textContent = 'INSTRUMENTAL';
      lyricsList.innerHTML = '<p class="lyric-placeholder">♪ Pista instrumental — disfruta del arte visual ♪</p>';
      return;
    }

    if (!lyrics.lines || lyrics.lines.length === 0) {
      lyricsBadgeEl.textContent = 'SIN LETRA';
      lyricsList.innerHTML = '<p class="lyric-placeholder">No encontramos letra para esta canción.</p>';
      return;
    }

    lyricsBadgeEl.textContent = lyrics.synced ? 'LETRA SINCRONIZADA' : 'LETRA';
    const frag = document.createDocumentFragment();
    lyrics.lines.forEach((line, idx) => {
      const p = document.createElement('p');
      p.className = lyrics.synced ? 'lyric-line' : 'lyric-line plain-mode';
      p.textContent = line.text;
      frag.appendChild(p);
      lyricNodes.push(p);
    });
    lyricsList.appendChild(frag);
    lyricsViewport.scrollTop = 0;
    if (romanizeEnabled) loadRomanizationIfEnabled();
    if (translateEnabled) loadTranslationIfEnabled();
  }

  function getEstimatedPositionMs() {
    if (!track.active) return 0;
    let pos = syncBasePosMs;
    if (track.status === 'Playing') {
      pos += Math.max(0, performance.now() - syncBasePerfMs);
    }
    if (track.durationMs > 0) pos = Math.min(pos, track.durationMs);
    return pos;
  }

  function updateTimelineAndLyrics(now) {
    if (!track.active) return;
    const posMs = getEstimatedPositionMs();

    // Only touch DOM when visible text or bar actually changes
    const secStr = formatTime(posMs);
    if (secStr !== lastSecText) {
      lastSecText = secStr;
      timeCurrentEl.textContent = secStr;
    }
    if (now - lastProgressUpdateMs > 180) {
      lastProgressUpdateMs = now;
      const pct = track.durationMs > 0 ? clamp((posMs / track.durationMs) * 100, 0, 100) : 0;
      progressFillEl.style.width = `${pct.toFixed(1)}%`;
    }

    if (track.lyrics && track.lyrics.synced && track.lyrics.lines.length > 0) {
      // +280ms perceptual lead compensates for human reading + 220ms transition so lyrics land ON the vocal!
      const lyricPosMs = posMs + 280;
      const lines = track.lyrics.lines;
      let idx = -1;
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].timeMs <= lyricPosMs) idx = i;
        else break;
      }

      if (idx !== activeLyricIdx) {
        activeLyricIdx = idx;
        for (let i = 0; i < lyricNodes.length; i++) {
          const el = lyricNodes[i];
          el.classList.toggle('active', i === idx);
          el.classList.toggle('past', i < idx);
        }
        if (miniLyricEl) {
          const ph = romanizeEnabled && idx >= 0 && currentRomanization?.[idx];
          miniLyricEl.textContent = idx >= 0 && lines[idx] ? (ph || lines[idx].text) : '';
        }
        if (idx >= 0 && lyricNodes[idx]) {
          lyricNodes[idx].scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
    } else if (miniLyricEl) {
      miniLyricEl.textContent = '';
    }
  }

  // --- WebSocket Connection ---
  function connectWS() {
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${location.host}/ws`);

    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'init' || msg.type === 'track') {
          setAudioStatus(msg.audioConnected);
          applyTrack(msg.data);
        } else if (msg.type === 'timeline') {
          track = { ...track, ...msg.data };
          syncTimelineAnchor(track);
          if (msg.data.cover) applyCover(msg.data.cover);
        } else if (msg.type === 'cover') {
          track.cover = msg.cover;
          applyCover(msg.cover);
        } else if (msg.type === 'motionCover') {
          track.motionCoverUrl = msg.url || '';
          track.motionBackdropUrl = msg.backdropUrl || msg.url || '';
          track.motionIsCustom = Boolean(msg.isCustom);
          applyMotionCover(track.motionCoverUrl, track.motionBackdropUrl);
        } else if (msg.type === 'lyrics') {
          track.lyrics = msg.data;
          currentRomanization = null;
          currentTranslation = null;
          renderLyrics(msg.data);
        } else if (msg.type === 'trivia') {
          track.trivia = msg.data;
          renderTrivia(msg.data);
        } else if (msg.type === 'aiLoading') {
          setAILoading(Boolean(msg.loading));
        } else if (msg.type === 'aiError') {
          setAILoading(false);
          if (aiPill && aiSceneLabel && worldMode === 3) {
            aiSceneLabel.textContent = `⏳ ${msg.message || 'Reintentar IA'}`;
            aiPill.classList.remove('hidden');
            aiPill.style.cursor = 'pointer';
          }
        } else if (msg.type === 'aiScene') {
          track.aiScene = msg.data;
          if (aiPill) aiPill.style.cursor = '';
          applyAIScene(msg.data);
        } else if (msg.type === 'spotifyAuth') {
          applySpotifyAuthState(Boolean(msg.connected), msg.user || null);
          if (msg.connected) {
            showToast(`🎵 Spotify conectado${msg.user?.name ? ` (${msg.user.name})` : ''}`);
            if (libraryDrawer?.classList.contains('open')) loadLibraryTab(activeLibTab);
          }
        } else if (msg.type === 'audioStatus') {
          setAudioStatus(msg.connected);
        } else if (msg.type === 'audio' && !audio.usingBrowserAudio) {
          const d = msg.data;
          const rawEnergy = d.energy || 0;
          if (rawEnergy > 0.025) {
            rollingEnergy = lerp(rollingEnergy, rawEnergy, 0.012);
            const targetGain = clamp(0.36 / Math.max(0.14, rollingEnergy), 0.78, 1.75);
            autoGain = lerp(autoGain, targetGain, 0.03);
          }
          if (Array.isArray(d.b)) {
            for (let i = 0; i < NUM_BANDS && i < d.b.length; i++) {
              audio.bands[i] = (d.b[i] / 1000) * autoGain;
            }
          }
          audio.bass = (d.bass || 0) * autoGain;
          audio.lowMid = (d.lowMid || 0) * autoGain;
          audio.mid = (d.mid || 0) * autoGain;
          audio.high = (d.high || 0) * autoGain;
          audio.energy = rawEnergy * autoGain;
          audio.beat = (d.beat || 0) * clamp(autoGain, 0.9, 1.45);
        }
      } catch {}
    };

    ws.onclose = () => {
      setAudioStatus(false);
      setTimeout(connectWS, 1500);
    };
  }

  function setAudioStatus(connected) {
    if (audio.usingBrowserAudio) {
      audioDot.classList.add('online');
      audioLabel.textContent = 'Audio Web en vivo';
      btnBrowserAudio.classList.add('hidden');
      return;
    }
    if (connected) {
      audioDot.classList.add('online');
      audioLabel.textContent = 'Audio PC en vivo';
      btnBrowserAudio.classList.add('hidden');
    } else {
      audioDot.classList.remove('online');
      audioLabel.textContent = 'Esperando audio...';
      btnBrowserAudio.classList.remove('hidden');
    }
  }

  // Optional Browser Audio Fallback
  let webAnalyser = null;
  let webFreqBuf = null;
  btnBrowserAudio.addEventListener('click', async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ audio: true, video: true });
      const actx = new AudioContext();
      const src = actx.createMediaStreamSource(stream);
      webAnalyser = actx.createAnalyser();
      webAnalyser.fftSize = 1024;
      webAnalyser.smoothingTimeConstant = 0.72;
      src.connect(webAnalyser);
      webFreqBuf = new Uint8Array(webAnalyser.frequencyBinCount);
      audio.usingBrowserAudio = true;
      setAudioStatus(true);
    } catch {}
  });

  function pollBrowserAudio() {
    if (!audio.usingBrowserAudio || !webAnalyser) return;
    webAnalyser.getByteFrequencyData(webFreqBuf);
    let bass = 0, mid = 0, high = 0;
    for (let i = 0; i < NUM_BANDS; i++) {
      const bin = Math.min(webFreqBuf.length - 1, Math.floor(Math.pow(i / NUM_BANDS, 1.8) * 320) + 1);
      const v = (webFreqBuf[bin] / 255) * autoGain;
      audio.bands[i] = v;
      if (i < 8) bass += v;
      else if (i < 32) mid += v;
      else high += v;
    }
    audio.bass = bass / 8;
    audio.mid = mid / 24;
    audio.high = high / 16;
    audio.energy = (audio.bass + audio.mid + audio.high) / 3;
    audio.beat = audio.bass > 0.55 ? clamp((audio.bass - 0.45) * 2.2, 0, 1) : 0;
  }

  // --- Cached Layout & Adaptive Breakpoints (Wide / Portrait / Compact / Mini) ---
  function applyResponsiveLayoutClass(w, h) {
    let mode = 'layout-wide';
    if (h < 240) mode = 'layout-mini';
    else if (h > w * 1.08 && h >= 420) mode = 'layout-portrait';
    else if (w < 760) mode = 'layout-compact';

    if (!document.body.classList.contains(mode)) {
      document.body.classList.remove('layout-wide', 'layout-portrait', 'layout-compact', 'layout-mini');
      document.body.classList.add(mode);
    }
    isMiniLayout = mode === 'layout-mini';
  }

  function updateLayoutCache() {
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    applyResponsiveLayoutClass(viewW, viewH);

    canvas.width = viewW;
    canvas.height = viewH;
    horizonGradDirty = true;

    bgGL?.resize(viewW, viewH);

    // Low-res fluid mesh buffer (1/4 resolution -> ultra-smooth & near-zero GPU cost)
    meshCanvas.width = Math.max(160, (viewW * 0.25) | 0);
    meshCanvas.height = Math.max(90, (viewH * 0.25) | 0);

    const rect = coverAnchor.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      coverW = rect.width;
      coverH = rect.height;
      coverCX = rect.left + rect.width * 0.5;
      coverCY = rect.top + rect.height * 0.5;
      coverGL?.resize(coverW);
    }

    coverFxW = Math.max(96, (coverW * 0.5) | 0);
    coverFxH = Math.max(96, (coverH * 0.5) | 0);
    coverFxCanvas.width = coverFxW;
    coverFxCanvas.height = coverFxH;
  }

  window.addEventListener('resize', updateLayoutCache);
  updateLayoutCache();

  // --- Optimized Artwork-Driven Render Layers ---

  // Layer 1: Spatial Fluid Color Mesh (drawn to tiny 1/4-res canvas, blitted smoothly!)
  function drawSpatialFluidMesh(t) {
    const mw = meshCanvas.width;
    const mh = meshCanvas.height;
    meshCtx.clearRect(0, 0, mw, mh);
    meshCtx.globalCompositeOperation = 'lighter';

    const baseR = Math.max(mw, mh) * 0.48;
    const freqs = [audio.sBass, audio.sMid, audio.sLowMid, audio.sHigh, audio.sEnergy];
    const bx = [0.22, 0.78, 0.24, 0.76, 0.50];
    const by = [0.24, 0.26, 0.78, 0.74, 0.50];

    for (let i = 0; i < 5; i++) {
      const col = i < 4 ? liveDNA.quadrants[i] : liveDNA.palette[0];
      const f = freqs[i];
      const x = bx[i] * mw + Math.sin(t * (0.22 + i * 0.05) + i * 1.7) * mw * 0.09;
      const y = by[i] * mh + Math.cos(t * (0.19 + i * 0.04) + i * 2.1) * mh * 0.09;
      const r = baseR * (0.85 + f * 0.45 + audio.sBeat * 0.14);
      const alpha = 0.08 + f * 0.12 + liveDNA.saturation * 0.04;

      const grad = meshCtx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, rgbStr(col, alpha));
      grad.addColorStop(0.55, rgbStr(col, alpha * 0.3));
      grad.addColorStop(1, rgbStr(col, 0));
      meshCtx.fillStyle = grad;
      meshCtx.beginPath();
      meshCtx.arc(x, y, r, 0, Math.PI * 2);
      meshCtx.fill();
    }

    ctx.drawImage(meshCanvas, 0, 0, viewW, viewH);
  }

  // Layer 2: Volumetric Light Rays from the cover's REAL luminous edges
  function drawArtworkVolumetricRays(cx, cy, cw, t) {
    ctx.globalCompositeOperation = 'lighter';
    const maxLen = Math.max(viewW, viewH) * (0.4 + audio.sBass * 0.2);

    // 24 beams (every 3rd edge sample) — identical softness, 25% less work
    for (let i = 0; i < EDGE_SAMPLES; i += 3) {
      const strength = liveDNA.edgeStrength[i];
      if (strength < 0.24) continue;

      const mag = audio.smoothBands[edgeBandMap[i]] || 0;
      const angle = (i / EDGE_SAMPLES) * Math.PI * 2 + Math.sin(t * 0.35 + i) * 0.025 + (vinylMode ? vinylAngle : 0);
      const spread = 0.06 + mag * 0.04;
      const len = cw * 0.55 + maxLen * strength * (0.35 + mag * 0.8 + audio.sBeat * 0.24);
      const col = liveDNA.edgeColors[i];
      const beamAlpha = (0.036 + mag * 0.09 + audio.sBeat * 0.04) * strength;

      const grad = ctx.createRadialGradient(cx, cy, cw * 0.35, cx, cy, len);
      grad.addColorStop(0, rgbStr(col, beamAlpha));
      grad.addColorStop(0.55, rgbStr(col, beamAlpha * 0.32));
      grad.addColorStop(1, rgbStr(col, 0));

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(angle - spread) * len, cy + Math.sin(angle - spread) * len);
      ctx.lineTo(cx + Math.cos(angle + spread) * len, cy + Math.sin(angle + spread) * len);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Layer 3: Liquid Color-Matched Edge Aura (ZERO per-segment LinearGradient allocations!)
  function drawLiquidEdgeAura(cx, cy, cw, t) {
    const hw = cw * 0.5;
    const rotCos = vinylMode ? Math.cos(vinylAngle) : 1;
    const rotSin = vinylMode ? Math.sin(vinylAngle) : 0;

    for (let i = 0; i < EDGE_SAMPLES; i++) {
      let cos = edgeCos[i];
      let sin = edgeSin[i];
      if (vinylMode) {
        const rc = cos * rotCos - sin * rotSin;
        const rs = cos * rotSin + sin * rotCos;
        cos = rc;
        sin = rs;
      }

      const bIdx = edgeBandMap[i];
      const mag = (audio.smoothBands[bIdx] + audio.smoothBands[(bIdx + 1) % NUM_BANDS]) * 0.5;
      const angle = (i / EDGE_SAMPLES) * Math.PI * 2;
      const organicWave =
        Math.sin(angle * 3 + t * 1.9) * (4.5 + audio.sMid * 13) +
        Math.cos(angle * 5 - t * 2.4) * (2.5 + audio.sHigh * 9);

      const baseR = vinylMode ? hw + 8 : edgeSquareScale[i] * hw + 8;
      const dist = baseR + Math.pow(mag, 1.15) * (44 + liveDNA.contrast * 32) + organicWave;
      const dist2 = baseR + 12 + Math.pow(mag, 1.05) * (62 + liveDNA.contrast * 36) - organicWave * 0.65;

      auraX[i] = cx + cos * dist;
      auraY[i] = cy + sin * dist;
      auraX2[i] = cx + cos * dist2;
      auraY2[i] = cy + sin * dist2;
      auraBX[i] = cx + cos * (baseR - 4);
      auraBY[i] = cy + sin * (baseR - 4);
      auraMag[i] = mag;
    }

    ctx.globalCompositeOperation = 'lighter';

    // Soft translucent color-bleed petals
    for (let i = 0; i < EDGE_SAMPLES; i++) {
      const next = (i + 1) % EDGE_SAMPLES;
      const col = liveDNA.edgeColors[i];
      const m = auraMag[i];
      ctx.fillStyle = rgbStr(col, 0.14 + m * 0.22);
      ctx.beginPath();
      ctx.moveTo(auraBX[i], auraBY[i]);
      ctx.lineTo(auraBX[next], auraBY[next]);
      ctx.lineTo(auraX[next], auraY[next]);
      ctx.lineTo(auraX[i], auraY[i]);
      ctx.closePath();
      ctx.fill();
    }

    // Luminous colored crest spline + delicate secondary harmonic filament
    ctx.lineCap = 'round';
    for (let i = 0; i < EDGE_SAMPLES; i++) {
      const next = (i + 1) % EDGE_SAMPLES;
      const m = auraMag[i];
      const col = liveDNA.edgeColors[i];
      ctx.strokeStyle = rgbStr(col, 0.34 + m * 0.56);
      ctx.lineWidth = 1.5 + m * 2.6;
      ctx.beginPath();
      ctx.moveTo(auraX[i], auraY[i]);
      ctx.lineTo(auraX[next], auraY[next]);
      ctx.stroke();

      ctx.strokeStyle = rgbStr(col, 0.12 + m * 0.26);
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(auraX2[i], auraY2[i]);
      ctx.lineTo(auraX2[next], auraY2[next]);
      ctx.stroke();
    }
  }

  // Layer 4: Multi-color Beat Ripples (24 arcs per ripple instead of 48)
  function drawColorMatchedRipples(dt) {
    if (ripples.length === 0) return;
    ctx.globalCompositeOperation = 'lighter';

    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += dt * (210 + audio.sBass * 280);
      rp.alpha *= Math.pow(0.24, dt);
      if (rp.alpha < 0.014 || rp.r > rp.maxR) {
        ripples.splice(i, 1);
        continue;
      }

      const segs = 24;
      const stepAng = (Math.PI * 2) / segs;
      ctx.lineWidth = 1.8 + rp.alpha * 3.2;
      for (let s = 0; s < segs; s++) {
        const a0 = s * stepAng;
        const edgeIdx = (s * 3) % EDGE_SAMPLES;
        ctx.strokeStyle = rgbStr(liveDNA.edgeColors[edgeIdx], rp.alpha * 0.8);
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, a0, a0 + stepAng * 1.08);
        ctx.stroke();
      }
    }
  }

  // Layer 5: In-Cover Living Detail Shimmer (NEVER draws invasive overlays in Génesis or over official motion videos!)
  function drawInCoverDetailShimmer(t, dt) {
    // Keep the album cover 100% pristine & crisp when using official Apple Music motion video OR ✨ Génesis!
    if (worldMode === 3 || (activeMotionUrl && coverVideo && coverVideo.classList.contains('active'))) {
      if (coverFxDirty) {
        coverFxCtx.clearRect(0, 0, coverFxW, coverFxH);
        coverFxDirty = false;
      }
      return;
    }

    coverFxCtx.clearRect(0, 0, coverFxW, coverFxH);
    coverFxDirty = true;

    if (!liveDNA.hotspots || liveDNA.hotspots.length === 0) return;
    coverFxCtx.globalCompositeOperation = 'lighter';

    // 1. Twinkling detail hotspots inside the cover
    for (let i = 0; i < liveDNA.hotspots.length; i++) {
      const hs = liveDNA.hotspots[i];
      const bandVal = audio.smoothBands[(i * 3) % NUM_BANDS] || 0;
      const pulse = Math.pow(bandVal, 1.35) * (0.45 + hs.salience * 0.45);
      const twinkle = 0.5 + 0.5 * Math.sin(t * (2.4 + (i % 5) * 0.6) + hs.phase);
      const alpha = clamp((pulse * 0.62 + audio.sBeat * 0.22) * twinkle, 0, 0.68);
      if (alpha < 0.04) continue;

      const x = hs.nx * coverFxW;
      const y = hs.ny * coverFxH;
      const r = (7 + hs.lum * 14) * (0.8 + pulse * 0.9);

      const grad = coverFxCtx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, rgbStr(liveDNA.highlight, alpha));
      grad.addColorStop(0.45, rgbStr(hs.color, alpha * 0.5));
      grad.addColorStop(1, rgbStr(hs.color, 0));

      coverFxCtx.fillStyle = grad;
      coverFxCtx.beginPath();
      coverFxCtx.arc(x, y, r, 0, Math.PI * 2);
      coverFxCtx.fill();
    }

    // 2. Semantic Rain streaks (automatically appears on moody/cool/rainy covers!)
    if (coverWeather.rainStrength > 0.08) {
      const rs = coverWeather.rainStrength;
      const speedMult = 1 + audio.sEnergy * 1.4;
      coverFxCtx.strokeStyle = rgbStr(liveDNA.highlight, 0.24 * rs + audio.sHigh * 0.16);
      coverFxCtx.lineWidth = 1.0;
      coverFxCtx.beginPath();
      for (let i = 0; i < coverWeather.drops.length; i++) {
        const d = coverWeather.drops[i];
        d.y += dt * d.speed * speedMult;
        d.x -= dt * 0.06;
        if (d.y > 1.1) { d.y = -0.1; d.x = Math.random(); }
        if (d.x < -0.05) d.x = 1.05;
        const x0 = d.x * coverFxW;
        const y0 = d.y * coverFxH;
        coverFxCtx.moveTo(x0, y0);
        coverFxCtx.lineTo(x0 + 2, y0 - d.len * coverFxH);
      }
      coverFxCtx.stroke();
    }

    // 3. Semantic Rising Embers directly from detected fire/neon pixels!
    if (coverWeather.emberStrength > 0.08 && coverWeather.embers.length > 0) {
      for (let i = 0; i < coverWeather.embers.length; i++) {
        const e = coverWeather.embers[i];
        e.life += dt * e.speed * (1 + audio.sBass * 1.8);
        if (e.life >= 1) {
          e.life = 0;
          e.x = e.bx;
          e.y = e.by;
        }
        const fade = Math.sin(e.life * Math.PI) * coverWeather.emberStrength;
        const px = (e.bx + Math.sin(t * 4 + i) * 0.025) * coverFxW;
        const py = (e.by - e.life * 0.28) * coverFxH;
        coverFxCtx.fillStyle = `rgba(${e.r},${e.g},${e.b},${(fade * 0.85).toFixed(3)})`;
        coverFxCtx.beginPath();
        coverFxCtx.arc(px, py, 1.2 + audio.sBeat * 1.6, 0, Math.PI * 2);
        coverFxCtx.fill();
      }
    }
  }

  // Layer 5b: Silky Horizon Soundwave Ribbon (5-color extracted artwork gradient along the bottom!)
  function drawHorizonRibbon(t) {
    if (horizonGradDirty || !horizonGrad) {
      horizonGrad = ctx.createLinearGradient(0, 0, viewW, 0);
      horizonGrad.addColorStop(0.0, rgbStr(liveDNA.palette[0], 0));
      horizonGrad.addColorStop(0.18, rgbStr(liveDNA.palette[0], 0.55));
      horizonGrad.addColorStop(0.5, rgbStr(liveDNA.palette[1], 0.65));
      horizonGrad.addColorStop(0.82, rgbStr(liveDNA.palette[2], 0.55));
      horizonGrad.addColorStop(1.0, rgbStr(liveDNA.palette[2], 0));
      horizonGradDirty = false;
    }

    const baseY = viewH - 18;
    const pts = 48;
    const stepX = viewW / (pts - 1);

    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = horizonGrad;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    for (let i = 0; i < pts; i++) {
      // Mirror spectrum symmetrically from center outward
      const norm = Math.abs((i / (pts - 1)) * 2 - 1);
      const bandIdx = Math.min(NUM_BANDS - 1, (norm * (NUM_BANDS - 6)) | 0);
      const envelope = Math.sin((i / (pts - 1)) * Math.PI);
      const mag = audio.smoothBands[bandIdx] || 0;
      const wave = Math.sin(i * 0.35 + t * 3.0) * 3 * audio.sMid;
      const y = baseY - (mag * 46 + wave) * envelope;
      const x = i * stepX;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Soft glowing veil beneath the wave
    ctx.lineTo(viewW, viewH + 4);
    ctx.lineTo(0, viewH + 4);
    ctx.closePath();
    ctx.globalAlpha = 0.14 + audio.sEnergy * 0.14;
    ctx.fillStyle = horizonGrad;
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // --- Main Render Loop (Locked 60 FPS) ---
  let lastFrameTime = performance.now();

  function render(now) {
    requestAnimationFrame(render);
    if (document.hidden) {
      lastFrameTime = now;
      return;
    }
    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;
    const t = now * 0.001;

    pollBrowserAudio();
    stepDNAInterpolation(dt, now);

    const idlePulse = track.status === 'Playing' ? 0 : (Math.sin(t * 1.3) * 0.5 + 0.5) * 0.05;
    for (let i = 0; i < NUM_BANDS; i++) {
      const target = Math.max(audio.bands[i], idlePulse);
      audio.smoothBands[i] = lerp(audio.smoothBands[i], target, target > audio.smoothBands[i] ? 0.42 : 0.16);
    }
    audio.sBass = lerp(audio.sBass, Math.max(audio.bass, idlePulse), 0.24);
    audio.sLowMid = lerp(audio.sLowMid, Math.max(audio.lowMid, idlePulse), 0.22);
    audio.sMid = lerp(audio.sMid, Math.max(audio.mid, idlePulse), 0.22);
    audio.sHigh = lerp(audio.sHigh, Math.max(audio.high, idlePulse), 0.25);
    audio.sEnergy = lerp(audio.sEnergy, Math.max(audio.energy, idlePulse), 0.2);
    audio.sBeat = lerp(audio.sBeat, audio.beat, audio.beat > audio.sBeat ? 0.55 : 0.14);

    // Beat onset -> spawn color-matched ripple + artwork-sourced particles + live BPM tracking
    if (audio.beat > 0.42 && prevBeatTrigger <= 0.42) {
      if (lastBeatStamp > 0) {
        const interval = now - lastBeatStamp;
        if (interval > 260 && interval < 1100) {
          beatTimes.push(interval);
          if (beatTimes.length > 10) beatTimes.shift();
          if (beatTimes.length >= 4) {
            const sorted = beatTimes.slice().sort((a, b) => a - b);
            const median = sorted[sorted.length >> 1];
            let bpm = 60000 / median;
            while (bpm < 72) bpm *= 2;
            while (bpm > 175) bpm *= 0.5;
            estimatedBpm = estimatedBpm ? lerp(estimatedBpm, bpm, 0.25) : bpm;
            if (bpmLabel && bpmPill) {
              bpmLabel.textContent = `${Math.round(estimatedBpm)} BPM`;
              bpmPill.classList.remove('hidden');
            }
            if (sessionHistory[0] && sessionHistory[0].title === track.title) {
              sessionHistory[0].bpm = Math.round(estimatedBpm);
            }
          }
        }
      }
      lastBeatStamp = now;

      if (ripples.length < 4) {
        ripples.push({
          x: coverCX,
          y: coverCY,
          r: coverW * 0.5,
          maxR: Math.max(viewW, viewH) * 0.54,
          alpha: 0.4 + audio.beat * 0.32,
        });
      }
      const burstCount = Math.round(4 + liveDNA.contrast * 6);
      for (let k = 0; k < burstCount && particles.length < 64; k++) spawnArtworkParticle(true);
    }
    prevBeatTrigger = audio.beat;

    // Cover pure musical breathing (zero mouse tilt!)
    const scale = 1 + audio.sBass * 0.055 + audio.sBeat * 0.036;
    coverTilt.style.transform = `scale3d(${scale.toFixed(4)},${scale.toFixed(4)},1)`;

    if (vinylMode && track.status === 'Playing') {
      vinylAngle += dt * (0.42 + audio.sEnergy * 0.35);
      coverFrame.style.transform = `rotate(${(vinylAngle * 57.2958).toFixed(2)}deg)`;
    } else if (!vinylMode && vinylAngle !== 0) {
      vinylAngle = 0;
      coverFrame.style.transform = 'rotate(0deg)';
    }

    const auraScale = 1 + audio.sBass * 0.3 + audio.sBeat * 0.16;
    coverAura.style.transform = `scale3d(${auraScale.toFixed(3)},${auraScale.toFixed(3)},1)`;
    coverAura.style.opacity = clamp(0.35 + audio.sEnergy * 0.5, 0.28, 0.88).toFixed(3);

    // Specular sheen & chroma split ONLY outside ✨ Génesis mode (keeps Génesis 100% pure AI-directed!)
    if (worldMode !== 3 && audio.sBeat > 0.2) {
      const shift = -60 + (1 - audio.sBeat) * 140;
      coverSheen.style.transform = `translate3d(${shift.toFixed(1)}%,0,0) rotate(8deg)`;
      coverSheen.style.opacity = clamp(audio.sBeat * 0.65, 0, 0.62).toFixed(3);
    } else if (coverSheen.style.opacity !== '0') {
      coverSheen.style.opacity = '0';
    }

    const chromaAmt = worldMode === 3 ? 0 : (3 + liveDNA.colorDiversity * 9 * liveDNA.saturation) * audio.sBeat;
    if (chromaAmt > 1.4) {
      const ca = clamp(audio.sBeat * 0.38, 0, 0.42).toFixed(3);
      coverChromaR.style.opacity = ca;
      coverChromaB.style.opacity = ca;
      coverChromaR.style.transform = `translate3d(${-chromaAmt.toFixed(1)}px,${(-chromaAmt * 0.25).toFixed(1)}px,0)`;
      coverChromaB.style.transform = `translate3d(${chromaAmt.toFixed(1)}px,${(chromaAmt * 0.25).toFixed(1)}px,0)`;
    } else if (coverChromaR.style.opacity !== '0') {
      coverChromaR.style.opacity = '0';
      coverChromaB.style.opacity = '0';
    }

    // Pre-blurred backdrop drift OR living animated cover backdrop breathing to bass!
    const activeLayer = activeBackdropSlot === 1 ? backdropB : backdropA;
    const bgScale = 1.14 + audio.sBass * 0.09 + audio.sBeat * 0.03;
    const bgX = Math.sin(t * 0.17) * 20;
    const bgY = Math.cos(t * 0.14) * 16;
    const bgTransform = `translate3d(${bgX.toFixed(1)}px,${bgY.toFixed(1)}px,0) scale(${bgScale.toFixed(4)})`;
    activeLayer.style.transform = bgTransform;
    if (activeMotionUrl && backdropVideo && backdropVideo.classList.contains('active')) {
      backdropVideo.style.transform = bgTransform;
    }

    // Decay GPU drop pixel-shard explosion smoothly back into sharp artwork
    if (dropIntensity > 0.005) {
      dropIntensity *= Math.pow(0.018, dt);
      if (dropIntensity < 0.005) dropIntensity = 0;
    }

    // Smoothly morph fullscreen semantic environment strengths between songs
    const envRate = Math.min(1, dt * 2.0);
    coverWeather.liveEnv.water     = lerp(coverWeather.liveEnv.water,     coverWeather.waterStrength,     envRate);
    coverWeather.liveEnv.fire      = lerp(coverWeather.liveEnv.fire,      coverWeather.emberStrength,     envRate);
    coverWeather.liveEnv.rain      = lerp(coverWeather.liveEnv.rain,      coverWeather.rainStrength,      envRate);
    coverWeather.liveEnv.stars     = lerp(coverWeather.liveEnv.stars,     coverWeather.starStrength,      envRate);
    coverWeather.liveEnv.snow      = lerp(coverWeather.liveEnv.snow,      coverWeather.snowStrength,      envRate);
    coverWeather.liveEnv.petals    = lerp(coverWeather.liveEnv.petals,    coverWeather.petalStrength,     envRate);
    coverWeather.liveEnv.lightning = lerp(coverWeather.liveEnv.lightning, coverWeather.lightningStrength, envRate);
    coverWeather.liveEnv.sunbeams  = lerp(coverWeather.liveEnv.sunbeams,  coverWeather.sunbeamStrength,   envRate);

    if (coverWeather.liveEnv.lightning > 0.15 && audio.beat > 0.62 && (now - coverWeather.lastLightningTime) > 2200) {
      coverWeather.lightningFlash = clamp(0.45 + coverWeather.liveEnv.lightning * 0.45, 0, 0.85);
      coverWeather.lastLightningTime = now;
    }
    if (coverWeather.lightningFlash > 0.01) {
      coverWeather.lightningFlash *= Math.pow(0.008, dt);
    }

    // --- WebGL World & 3D Cover Rendering (GPU accelerated!) ---
    // In ✨ Génesis, WebGL runs the exact intelligent backdrop Gemini chose (expand_dream, cinematic_horizon, kaleido_silk, void_spotlight, nebula_warp, fluid_ink)!
    const effectiveGLMode = worldMode === 3 ? (coverWeather.genesisBaseWorld || 3) : worldMode;
    if (effectiveGLMode > 0 && bgGL && bgGL.ok) {
      bgGL.render(
        dt, t, effectiveGLMode, audio, liveDNA,
        coverCX / Math.max(1, viewW),
        coverCY / Math.max(1, viewH),
        estimatedBpm,
        coverWeather.liveEnv
      );
    }
    const motionVideoShowing = Boolean(activeMotionUrl && coverVideo && coverVideo.classList.contains('active'));
    if (relief3dEnabled && !motionVideoShowing && coverGL && coverGL.ok && coverGL.hasTex) {
      const styleInt = worldMode === 3 ? coverWeather.coverStyleInt : 0;
      const pDepth = worldMode === 3 ? coverWeather.parallaxDepth : 1.0;
      coverGL.render(t, audio, dropIntensity, true, liveDNA.highlight, liveDNA.palette[0], styleInt, pDepth);
    }

    // --- Fullscreen Canvas Compositing ---
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, viewW, viewH);

    // 1. Spatial fluid mesh ONLY in Classic mode (avoids double-rendering over WebGL!)
    if (worldMode === 0) {
      drawSpatialFluidMesh(t);
    }

    // 2. Default cover rays, ripples, liquid aura & particles ONLY outside ✨ Génesis mode!
    // In ✨ Génesis mode, the cover stays razor-clean so ONLY Gemini's bespoke art direction shines!
    const isMini = isMiniLayout;
    const isGenesis = worldMode === 3;
    if (!isMini && !isGenesis) {
      drawArtworkVolumetricRays(coverCX, coverCY, coverW * scale, t);
      // 3. Multi-color beat ripples
      drawColorMatchedRipples(dt);
      // 4. Liquid edge-matched aura
      drawLiquidEdgeAura(coverCX, coverCY, coverW * scale, t);
    }

    // 5. Artwork-sourced particles (skipped in Génesis so only Gemini's world renders)
    if (!isGenesis) {
      if (particles.length < 54 && Math.random() < 0.34 + audio.sHigh * 0.5) {
        spawnArtworkParticle(false);
      }

      ctx.globalCompositeOperation = 'lighter';
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        const prog = p.life / p.maxLife;
        const fade = Math.sin(prog * Math.PI);
        const speedMult = 1 + audio.sBass * 1.4 + audio.sHigh * 1.1;

        const curl = Math.sin(t * 1.4 + p.phase + prog * 4) * 0.45 * p.curlDir;
        p.x += (p.vx + curl) * speedMult;
        p.y += (p.vy + p.buoyancy * 0.25) * speedMult;
        p.vx *= 0.992;
        p.vy *= 0.992;

        if (p.soft) {
          const r = p.size * (0.85 + audio.sMid * 0.42);
          ctx.fillStyle = `rgba(${p.r},${p.g},${p.b},${(fade * 0.08).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(${p.r},${p.g},${p.b},${(fade * 0.16).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r * 0.48, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const r = p.size * (0.75 + audio.sBeat * 0.65);
          ctx.fillStyle = `rgba(${p.r},${p.g},${p.b},${(fade * (0.55 + audio.sHigh * 0.4)).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 6. Fullscreen Semantic Atmosphere Overlay (Parallax Rain & Rising Fire Embers across whole screen!)
    if (!isMini) {
      const envRain = coverWeather.liveEnv.rain;
      if (envRain > 0.06) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = rgbStr(liveDNA.highlight, 0.16 * envRain + audio.sHigh * 0.12);
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        const rSpeed = (0.55 + audio.sEnergy * 0.75) * dt;
        for (let i = 0; i < coverWeather.bgRain.length; i++) {
          const d = coverWeather.bgRain[i];
          d.y += rSpeed * d.z;
          d.x -= rSpeed * 0.09 * d.z;
          if (d.y > 1.05) { d.y = -0.06; d.x = Math.random(); }
          if (d.x < -0.05) d.x = 1.05;
          const rx = d.x * viewW;
          const ry = d.y * viewH;
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx + 3 * d.z, ry - d.len * d.z);
        }
        ctx.stroke();
      }

      const envFire = coverWeather.liveEnv.fire;
      if (envFire > 0.06) {
        ctx.globalCompositeOperation = 'lighter';
        const fSpeed = (1 + audio.sBass * 1.9) * dt;
        for (let i = 0; i < coverWeather.bgEmbers.length; i++) {
          const e = coverWeather.bgEmbers[i];
          e.y -= e.speed * fSpeed;
          if (e.y < -0.05) { e.y = 1.04; e.x = Math.random(); }
          const ex = (e.x + Math.sin(t * 2.2 + e.phase) * 0.018) * viewW;
          const ey = e.y * viewH;
          const alpha = Math.sin(clamp(1 - e.y, 0, 1) * Math.PI) * envFire * (0.55 + audio.sBeat * 0.45);
          ctx.fillStyle = rgbStr(i % 2 === 0 ? liveDNA.palette[0] : liveDNA.palette[3], alpha);
          ctx.beginPath();
          ctx.arc(ex, ey, e.size * (0.75 + audio.sBeat * 0.6), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Snowflakes (winter / cold scenes)
      const envSnow = coverWeather.liveEnv.snow;
      if (envSnow > 0.06) {
        ctx.globalCompositeOperation = 'lighter';
        const sSpeed = (0.06 + audio.sMid * 0.07) * dt;
        for (let i = 0; i < coverWeather.bgSnow.length; i++) {
          const s = coverWeather.bgSnow[i];
          s.y += sSpeed * s.z;
          s.x += Math.sin(t * 0.9 + s.phase) * 0.015 * dt;
          if (s.y > 1.05) { s.y = -0.04; s.x = Math.random(); }
          ctx.fillStyle = `rgba(240,248,255,${(0.45 * envSnow * s.z).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(s.x * viewW, s.y * viewH, 1.8 * s.z + audio.sHigh * 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Floating Botanical Petals (nature / floral / romantic scenes)
      const envPetals = coverWeather.liveEnv.petals;
      if (envPetals > 0.06) {
        ctx.globalCompositeOperation = 'lighter';
        const pSpeed = (1 + audio.sMid * 1.1) * dt;
        for (let i = 0; i < coverWeather.bgPetals.length; i++) {
          const p = coverWeather.bgPetals[i];
          p.x += p.vx * pSpeed;
          p.y += p.vy * pSpeed;
          p.rot += p.spin * dt;
          if (p.y > 1.08 || p.x > 1.08) { p.y = -0.06; p.x = Math.random() * 0.8; }
          ctx.save();
          ctx.translate(p.x * viewW, p.y * viewH);
          ctx.rotate(p.rot);
          ctx.fillStyle = rgbStr(i % 2 === 0 ? liveDNA.palette[0] : liveDNA.highlight, 0.45 * envPetals);
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.48, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Golden Volumetric Sunbeams (sunrise / sunset / warm daylight scenes)
      const envSun = coverWeather.liveEnv.sunbeams;
      if (envSun > 0.06) {
        ctx.globalCompositeOperation = 'lighter';
        const sx = viewW * 0.85, sy = -viewH * 0.1;
        const len = Math.max(viewW, viewH) * 1.25;
        for (let i = 0; i < 4; i++) {
          const ang = 2.05 + i * 0.22 + Math.sin(t * 0.3 + i) * 0.04;
          const grad = ctx.createRadialGradient(sx, sy, 20, sx, sy, len);
          grad.addColorStop(0, rgbStr(liveDNA.highlight, (0.09 + audio.sBass * 0.08) * envSun));
          grad.addColorStop(1, rgbStr(liveDNA.palette[0], 0));
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + Math.cos(ang - 0.06) * len, sy + Math.sin(ang - 0.06) * len);
          ctx.lineTo(sx + Math.cos(ang + 0.06) * len, sy + Math.sin(ang + 0.06) * len);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Dramatic Storm Lightning Flash on heavy bass drops
      if (coverWeather.lightningFlash > 0.02) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = rgbStr(liveDNA.highlight, coverWeather.lightningFlash * 0.28);
        ctx.fillRect(0, 0, viewW, viewH);
      }

      // --- ✨ GÉNESIS DECLARATIVE STUDIO VFX BLUEPRINT RENDERER (0% crash rate, 60 FPS!) ---
      if (worldMode === 3 && coverWeather.emitters.length > 0) {
        const cLeft = coverCX - (coverW * scale) * 0.5;
        const cTop = coverCY - (coverH * scale) * 0.5;
        const cwNow = coverW * scale;
        const chNow = coverH * scale;

        for (let idx = 0; idx < coverWeather.emitters.length; idx++) {
          const em = coverWeather.emitters[idx];
          const nx = clamp(Number(em.nx ?? 0.5), 0, 1);
          const ny = clamp(Number(em.ny ?? 0.5), 0, 1);
          const isCoverAnchor = em.anchor === 'cover';
          const ex = isCoverAnchor ? cLeft + nx * cwNow : nx * viewW;
          const ey = isCoverAnchor ? cTop + ny * chNow : ny * viewH;
          const ang = (Number(em.angleDeg ?? -45) * Math.PI) / 180;
          const sc = clamp(Number(em.scale ?? 1.0), 0.5, 1.8);
          const baseInt = clamp(Number(em.intensity ?? 0.75), 0.1, 1.0);
          const col = liveDNA.palette[clamp(Number(em.colorIdx ?? 0) | 0, 0, 4)] || liveDNA.highlight;
          const col2 = liveDNA.palette[(clamp(Number(em.colorIdx ?? 0) | 0, 0, 4) + 1) % 5] || liveDNA.highlight;

          // Musical reactivity envelope
          let react = 1.0;
          if (em.reactTo === 'bass') react = 0.55 + audio.sBass * 1.1;
          else if (em.reactTo === 'mid') react = 0.55 + audio.sMid * 1.1;
          else if (em.reactTo === 'high') react = 0.5 + audio.sHigh * 1.2;
          else if (em.reactTo === 'beat') react = 0.35 + audio.sBeat * 1.4;
          else if (em.reactTo === 'periodic') {
            // Dramatic cinematic swell every ~4.5s OR on heavy beats!
            const wave = Math.pow(Math.max(0, Math.sin(t * 1.35 + idx * 1.7)), 3.0);
            react = Math.max(wave * 1.25, audio.sBeat > 0.52 ? audio.sBeat * 1.35 : 0.12);
          }

          const inten = clamp(baseInt * react, 0, 1.3);
          const typ = em.type;

          if (typ === 'fireJet') {
            bgVfx.fireJet(ex, ey, ang, (140 + audio.sBass * 90) * sc, 0.42, inten, liveDNA.highlight, col);
          } else if (typ === 'smokePlume') {
            bgVfx.smokePlume(ex, ey, ang, 260 * sc, 54 * sc, inten * 0.7, col);
          } else if (typ === 'godRay') {
            bgVfx.godRay(ex, ey, ang + Math.sin(t * 0.35 + idx) * 0.08, Math.max(viewW, viewH) * 0.9 * sc, 0.14 * sc, col, inten * 0.28);
          } else if (typ === 'flare') {
            bgVfx.flare(ex, ey, 58 * sc, col, inten * 0.55, true);
          } else if (typ === 'lightning') {
            if (inten > 0.55) {
              const lx2 = ex + Math.cos(ang) * 260 * sc;
              const ly2 = ey + Math.sin(ang) * 260 * sc;
              bgVfx.lightning(ex, ey, lx2, ly2, liveDNA.highlight, inten * 0.85, 26);
            }
          } else if (typ === 'waterSurface') {
            bgVfx.waterSurface(viewH * 0.62, viewH * 0.38, col, inten * 0.65);
          } else if (typ === 'rain') {
            bgVfx.rain(inten * 0.8, -0.14, liveDNA.highlight);
          } else if (typ === 'snow') {
            ctx.globalCompositeOperation = 'lighter';
            const sSpd = (0.055 + audio.sMid * 0.06) * dt;
            for (let i = 0; i < coverWeather.bgSnow.length; i++) {
              const s = coverWeather.bgSnow[i];
              s.y += sSpd * s.z;
              s.x += Math.sin(t * 0.85 + s.phase) * 0.014 * dt;
              if (s.y > 1.05) { s.y = -0.04; s.x = Math.random(); }
              ctx.fillStyle = `rgba(240,248,255,${(0.42 * inten * s.z).toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(s.x * viewW, s.y * viewH, (1.6 * s.z + audio.sHigh) * sc, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (typ === 'petals') {
            ctx.globalCompositeOperation = 'lighter';
            const pSpd = (1 + audio.sMid) * dt;
            for (let i = 0; i < coverWeather.bgPetals.length; i++) {
              const p = coverWeather.bgPetals[i];
              p.x += p.vx * pSpd;
              p.y += p.vy * pSpd;
              p.rot += p.spin * dt;
              if (p.y > 1.08 || p.x > 1.08) { p.y = -0.06; p.x = Math.random() * 0.8; }
              ctx.save();
              ctx.translate(p.x * viewW, p.y * viewH);
              ctx.rotate(p.rot);
              ctx.fillStyle = rgbStr(i % 2 === 0 ? col : liveDNA.highlight, 0.42 * inten);
              ctx.beginPath();
              ctx.ellipse(0, 0, p.size * sc, p.size * 0.46 * sc, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
          } else if (typ === 'embers') {
            ctx.globalCompositeOperation = 'lighter';
            const fSpd = (1 + audio.sBass * 1.8) * dt;
            for (let i = 0; i < coverWeather.bgEmbers.length; i++) {
              const e = coverWeather.bgEmbers[i];
              e.y -= e.speed * fSpd;
              if (e.y < -0.05) { e.y = 1.04; e.x = Math.random(); }
              const px = (e.x + Math.sin(t * 2.1 + e.phase) * 0.018) * viewW;
              const py = e.y * viewH;
              const a = Math.sin(clamp(1 - e.y, 0, 1) * Math.PI) * inten * 0.65;
              ctx.fillStyle = rgbStr(i % 2 === 0 ? col : col2, a);
              ctx.beginPath();
              ctx.arc(px, py, e.size * sc * (0.7 + audio.sBeat * 0.5), 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (typ === 'butterflies') {
            ctx.globalCompositeOperation = 'lighter';
            for (let i = 0; i < coverWeather.butterflies.length; i++) {
              const b = coverWeather.butterflies[i];
              b.x += b.speed * (1 + audio.sMid * 0.8) * dt;
              b.y += Math.sin(t * 2.0 + b.phase) * 0.045 * dt;
              if (b.x > 1.08) { b.x = -0.08; b.y = 0.12 + Math.random() * 0.76; }
              const flap = 0.28 + 0.72 * Math.abs(Math.sin(t * (7 + audio.sMid * 5) + b.phase));
              const bx = b.x * viewW, by = b.y * viewH;
              const bsz = 11 * b.scale * sc;
              ctx.save();
              ctx.translate(bx, by);
              ctx.rotate(Math.sin(t * 1.6 + b.phase) * 0.25);
              ctx.scale(flap, 1);
              ctx.fillStyle = rgbStr(i % 2 === 0 ? col : liveDNA.highlight, 0.48 * inten);
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.bezierCurveTo(-bsz, -bsz * 1.1, -bsz * 1.5, bsz * 0.2, -bsz * 0.2, bsz * 0.4);
              ctx.bezierCurveTo(-bsz * 1.1, bsz * 0.9, -bsz * 0.4, bsz * 1.3, 0, bsz * 0.4);
              ctx.bezierCurveTo(bsz * 0.4, bsz * 1.3, bsz * 1.1, bsz * 0.9, bsz * 0.2, bsz * 0.4);
              ctx.bezierCurveTo(bsz * 1.5, bsz * 0.2, bsz, -bsz * 1.1, 0, 0);
              ctx.fill();
              ctx.restore();
            }
          } else if (typ === 'aurora') {
            ctx.globalCompositeOperation = 'lighter';
            for (let r = 0; r < 3; r++) {
              ctx.beginPath();
              const baseY = viewH * (0.22 + r * 0.16);
              const amp = (32 + audio.sMid * 80) * sc;
              ctx.moveTo(0, baseY);
              for (let x = 0; x <= viewW; x += 48) {
                ctx.lineTo(x, baseY + Math.sin(x * 0.0032 + t * (0.55 + r * 0.18) + r * 2) * amp);
              }
              ctx.strokeStyle = rgbStr(r % 2 === 0 ? col : col2, 0.14 * inten);
              ctx.lineWidth = (22 + audio.sBass * 16) * sc;
              ctx.stroke();
            }
          } else if (typ === 'orbitalRings') {
            ctx.globalCompositeOperation = 'lighter';
            ctx.save();
            ctx.translate(coverCX, coverCY);
            for (let r = 0; r < 3; r++) {
              ctx.save();
              ctx.rotate(t * (0.18 + r * 0.1) * (r % 2 === 0 ? 1 : -1));
              ctx.scale(1, 0.34 + r * 0.12);
              const rad = (coverW * (0.72 + r * 0.22) + audio.sBass * 24) * sc;
              ctx.strokeStyle = rgbStr(r % 2 === 0 ? col : liveDNA.highlight, 0.25 * inten);
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.arc(0, 0, rad, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }
            ctx.restore();
          } else if (typ === 'cyberGrid') {
            ctx.globalCompositeOperation = 'lighter';
            const horizonY = viewH * 0.58;
            ctx.strokeStyle = rgbStr(col, 0.2 * inten);
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            for (let i = -10; i <= 10; i++) {
              ctx.moveTo(viewW * 0.5 + i * 28, horizonY);
              ctx.lineTo(viewW * 0.5 + i * 165, viewH + 20);
            }
            const scroll = (t * (0.45 + audio.sEnergy * 0.85)) % 1;
            for (let j = 0; j < 10; j++) {
              const p = Math.pow((j + scroll) / 10, 2.1);
              const y = horizonY + p * (viewH - horizonY);
              ctx.moveTo(0, y);
              ctx.lineTo(viewW, y);
            }
            ctx.stroke();
          } else if (typ === 'dustMotes') {
            ctx.globalCompositeOperation = 'lighter';
            for (let i = 0; i < coverWeather.dust.length; i++) {
              const d = coverWeather.dust[i];
              d.x = (d.x + (d.vx + Math.sin(t + d.phase) * 0.008) * dt + 1) % 1;
              d.y = (d.y + d.vy * (1 + audio.sMid) * dt + 1) % 1;
              const tw = 0.4 + 0.6 * Math.sin(t * 2.5 + d.phase);
              ctx.fillStyle = rgbStr(i % 2 === 0 ? liveDNA.highlight : col, 0.35 * inten * tw);
              ctx.beginPath();
              ctx.arc(d.x * viewW, d.y * viewH, d.r * sc, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }
    }

    // 7. Horizon soundwave ribbon ONLY outside ✨ Génesis mode (no fixed waves in Génesis!)
    if (!isGenesis) {
      drawHorizonRibbon(t);
    }

    // 7. Real in-cover detail shimmer + semantic micro-weather
    drawInCoverDetailShimmer(t, dt);

    // 8. Timeline & synced lyrics
    updateTimelineAndLyrics(now);
  }

  // --- Controls & Shortcuts ---
  function revealUI() {
    document.body.classList.add('ui-visible');
    clearTimeout(uiTimer);
    uiTimer = setTimeout(() => {
      document.body.classList.remove('ui-visible');
    }, 3200);
  }

  window.addEventListener('mousemove', revealUI);

  function sendControl(action) {
    fetch(`/api/control/${action}`, { method: 'POST' }).catch(() => {});
  }

  btnPrev?.addEventListener('click', () => sendControl('prev'));
  btnPlay?.addEventListener('click', () => sendControl('toggle'));
  btnNext?.addEventListener('click', () => sendControl('next'));

  // Sync all visual states & UI switches from current prefs
  function syncSettingsUI() {
    worldSegBtns.forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.world) === worldMode);
    });
    bgGlCanvas?.classList.toggle('hidden-world', worldMode === 0);
    document.body.classList.toggle('genesis-active', worldMode === 3);

    optMotion?.classList.toggle('active', motionCoverEnabled);
    opt3d?.classList.toggle('active', relief3dEnabled);
    if (coverGL && coverGL.ok) {
      coverGlCanvas.classList.toggle('active', relief3dEnabled && coverGL.hasTex);
    }

    optVinyl?.classList.toggle('active', vinylMode);
    document.body.classList.toggle('vinyl-mode', vinylMode);

    optCinema?.classList.toggle('active', cinemaMode);
    document.body.classList.toggle('cinema-mode', cinemaMode);

    optLyrics?.classList.toggle('active', lyricsVisible);
    document.body.classList.toggle('no-lyrics', !lyricsVisible);

    optRomanize?.classList.toggle('active', romanizeEnabled);
    optTranslate?.classList.toggle('active', translateEnabled);
    optTrivia?.classList.toggle('active', triviaVisible);
    optSpotifyAutoLaunch?.classList.toggle('active', spotifyAutoLaunchEnabled);
    renderTrivia(track.trivia);
  }
  syncSettingsUI();

  aiPill?.addEventListener('click', () => {
    if (aiSceneLabel?.textContent?.startsWith('⏳')) {
      fetch('/api/ai-retry', { method: 'POST' }).catch(() => {});
    }
  });

  btnResetAi?.addEventListener('click', async () => {
    await fetch('/api/ai-reset', { method: 'POST' }).catch(() => {});
    showToast('✨ Caché IA reiniciada — generando escena nueva...');
  });

  // --- 1-Click Gemini Pro Animation Pack + Drag & Drop Custom .mp4 Loader ---
  async function uploadCustomMotionVideo(file) {
    if (!file) return;
    if (!track.active || !track.title) {
      showToast('Reproduce una canción primero para vincular el video');
      return;
    }
    const name = file.name || 'cover.mp4';
    const extMatch = /\.(mp4|webm|mov)$/i.exec(name);
    if (!extMatch && !/^video\//i.test(file.type || '')) {
      showToast('Arrastra un archivo de video .mp4 o .webm');
      return;
    }
    const ext = extMatch ? `.${extMatch[1].toLowerCase()}` : '.mp4';
    showToast(`🎬 Guardando video para "${track.album || track.title}"...`);
    try {
      const res = await fetch('/api/custom-motion', {
        method: 'POST',
        headers: {
          'Content-Type': file.type || 'video/mp4',
          'X-Kroma-Ext': ext,
        },
        body: file,
      }).then((r) => r.json());
      if (res?.ok) {
        if (!motionCoverEnabled) {
          motionCoverEnabled = true;
          savePrefs();
          syncSettingsUI();
        }
        showToast(`🎬 ¡Listo! Video guardado para siempre en "${res.album}"`);
      } else {
        showToast(res?.error || 'No se pudo guardar el video');
      }
    } catch {
      showToast('Error al subir el video');
    }
  }

  btnProAnimate?.addEventListener('click', async () => {
    if (!track.active || !track.title) {
      showToast('Reproduce una canción primero');
      return;
    }
    try {
      const pack = await fetch('/api/pro-animate-pack').then((r) => r.json());
      if (!pack?.ok) {
        showToast('Reproduce una canción primero');
        return;
      }
      if (pack.prompt && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(pack.prompt).catch(() => {});
      }
      // Download crisp HD album cover automatically so user can drop it straight into Gemini Pro / Veo
      if (track.cover) {
        const a = document.createElement('a');
        a.href = pack.coverUrl;
        a.download = '';
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
      showToast('🎬 Prompt Veo copiado + portada HD descargada · Sube ambos a Gemini Pro y arrastra el .mp4 aquí');
    } catch {
      showToast('No se pudo preparar el paquete Pro');
    }
  });

  btnOpenGeminiPro?.addEventListener('click', () => {
    window.open('https://gemini.google.com/app', '_blank', 'noopener');
  });

  btnUploadMotion?.addEventListener('click', () => {
    customMotionFileInput?.click();
  });

  customMotionFileInput?.addEventListener('change', () => {
    const file = customMotionFileInput.files?.[0];
    customMotionFileInput.value = '';
    if (file) uploadCustomMotionVideo(file);
  });

  btnRemoveMotion?.addEventListener('click', async () => {
    await fetch('/api/custom-motion', { method: 'DELETE' }).catch(() => {});
    showToast('Video custom eliminado del álbum');
  });

  // Full-window Drag & Drop for .mp4 / .webm animated covers
  let dragDepth = 0;
  function hasDraggedFiles(e) {
    return Array.from(e.dataTransfer?.types || []).includes('Files');
  }
  window.addEventListener('dragenter', (e) => {
    if (!hasDraggedFiles(e)) return;
    e.preventDefault();
    dragDepth++;
    if (dropSub) {
      dropSub.textContent = track.active && track.title
        ? `Se guardará para siempre en "${track.album || track.title}"`
        : 'Reproduce una canción para vincular este video';
    }
    dropOverlay?.classList.remove('hidden');
  });
  window.addEventListener('dragover', (e) => {
    if (!hasDraggedFiles(e)) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
  });
  window.addEventListener('dragleave', (e) => {
    if (!hasDraggedFiles(e)) return;
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) dropOverlay?.classList.add('hidden');
  });
  window.addEventListener('drop', (e) => {
    if (!hasDraggedFiles(e)) return;
    e.preventDefault();
    dragDepth = 0;
    dropOverlay?.classList.add('hidden');
    const file = e.dataTransfer?.files?.[0];
    if (file) uploadCustomMotionVideo(file);
  });

  // Load Gemini Vision AI Director config from server
  fetch('/api/ai-config')
    .then((r) => r.json())
    .then((cfg) => {
      aiHasKey = Boolean(cfg?.hasKey);
      aiDirectorEnabled = Boolean(cfg?.enabled);
      optAiDirector?.classList.toggle('active', aiDirectorEnabled);
      if (aiHasKey && aiKeyInput) {
        aiKeyInput.placeholder = '•••••••••••• (Key guardada)';
      }
    })
    .catch(() => {});

  optAiDirector?.addEventListener('click', async () => {
    const next = !aiDirectorEnabled;
    if (next && !aiHasKey && !(aiKeyInput?.value || '').trim()) {
      showToast('Primero pega tu Gemini API Key y dale a Guardar');
      aiKeyInput?.focus();
      return;
    }
    const res = await fetch('/api/ai-config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: next }),
    }).then((r) => r.json()).catch(() => null);
    if (res?.ok) {
      aiDirectorEnabled = res.enabled;
      optAiDirector.classList.toggle('active', aiDirectorEnabled);
      if (!aiDirectorEnabled) aiPill?.classList.add('hidden');
      showToast(aiDirectorEnabled ? '✨ Director IA activado — analizando portada...' : 'Director IA desactivado');
    }
  });

  btnSaveAiKey?.addEventListener('click', async () => {
    const key = (aiKeyInput?.value || '').trim();
    if (!key) {
      showToast('Pega tu Gemini API Key primero');
      return;
    }
    const res = await fetch('/api/ai-config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey: key, enabled: true }),
    }).then((r) => r.json()).catch(() => null);
    if (res?.ok) {
      aiHasKey = true;
      aiDirectorEnabled = true;
      aiKeyInput.value = '';
      aiKeyInput.placeholder = '•••••••••••• (Key guardada)';
      optAiDirector?.classList.add('active');
      showToast('✨ API Key guardada — Gemini Vision dirigiendo escena');
    }
  });

  // Fetch local network URL for Smart TV / Phone viewing
  fetch('/api/network')
    .then((r) => r.json())
    .then((net) => {
      if (tvUrlText && net?.urls?.[0]) {
        tvUrlText.textContent = net.urls[0];
      } else if (tvUrlText) {
        tvUrlText.textContent = location.origin;
      }
    })
    .catch(() => {
      if (tvUrlText) tvUrlText.textContent = location.origin;
    });

  btnCopyTv?.addEventListener('click', () => {
    const url = tvUrlText?.textContent || '';
    if (!url) return;
    navigator.clipboard?.writeText(url).then(() => showToast('URL para Smart TV copiada')).catch(() => {});
  });

  function toggleSettingsPanel(force) {
    if (!settingsPanel) return;
    const open = typeof force === 'boolean' ? force : settingsPanel.classList.contains('hidden');
    settingsPanel.classList.toggle('hidden', !open);
    btnSettings?.classList.toggle('active', open);
    if (open) layoutPopover?.classList.add('hidden');
  }

  btnSettings?.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleSettingsPanel();
  });

  document.addEventListener('click', (e) => {
    if (settingsPanel && !settingsPanel.contains(e.target) && e.target !== btnSettings) {
      toggleSettingsPanel(false);
    }
  });

  function setWorldMode(mode, silent = false) {
    if (mode > 0 && (!bgGL || !bgGL.ok)) {
      showToast('WebGL no disponible en este navegador');
      return;
    }
    worldMode = mode;
    savePrefs();
    syncSettingsUI();
    if (mode === 3) {
      if (!aiHasKey) {
        showToast('Pega tu Gemini API Key en Ajustes para usar ✨ Génesis');
      } else if (!aiDirectorEnabled) {
        fetch('/api/ai-config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ enabled: true }),
        }).then((r) => r.json()).then((res) => {
          if (res?.ok) {
            aiDirectorEnabled = true;
            optAiDirector?.classList.add('active');
          }
        }).catch(() => {});
        if (!silent) showToast('✨ Génesis activado — Gemini creando escena...');
      } else if (!silent) {
        showToast('✨ Modo Génesis activado');
      }
      return;
    }
    if (!silent) showToast(`Mundo visual: ${WORLD_NAMES[worldMode]}`);
  }

  worldSegBtns.forEach((btn) => {
    btn.addEventListener('click', () => setWorldMode(Number(btn.dataset.world)));
  });

  function toggleMotionCover() {
    motionCoverEnabled = !motionCoverEnabled;
    savePrefs();
    syncSettingsUI();
    applyMotionCover(
      motionCoverEnabled ? track.motionCoverUrl : '',
      motionCoverEnabled ? track.motionBackdropUrl : ''
    );
    showToast(motionCoverEnabled ? 'Portada Animada HD activada' : 'Portada Animada HD desactivada');
  }
  optMotion?.addEventListener('click', toggleMotionCover);

  function toggle3D() {
    if (!coverGL || !coverGL.ok) return;
    relief3dEnabled = !relief3dEnabled;
    savePrefs();
    syncSettingsUI();
    showToast(relief3dEnabled ? 'Relieve 3D Parallax activado' : 'Relieve 3D desactivado');
  }
  opt3d?.addEventListener('click', toggle3D);

  function toggleVinyl() {
    vinylMode = !vinylMode;
    savePrefs();
    syncSettingsUI();
  }
  optVinyl?.addEventListener('click', toggleVinyl);

  function toggleCinema() {
    cinemaMode = !cinemaMode;
    savePrefs();
    syncSettingsUI();
    setTimeout(updateLayoutCache, 60);
  }
  optCinema?.addEventListener('click', toggleCinema);

  function toggleLyrics() {
    if (cinemaMode) cinemaMode = false;
    lyricsVisible = !lyricsVisible;
    savePrefs();
    syncSettingsUI();
    setTimeout(updateLayoutCache, 60);
  }
  optLyrics?.addEventListener('click', toggleLyrics);

  function toggleRomanize() {
    romanizeEnabled = !romanizeEnabled;
    savePrefs();
    syncSettingsUI();
    if (romanizeEnabled) {
      if (currentRomanization) {
        if (lyricsBadgeEl && track.lyrics) {
          lyricsBadgeEl.textContent = track.lyrics.synced
            ? 'LETRA SINCRONIZADA · PRONUNCIACIÓN'
            : 'LETRA · PRONUNCIACIÓN';
        }
        refreshLyricNodesContent();
      } else {
        loadRomanizationIfEnabled();
      }
      showToast('Pronunciación fonética activada (Japonés, Coreano, Ruso, etc.)');
    } else {
      if (lyricsBadgeEl && track.lyrics) {
        lyricsBadgeEl.textContent = track.lyrics.synced ? 'LETRA SINCRONIZADA' : 'LETRA';
      }
      refreshLyricNodesContent();
      showToast('Pronunciación fonética desactivada');
    }
  }
  optRomanize?.addEventListener('click', toggleRomanize);

  // Sync Windows auto-launch with Spotify setting from server
  fetch('/api/spotify-autolaunch')
    .then((r) => r.json())
    .then((st) => {
      spotifyAutoLaunchEnabled = Boolean(st?.enabled);
      optSpotifyAutoLaunch?.classList.toggle('active', spotifyAutoLaunchEnabled);
    })
    .catch(() => {});

  optSpotifyAutoLaunch?.addEventListener('click', async () => {
    const next = !spotifyAutoLaunchEnabled;
    const res = await fetch('/api/spotify-autolaunch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: next }),
    }).then((r) => r.json()).catch(() => null);
    if (res?.ok) {
      spotifyAutoLaunchEnabled = Boolean(res.enabled);
      optSpotifyAutoLaunch.classList.toggle('active', spotifyAutoLaunchEnabled);
      showToast(
        spotifyAutoLaunchEnabled
          ? '✓ Activado: LUMINA se abrirá solo cada vez que abras Spotify'
          : 'Auto-apertura con Spotify desactivada'
      );
    } else {
      showToast('No se pudo configurar el inicio automático con Spotify');
    }
  });

  function toggleTranslate() {
    translateEnabled = !translateEnabled;
    savePrefs();
    syncSettingsUI();
    if (translateEnabled) loadTranslationIfEnabled();
    else applyTranslationToNodes();
  }
  optTranslate?.addEventListener('click', toggleTranslate);

  function toggleTrivia() {
    triviaVisible = !triviaVisible;
    savePrefs();
    syncSettingsUI();
    if (triviaVisible && !track.trivia) {
      showToast('Sin datos extra disponibles para esta canción');
    }
  }
  optTrivia?.addEventListener('click', toggleTrivia);

  btnPoster?.addEventListener('click', exportPoster);

  function toggleHistory(force) {
    const open = typeof force === 'boolean' ? force : !historyDrawer.classList.contains('open');
    historyDrawer.classList.toggle('open', open);
    historyDrawer.setAttribute('aria-hidden', String(!open));
    btnHistory?.classList.toggle('active', open);
    if (open) {
      toggleSettingsPanel(false);
      renderSessionDrawer();
    }
  }
  btnHistory?.addEventListener('click', () => toggleHistory());
  btnCloseHistory?.addEventListener('click', () => toggleHistory(false));

  // --- Spotify Library, Playlists, Liked Songs, Search & Interactive Seekbar ---
  let spotifyApiConnected = false;
  let activeLibTab = 'playlists';
  let libSearchTimer = null;

  function applySpotifyAuthState(connected, user) {
    spotifyApiConnected = Boolean(connected);
    libSetup?.classList.toggle('hidden', spotifyApiConnected);
    libConnected?.classList.toggle('hidden', !spotifyApiConnected);
    progressBarEl?.classList.toggle('seekable', spotifyApiConnected);
    if (libUserBadge) {
      libUserBadge.textContent = user?.name
        ? `${user.name}${user.product === 'premium' ? ' · Premium' : ''}`
        : 'Spotify conectado';
    }
    if (libUserSub) {
      libUserSub.textContent = spotifyApiConnected
        ? 'Haz clic en cualquier tema para reproducirlo'
        : 'Conecta tu cuenta oficial (gratis)';
    }
  }

  fetch('/api/spotify/status')
    .then((r) => r.json())
    .then((st) => {
      if (spRedirectUriEl && st?.redirectUri) spRedirectUriEl.textContent = st.redirectUri;
      if (spClientIdInput && st?.customClientId) spClientIdInput.value = st.customClientId;
      applySpotifyAuthState(Boolean(st?.connected), st?.user || null);
    })
    .catch(() => {});

  // Click anywhere on progress bar to jump to that timestamp (when Spotify connected!)
  progressBarEl?.addEventListener('click', async (e) => {
    if (!spotifyApiConnected || !track.active || !track.durationMs) return;
    const rect = progressBarEl.getBoundingClientRect();
    const frac = clamp((e.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
    const targetMs = Math.round(frac * track.durationMs);
    syncBasePosMs = targetMs;
    syncBasePerfMs = performance.now();
    progressFillEl.style.width = `${(frac * 100).toFixed(1)}%`;
    await fetch('/api/spotify/seek', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ positionMs: targetMs }),
    }).catch(() => {});
  });

  btnCopySpUri?.addEventListener('click', () => {
    const uri = spRedirectUriEl?.textContent || '';
    if (uri) navigator.clipboard?.writeText(uri).then(() => showToast('Redirect URI copiado')).catch(() => {});
  });

  btnOpenSpDash?.addEventListener('click', () => {
    window.open('https://developer.spotify.com/dashboard', '_blank', 'noopener');
  });

  btnSaveSpCid?.addEventListener('click', async () => {
    const clientId = (spClientIdInput?.value || '').trim();
    const res = await fetch('/api/spotify/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientId }),
    }).then((r) => r.json()).catch(() => null);
    if (res?.ok) {
      showToast(clientId ? 'Client ID personalizado guardado' : 'Restaurado Client ID integrado de LUMINA');
    }
  });

  btnConnectSpotify?.addEventListener('click', async () => {
    showToast('Abriendo autorización oficial de Spotify en tu navegador...');
    window.open(`${location.origin}/api/spotify/login`, '_blank', 'noopener');
  });

  btnSpLogout?.addEventListener('click', async () => {
    await fetch('/api/spotify/logout', { method: 'POST' }).catch(() => {});
    showToast('Cuenta de Spotify desconectada');
  });

  async function playSpotifyItem(payload, label) {
    const res = await fetch('/api/spotify/play', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).then((r) => r.json()).catch(() => ({ ok: false }));
    if (res?.ok) {
      showToast(`▶ Reproduciendo ${label || ''}`);
    } else {
      showToast(res?.error || 'Abre Spotify o reproduce 1 segundo para activar el dispositivo');
    }
  }

  async function queueSpotifyTrack(uri, name) {
    const res = await fetch('/api/spotify/queue', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ uri }),
    }).then((r) => r.json()).catch(() => ({ ok: false }));
    showToast(res?.ok ? `+ Añadido a la cola: ${name}` : (res?.error || 'No se pudo añadir a la cola'));
  }

  function createLibRow({ cover, title, sub, onClick, queueUri }) {
    const row = document.createElement('div');
    row.className = 'lib-item';
    const img = document.createElement('img');
    img.className = 'lib-thumb';
    if (cover) img.src = cover;
    img.loading = 'lazy';
    row.appendChild(img);

    const info = document.createElement('div');
    info.className = 'lib-info';
    const nm = document.createElement('div');
    nm.className = 'lib-name';
    nm.textContent = title || '';
    const mt = document.createElement('div');
    mt.className = 'lib-meta';
    mt.textContent = sub || '';
    info.appendChild(nm);
    info.appendChild(mt);
    row.appendChild(info);

    if (queueUri) {
      const qBtn = document.createElement('button');
      qBtn.className = 'lib-queue-btn';
      qBtn.title = 'Añadir a la cola';
      qBtn.textContent = '+';
      qBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        queueSpotifyTrack(queueUri, title);
      });
      row.appendChild(qBtn);
    }

    row.addEventListener('click', onClick);
    return row;
  }

  function renderTracksList(items, contextUri) {
    if (!libContent) return;
    libContent.innerHTML = '';
    if (!items || items.length === 0) {
      libContent.innerHTML = '<p class="history-empty">No se encontraron canciones aquí.</p>';
      return;
    }
    const frag = document.createDocumentFragment();
    const allUris = items.map((t) => t.uri).filter(Boolean);
    items.forEach((t, idx) => {
      frag.appendChild(
        createLibRow({
          cover: t.cover,
          title: t.name,
          sub: `${t.artist}${t.durationMs ? ` · ${formatTime(t.durationMs)}` : ''}`,
          queueUri: t.uri,
          onClick: () =>
            contextUri
              ? playSpotifyItem({ contextUri, uri: t.uri }, t.name)
              : playSpotifyItem({ uris: allUris.slice(idx, idx + 30) }, t.name),
        })
      );
    });
    libContent.appendChild(frag);
  }

  async function openPlaylistOrAlbum(type, id, title) {
    if (!libContent) return;
    libCrumb?.classList.remove('hidden');
    if (libCrumbTitle) libCrumbTitle.textContent = title;
    libContent.innerHTML = '<p class="history-empty">Cargando canciones...</p>';
    const url = type === 'album'
      ? `/api/spotify/album?id=${encodeURIComponent(id)}`
      : `/api/spotify/playlist?id=${encodeURIComponent(id)}`;
    const res = await fetch(url).then((r) => r.json()).catch(() => null);
    if (!res?.ok) {
      libContent.innerHTML = '';
      const msg = document.createElement('p');
      msg.className = 'history-empty';
      msg.textContent = res?.status === 403
        ? 'Spotify restringe ver la lista de esta playlist ajena, pero puedes reproducirla directo:'
        : (res?.error || 'Error al cargar canciones');
      libContent.appendChild(msg);
      if (res?.contextUri) {
        const playBtn = document.createElement('button');
        playBtn.className = 'sp-connect-btn';
        playBtn.style.marginTop = '12px';
        playBtn.textContent = `▶ Reproducir "${title}"`;
        playBtn.addEventListener('click', () => playSpotifyItem({ contextUri: res.contextUri }, title));
        libContent.appendChild(playBtn);
      }
      return;
    }
    renderTracksList(res.items, res.contextUri);
  }

  async function loadLibraryTab(tab) {
    activeLibTab = tab;
    libTabs.forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    libCrumb?.classList.add('hidden');
    if (!libContent) return;
    libContent.innerHTML = '<p class="history-empty">Cargando tu Spotify...</p>';

    if (tab === 'playlists') {
      const res = await fetch('/api/spotify/playlists').then((r) => r.json()).catch(() => null);
      if (!res?.ok) {
        libContent.innerHTML = `<p class="history-empty">${res?.error || 'No se pudieron cargar tus playlists'}</p>`;
        return;
      }
      libContent.innerHTML = '';
      const frag = document.createDocumentFragment();
      for (const p of res.items || []) {
        frag.appendChild(
          createLibRow({
            cover: p.cover,
            title: p.name,
            sub: `${p.tracksTotal} canciones${p.owner ? ` · ${p.owner}` : ''}`,
            onClick: () => openPlaylistOrAlbum('playlist', p.id, p.name),
          })
        );
      }
      libContent.appendChild(frag);
    } else if (tab === 'liked' || tab === 'recent') {
      const res = await fetch(`/api/spotify/playlist?id=${tab}`).then((r) => r.json()).catch(() => null);
      if (!res?.ok) {
        libContent.innerHTML = `<p class="history-empty">${res?.error || 'Error al cargar'}</p>`;
        return;
      }
      renderTracksList(res.items, '');
    }
  }

  async function runSpotifySearch(query) {
    if (!libContent) return;
    const q = (query || '').trim();
    if (!q) {
      loadLibraryTab(activeLibTab);
      return;
    }
    libCrumb?.classList.add('hidden');
    libContent.innerHTML = '<p class="history-empty">Buscando en Spotify...</p>';
    const res = await fetch(`/api/spotify/search?q=${encodeURIComponent(q)}`).then((r) => r.json()).catch(() => null);
    if (!res?.ok) {
      libContent.innerHTML = `<p class="history-empty">${res?.error || 'Error en la búsqueda'}</p>`;
      return;
    }
    libContent.innerHTML = '';
    const frag = document.createDocumentFragment();
    if (res.tracks?.length) {
      const lbl = document.createElement('div');
      lbl.className = 'lib-section-label';
      lbl.textContent = 'Canciones';
      frag.appendChild(lbl);
      res.tracks.slice(0, 10).forEach((t) => {
        frag.appendChild(
          createLibRow({
            cover: t.cover,
            title: t.name,
            sub: `${t.artist}${t.album ? ` · ${t.album}` : ''}`,
            queueUri: t.uri,
            onClick: () => playSpotifyItem({ uri: t.uri }, t.name),
          })
        );
      });
    }
    if (res.albums?.length) {
      const lbl = document.createElement('div');
      lbl.className = 'lib-section-label';
      lbl.textContent = 'Álbumes';
      frag.appendChild(lbl);
      res.albums.slice(0, 6).forEach((a) => {
        frag.appendChild(
          createLibRow({
            cover: a.cover,
            title: a.name,
            sub: `${a.artist}${a.year ? ` · ${a.year}` : ''}`,
            onClick: () => openPlaylistOrAlbum('album', a.id, a.name),
          })
        );
      });
    }
    if (res.playlists?.length) {
      const lbl = document.createElement('div');
      lbl.className = 'lib-section-label';
      lbl.textContent = 'Playlists';
      frag.appendChild(lbl);
      res.playlists.slice(0, 6).forEach((p) => {
        frag.appendChild(
          createLibRow({
            cover: p.cover,
            title: p.name,
            sub: p.owner ? `De ${p.owner}` : 'Playlist',
            onClick: () => openPlaylistOrAlbum('playlist', p.id, p.name),
          })
        );
      });
    }
    if (!frag.childNodes.length) {
      libContent.innerHTML = '<p class="history-empty">Sin resultados para esa búsqueda.</p>';
    } else {
      libContent.appendChild(frag);
    }
  }

  libTabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (libSearchInput) libSearchInput.value = '';
      loadLibraryTab(btn.dataset.tab);
    });
  });

  btnLibBack?.addEventListener('click', () => {
    const q = (libSearchInput?.value || '').trim();
    if (q) runSpotifySearch(q);
    else loadLibraryTab(activeLibTab);
  });

  libSearchInput?.addEventListener('input', () => {
    clearTimeout(libSearchTimer);
    libSearchTimer = setTimeout(() => runSpotifySearch(libSearchInput.value), 320);
  });

  function toggleLibrary(force) {
    if (!libraryDrawer) return;
    const open = typeof force === 'boolean' ? force : !libraryDrawer.classList.contains('open');
    libraryDrawer.classList.toggle('open', open);
    libraryDrawer.setAttribute('aria-hidden', String(!open));
    btnLibrary?.classList.toggle('active', open);
    if (open) {
      toggleSettingsPanel(false);
      toggleHistory(false);
      if (spotifyApiConnected && !libContent?.childNodes.length) {
        loadLibraryTab(activeLibTab);
      }
    }
  }
  btnLibrary?.addEventListener('click', () => toggleLibrary());
  btnCloseLibrary?.addEventListener('click', () => toggleLibrary(false));

  btnFullscreen.addEventListener('click', () => {
    if (window.artpulseApp?.isDesktop) {
      window.artpulseApp.toggleFullscreen();
      return;
    }
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  });

  // --- Frameless Desktop App Controls (Pin Always-on-Top, Presets, Corner Snap, Dock w/ Spotify, Auto-Updater, Min/Max/Close) ---
  const desk = window.artpulseApp;
  let updateAvailableInfo = null;

  async function runCheckUpdate(silent = false) {
    if (!desk?.checkUpdate) return;
    if (!silent && btnCheckUpdate) btnCheckUpdate.textContent = '⏳ Buscando...';
    const res = await desk.checkUpdate().catch(() => null);
    if (res?.currentVersion && kromaVersionLabel) {
      kromaVersionLabel.textContent = `v${res.currentVersion}`;
    }
    if (res?.available) {
      updateAvailableInfo = res;
      if (updatePill) {
        updatePill.textContent = `⬆ Actualizar a v${res.latestVersion}`;
        updatePill.classList.remove('hidden');
      }
      if (btnCheckUpdate) {
        btnCheckUpdate.textContent = `⬇ Instalar v${res.latestVersion}`;
        btnCheckUpdate.classList.add('pro-btn-primary');
      }
      if (!silent) showToast(`⬆ Actualización lista: v${res.latestVersion} (${res.sizeMB} MB)`);
    } else {
      updateAvailableInfo = null;
      updatePill?.classList.add('hidden');
      if (btnCheckUpdate) {
        btnCheckUpdate.textContent = '🔄 Buscar actualización';
        btnCheckUpdate.classList.remove('pro-btn-primary');
      }
      if (!silent && res?.message) showToast(res.message);
    }
  }

  async function triggerInstallUpdate() {
    if (!desk?.installUpdate) return;
    if (btnCheckUpdate) btnCheckUpdate.textContent = '⏳ Instalando y reiniciando...';
    if (updatePill) updatePill.textContent = '⏳ Instalando...';
    showToast('⬆ Instalando actualización — LUMINA se reiniciará solo en unos segundos...');
    const res = await desk.installUpdate().catch(() => ({ ok: false, error: 'Error al instalar' }));
    if (!res?.ok) {
      showToast(res?.error || 'No se pudo instalar la actualización');
      runCheckUpdate(true);
    }
  }

  if (desk?.isDesktop && winControlsEl) {
    winControlsEl.classList.remove('hidden');
    optSpotifyAutoClose?.classList.remove('hidden');
    updateSection?.classList.remove('hidden');

    desk.getState().then((st) => {
      btnPin?.classList.toggle('active', Boolean(st?.pinned));
      optSpotifyAutoClose?.classList.toggle('active', Boolean(st?.closeWithSpotify));
      if (st?.version && kromaVersionLabel) kromaVersionLabel.textContent = `v${st.version}`;
    }).catch(() => {});

    // Live download progress for remote GitHub Releases updates
    desk.onUpdateProgress?.((pct) => {
      if (updatePill) updatePill.textContent = `⬇ Descargando ${pct}%...`;
      if (btnCheckUpdate) btnCheckUpdate.textContent = `⬇ Descargando ${pct}%...`;
    });

    // Silent update check 3.5s after launch
    setTimeout(() => runCheckUpdate(true), 3500);

    optSpotifyAutoClose?.addEventListener('click', async () => {
      const next = !optSpotifyAutoClose.classList.contains('active');
      const res = await desk.setCloseWithSpotify(next).catch(() => false);
      optSpotifyAutoClose.classList.toggle('active', Boolean(res));
      showToast(
        res
          ? '✓ LUMINA se cerrará automáticamente cuando cierres Spotify'
          : 'Auto-cierre con Spotify desactivado'
      );
    });

    updatePill?.addEventListener('click', triggerInstallUpdate);
    btnCheckUpdate?.addEventListener('click', () => {
      if (updateAvailableInfo?.available) triggerInstallUpdate();
      else runCheckUpdate(false);
    });

    btnPin?.addEventListener('click', async () => {
      const pinned = await desk.togglePin();
      btnPin.classList.toggle('active', pinned);
      showToast(pinned ? 'Ventana fijada siempre encima' : 'Ventana desanclada');
    });

    btnLayoutMenu?.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleSettingsPanel(false);
      layoutPopover?.classList.toggle('hidden');
    });

    document.addEventListener('click', (e) => {
      if (layoutPopover && !layoutPopover.contains(e.target) && e.target !== btnLayoutMenu) {
        layoutPopover.classList.add('hidden');
      }
    });

    layoutPopover?.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        desk.setPreset(btn.dataset.preset);
        layoutPopover.classList.add('hidden');
        setTimeout(updateLayoutCache, 120);
      });
    });

    layoutPopover?.querySelectorAll('[data-corner]').forEach((btn) => {
      btn.addEventListener('click', () => {
        desk.snapCorner(btn.dataset.corner);
        layoutPopover.classList.add('hidden');
      });
    });

    btnWinMin?.addEventListener('click', () => desk.minimize());
    btnWinMax?.addEventListener('click', () => desk.toggleMaximize());
    btnWinClose?.addEventListener('click', () => desk.close());

    // Double-click the cover art in Mini Barra to smoothly expand back to full Horizontal view!
    coverAnchor?.addEventListener('dblclick', () => {
      if (isMiniLayout) {
        desk.setPreset('wide');
        setTimeout(updateLayoutCache, 120);
      }
    });
  }

  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;
    if (e.code === 'Space') {
      e.preventDefault();
      sendControl('toggle');
      revealUI();
      return;
    }
    if (e.code === 'ArrowRight') { sendControl('next'); revealUI(); return; }
    if (e.code === 'ArrowLeft') { sendControl('prev'); revealUI(); return; }
    if (e.key === 'Escape') {
      toggleLibrary(false);
      toggleHistory(false);
      toggleSettingsPanel(false);
      layoutPopover?.classList.add('hidden');
      return;
    }
    const k = e.key.toLowerCase();
    if (k === 'f') btnFullscreen.click();
    else if (k === 'b') toggleLibrary();
    else if (k === 'g') toggleSettingsPanel();
    else if (k === 'l') toggleLyrics();
    else if (k === 'v') toggleVinyl();
    else if (k === 'c') toggleCinema();
    else if (k === 'w') setWorldMode(worldMode === 1 ? 2 : worldMode === 2 ? 3 : worldMode === 3 ? 0 : 1);
    else if (k === 'a') toggleMotionCover();
    else if (k === '3') toggle3D();
    else if (k === 'r') toggleRomanize();
    else if (k === 't') toggleTranslate();
    else if (k === 'i') toggleTrivia();
    else if (k === 's') exportPoster();
    else if (k === 'h') toggleHistory();
    else if (k === 'p' && desk?.isDesktop) btnPin?.click();
    revealUI();
  });

  // Boot
  connectWS();
  revealUI();
  requestAnimationFrame(render);
})();
