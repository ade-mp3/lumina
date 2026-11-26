(() => {
  'use strict';

  const FULLSCREEN_VERT = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      gl_Position = vec4(aPos, 0.0, 1.0);
    }
  `;

  // --- Background Shader: Fluid Ink, 3D Nebula, AND Intelligent Artwork-Expansion Backdrops (Apple Music Full-Bleed Style!) ---
  const BG_FRAG = `
    precision mediump float;
    varying vec2 vUv;

    uniform sampler2D uCoverTex;
    uniform float uHasCover;
    uniform vec2 uRes;
    uniform float uTime;
    uniform float uFlow;
    uniform float uWarp;
    uniform float uBass;
    uniform float uMid;
    uniform float uHigh;
    uniform float uBeat;
    uniform int uMode; // 1=fluid, 2=nebula, 3=expand_dream, 4=kaleido_silk, 5=cinematic_horizon, 6=void_spotlight
    uniform vec2 uCoverCenter; // normalized 0..1

    uniform vec3 uDeep;
    uniform vec3 uC0;
    uniform vec3 uC1;
    uniform vec3 uC2;
    uniform vec3 uC3;
    uniform vec3 uC4;
    uniform vec4 uEnv; // x=water, y=fire/neon, z=rain/moody, w=stars/night

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }

    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.52;
      mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
      for (int i = 0; i < 4; i++) {
        v += a * noise(p);
        p = rot * p * 2.03 + vec2(1.7, 9.2);
        a *= 0.5;
      }
      return v;
    }

    vec3 renderFluid(vec2 uv) {
      float aspect = uRes.x / max(1.0, uRes.y);
      vec2 p = (uv - uCoverCenter) * vec2(aspect, 1.0);
      float dist = length(p);

      // Domain-warped fluid advection (Navier-Stokes ink-in-water look on GPU)
      float t = uFlow * 0.24;
      vec2 q = vec2(
        fbm(p * 1.45 + vec2(t * 0.7, -t * 0.45)),
        fbm(p * 1.45 + vec2(-t * 0.5 + 4.1, t * 0.65 + 2.3))
      );

      // Beat impulse pushes ink outward from cover center
      vec2 push = normalize(p + 0.0001) * (uBeat * 0.16 + uBass * 0.1) * exp(-dist * 1.6);
      vec2 r = vec2(
        fbm(p * 2.1 + 2.4 * q + vec2(t * 0.35, 1.9) - push),
        fbm(p * 2.1 + 2.4 * q + vec2(-t * 0.4, 5.2) + push)
      );

      float f = fbm(p * 1.6 + 2.2 * r);

      // Blend cover's 5 real extracted colors organically through fluid filaments
      vec3 col = mix(uDeep * 0.7, uC0, smoothstep(0.15, 0.68, f));
      col = mix(col, uC1, smoothstep(0.28, 0.82, q.x) * (0.55 + uMid * 0.45));
      col = mix(col, uC2, smoothstep(0.32, 0.88, r.y) * (0.48 + uHigh * 0.5));
      col += uC3 * pow(clamp(f * r.x * 1.55, 0.0, 1.0), 2.8) * (0.28 + uBass * 0.55);
      col += uC4 * smoothstep(0.66, 0.96, f) * (0.12 + uBeat * 0.3);

      // Subtle luminous bloom around the cover's position
      float coverGlow = exp(-dist * 2.1) * (0.18 + uBass * 0.35 + uBeat * 0.2);
      col += mix(uC0, uC1, 0.5) * coverGlow;

      // Soft cinema vignette
      float vig = 1.0 - smoothstep(0.45, 1.45, length((uv - 0.5) * vec2(aspect, 1.0)));
      return col * (0.52 + vig * 0.48);
    }

    vec3 renderNebula(vec2 uv) {
      float aspect = uRes.x / max(1.0, uRes.y);
      vec2 p = (uv - uCoverCenter) * vec2(aspect, 1.0);
      float r = max(0.035, length(p));
      float ang = atan(p.y, p.x);

      // 3D warp tunnel coordinates
      float depth = 0.65 / r;
      float z = depth - uWarp * 1.35;
      float swirl = ang / 3.14159265 * 2.0 + sin(z * 0.25 + uTime * 0.3) * 0.22;

      float n1 = fbm(vec2(swirl * 2.2, z * 0.75));
      float n2 = fbm(vec2(swirl * 4.0 + 3.1, z * 1.35 - uTime * 0.2));

      // Volumetric nebula walls colored by artwork palette
      vec3 col = uDeep * 0.55;
      col += uC0 * pow(n1, 1.6) * (0.55 + uBass * 0.6);
      col += uC1 * pow(n2, 2.0) * (0.45 + uMid * 0.65);
      col += uC2 * smoothstep(0.58, 0.92, n1 * n2 * 1.7) * (0.5 + uHigh * 0.7);

      // Pulsing beat rings rushing out of the tunnel
      float ring = smoothstep(0.92, 1.0, sin(z * 3.8)) * (0.22 + uBeat * 0.55);
      col += mix(uC3, uC4, 0.5) * ring * smoothstep(0.08, 0.45, r);

      // Starlight streaks flying past
      vec2 starGrid = vec2(ang * 14.0, z * 2.4);
      vec2 cell = floor(starGrid);
      vec2 local = fract(starGrid) - 0.5;
      float starRand = hash(cell);
      if (starRand > 0.86) {
        float streak = exp(-abs(local.x) * 18.0) * exp(-abs(local.y) * (4.5 - min(2.5, uBass * 2.0)));
        col += uC4 * streak * (0.45 + uHigh * 0.85) * smoothstep(0.06, 0.3, r);
      }

      // Depth fog at the center vanishing point
      float centerFade = smoothstep(0.04, 0.34, r);
      col = mix(uDeep * 0.35 + uC0 * (0.14 + uBeat * 0.16), col, centerFade);
      return col * 0.82;
    }

    vec3 applySemanticEnvironment(vec3 col, vec2 uv) {
      float aspect = uRes.x / max(1.0, uRes.y);

      // 1. Ocean / Water reflection caustics across the lower half of the screen
      if (uEnv.x > 0.05) {
        float waterZone = smoothstep(0.56, 0.04, uv.y) * uEnv.x;
        if (waterZone > 0.01) {
          float wave1 = sin(uv.x * 22.0 + uTime * 1.9 + sin(uv.y * 18.0 - uTime * 2.4));
          float wave2 = cos(uv.x * 36.0 - uTime * 2.6 + uv.y * 28.0);
          float caustic = pow(max(0.0, wave1 * wave2), 2.5);
          vec3 waterCol = mix(uC0, uC4, 0.45);
          col += waterCol * caustic * waterZone * (0.18 + uBass * 0.35 + uHigh * 0.2);
          // Subtle horizon shimmer line
          float horizon = exp(-abs(uv.y - 0.38) * 28.0) * uEnv.x;
          col += uC4 * horizon * (0.08 + uMid * 0.14);
        }
      }

      // 2. Fire / Neon rising heat plumes from bottom edge
      if (uEnv.y > 0.05) {
        float heatZone = smoothstep(0.85, 0.0, uv.y) * uEnv.y;
        float plume = fbm(vec2(uv.x * 4.5 * aspect, uv.y * 3.2 - uTime * 1.45));
        float flame = smoothstep(0.46, 0.88, plume) * heatZone;
        col += mix(uC0, uC3, 0.5) * flame * (0.22 + uBass * 0.42 + uBeat * 0.25);
      }

      // 3. Starry Night / Pinpoint Cosmic Glints across the upper sky
      if (uEnv.w > 0.05) {
        float skyZone = smoothstep(0.18, 0.88, uv.y) * uEnv.w;
        vec2 sg = uv * vec2(38.0 * aspect, 38.0);
        vec2 cell = floor(sg);
        vec2 loc = fract(sg) - 0.5;
        float rnd = hash(cell);
        if (rnd > 0.91) {
          float d = length(loc);
          float tw = 0.5 + 0.5 * sin(uTime * (3.0 + rnd * 5.0) + rnd * 40.0);
          float star = exp(-d * 18.0) * tw;
          col += uC4 * star * skyZone * (0.45 + uHigh * 0.85 + uBeat * 0.3);
        }
      }

      // 4. Subtle Moody Rain Mist glow in lower screen
      if (uEnv.z > 0.05) {
        float mist = smoothstep(0.45, 0.0, uv.y) * uEnv.z;
        col += mix(uC0, uC4, 0.3) * mist * (0.08 + uMid * 0.1);
      }

      return col;
    }

    // Helper: mirror-wrap UV smoothly so expanded artwork never has harsh seams!
    vec2 mirrorUv(vec2 uv) {
      vec2 m = mod(uv, 2.0);
      return vec2(m.x > 1.0 ? 2.0 - m.x : m.x, m.y > 1.0 ? 2.0 - m.y : m.y);
    }

    // Soft 5-tap painterly blur sample of the real album cover
    vec3 sampleSoftCover(vec2 uv, float blurR) {
      vec2 u = clamp(mirrorUv(uv), 0.01, 0.99);
      vec3 c = texture2D(uCoverTex, u).rgb * 0.36;
      c += texture2D(uCoverTex, clamp(mirrorUv(uv + vec2(blurR, blurR * 0.7)), 0.01, 0.99)).rgb * 0.16;
      c += texture2D(uCoverTex, clamp(mirrorUv(uv + vec2(-blurR, blurR * 0.7)), 0.01, 0.99)).rgb * 0.16;
      c += texture2D(uCoverTex, clamp(mirrorUv(uv + vec2(blurR, -blurR * 0.7)), 0.01, 0.99)).rgb * 0.16;
      c += texture2D(uCoverTex, clamp(mirrorUv(uv + vec2(-blurR, -blurR * 0.7)), 0.01, 0.99)).rgb * 0.16;
      return c;
    }

    // Mode 3: Apple Music Full-Bleed Artwork Expansion (expands the REAL album cover across the entire screen!)
    vec3 renderExpandDream(vec2 uv) {
      if (uHasCover < 0.5) return renderFluid(uv);
      float aspect = uRes.x / max(1.0, uRes.y);
      vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
      float dist = length(p);

      // Slow liquid breathing & gentle painterly domain warp of the actual cover art
      float t = uFlow * 0.18;
      vec2 drift = vec2(
        fbm(p * 1.3 + vec2(t, -t * 0.6)) - 0.5,
        fbm(p * 1.3 + vec2(-t * 0.5 + 3.1, t * 0.7)) - 0.5
      ) * (0.14 + uBass * 0.08 + uMid * 0.05);

      // Map fullscreen smoothly to expanded cover UVs (flip Y for image coordinates)
      vec2 covUv = vec2(uv.x, 1.0 - uv.y);
      covUv = (covUv - 0.5) * vec2(0.88 - uBass * 0.05, 0.88 - uBass * 0.05) + 0.5 + drift;

      float blurAmt = 0.025 + dist * 0.045;
      vec3 art = sampleSoftCover(covUv, blurAmt);

      // Subtle living contrast & warm cinematic luminance boost on beats
      float lum = dot(art, vec3(0.299, 0.587, 0.114));
      art = mix(vec3(lum), art, 1.32 + uMid * 0.2);
      art *= (0.56 + uBass * 0.18 + uBeat * 0.1);

      // Gentle highlight bloom near the artwork center & dark vignette for crystal-clear lyrics
      float centerGlow = exp(-length((uv - uCoverCenter) * vec2(aspect, 1.0)) * 1.9);
      art += mix(uC0, uC4, 0.35) * centerGlow * (0.12 + uBeat * 0.16);
      float vig = 1.0 - smoothstep(0.42, 1.48, dist);
      return art * (0.48 + vig * 0.52);
    }

    // Mode 4: Liquid Silk Artwork Swirl (folds & swirls actual artwork colors like oil painting!)
    vec3 renderKaleidoSilk(vec2 uv) {
      if (uHasCover < 0.5) return renderFluid(uv);
      float aspect = uRes.x / max(1.0, uRes.y);
      vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
      float r = length(p);
      float ang = atan(p.y, p.x) + sin(r * 3.0 - uFlow * 0.35) * (0.45 + uMid * 0.35);
      vec2 swirlUv = vec2(cos(ang), sin(ang)) * r * (0.62 - uBass * 0.05) + 0.5;
      swirlUv.y = 1.0 - swirlUv.y;

      vec3 art = sampleSoftCover(swirlUv, 0.032 + r * 0.03);
      art = mix(art, uC0 * 0.5 + uC1 * 0.5, 0.16);
      art *= (0.52 + uBass * 0.2 + uBeat * 0.12);
      float vig = 1.0 - smoothstep(0.4, 1.45, r);
      return art * (0.45 + vig * 0.55);
    }

    // Mode 5: Cinematic Horizon (expands top of cover into living sky + bottom into shimmering reflection floor!)
    vec3 renderCinematicHorizon(vec2 uv) {
      if (uHasCover < 0.5) return renderFluid(uv);
      float aspect = uRes.x / max(1.0, uRes.y);
      float horizonY = 0.42;
      vec3 col;
      if (uv.y >= horizonY) {
        // Sky zone: smoothly stretch upper artwork with gentle cloud drift
        float sy = clamp((uv.y - horizonY) / (1.0 - horizonY), 0.0, 1.0);
        float drift = sin(sy * 4.0 + uTime * 0.35) * 0.04;
        vec2 skyUv = vec2(uv.x + drift, 0.52 - sy * 0.48);
        col = sampleSoftCover(skyUv, 0.038);
        col *= (0.52 + uMid * 0.18);
      } else {
        // Reflective floor/water zone: mirror lower artwork with animated ripples!
        float fy = clamp((horizonY - uv.y) / horizonY, 0.0, 1.0);
        float rip = sin(fy * 48.0 - uTime * 3.2 + uv.x * 14.0) * (0.012 + uBass * 0.014) * fy;
        vec2 floorUv = vec2(uv.x + rip, 0.54 + fy * 0.42);
        col = sampleSoftCover(floorUv, 0.028 + fy * 0.035);
        col *= (0.42 + uBass * 0.18) * (1.0 - fy * 0.35);
      }
      // Luminous horizon seam glow
      float seam = exp(-abs(uv.y - horizonY) * 24.0);
      col += mix(uC0, uC4, 0.5) * seam * (0.22 + uBass * 0.25 + uBeat * 0.2);
      float vig = 1.0 - smoothstep(0.5, 1.5, length((uv - 0.5) * vec2(aspect, 1.0)));
      return col * (0.55 + vig * 0.45);
    }

    // Mode 6: Void Spotlight (luxury dark exhibition with sweeping volumetric artwork spotlights!)
    vec3 renderVoidSpotlight(vec2 uv) {
      float aspect = uRes.x / max(1.0, uRes.y);
      vec2 p = (uv - uCoverCenter) * vec2(aspect, 1.0);
      float r = length(p);
      float ang = atan(p.y, p.x);

      vec3 col = uDeep * 0.45;
      for (int i = 0; i < 3; i++) {
        float fi = float(i);
        float beamAng = uTime * (0.22 + fi * 0.09) * (mod(fi, 2.0) < 0.5 ? 1.0 : -1.0) + fi * 2.1;
        float diff = abs(atan(sin(ang - beamAng), cos(ang - beamAng)));
        float cone = exp(-diff * (4.5 - uBass * 1.4)) * exp(-r * 0.85);
        vec3 bc = (i == 0) ? uC0 : (i == 1 ? uC1 : uC4);
        col += bc * cone * (0.26 + uMid * 0.28 + uBeat * 0.22);
      }
      // Soft ambient halo behind cover
      col += uC0 * exp(-r * 2.4) * (0.2 + uBass * 0.3);
      return col;
    }

    void main() {
      vec3 col;
      if (uMode == 2) col = renderNebula(vUv);
      else if (uMode == 3) col = renderExpandDream(vUv);
      else if (uMode == 4) col = renderKaleidoSilk(vUv);
      else if (uMode == 5) col = renderCinematicHorizon(vUv);
      else if (uMode == 6) col = renderVoidSpotlight(vUv);
      else col = renderFluid(vUv);

      col = applySemanticEnvironment(col, vUv);
      gl_FragColor = vec4(col, 0.94);
    }
  `;

  // --- Cover Shader: Smooth 2.5D Subject/Background Parallax + Silhouette Rim-Light + AI Cover Styles (Zero Pixel Grid!) ---
  const COVER_FRAG = `
    precision mediump float;
    varying vec2 vUv;

    uniform sampler2D uTex;
    uniform sampler2D uDepthTex;
    uniform sampler2D uMaskTex;  // R=water, G=fire/neon, B=sky/wind, A=pinpoint glints
    uniform float uTime;
    uniform float uBass;
    uniform float uMid;
    uniform float uHigh;
    uniform float uBeat;
    uniform float uReliefOn;
    uniform float uParallaxMult;
    uniform int uCoverStyle; // 0=diorama, 1=flutter, 2=liquid, 3=hologram, 4=flame, 5=glitch
    uniform vec3 uHighlight;
    uniform vec3 uAccent;

    float luma(vec3 c) {
      return dot(c, vec3(0.299, 0.587, 0.114));
    }

    float hash21(vec2 p) {
      p = fract(p * vec2(234.34, 435.345));
      p += dot(p, p + 34.23);
      return fract(p.x * p.y);
    }

    void main() {
      vec2 uv = vec2(vUv.x, 1.0 - vUv.y);

      if (uReliefOn < 0.5) {
        gl_FragColor = vec4(texture2D(uTex, clamp(uv, 0.002, 0.998)).rgb, 1.0);
        return;
      }

      // 1. True 2.5D Multi-Layer Parallax + Elastic Subject Breathing/Sway
      vec2 camOffset = vec2(
        sin(uTime * 0.72) * 0.75 + sin(uTime * 1.45) * 0.25,
        cos(uTime * 0.58) * 0.65
      ) * (0.022 + uBass * 0.016 + uMid * 0.01) * uParallaxMult;

      vec2 zoomedUv = (uv - 0.5) * 0.935 + 0.5;

      vec2 curUv = zoomedUv;
      float curDepth = texture2D(uDepthTex, clamp(curUv, 0.004, 0.996)).r;
      for (int i = 0; i < 4; i++) {
        float layerShift = (curDepth - 0.42);
        vec2 targetUv = zoomedUv - camOffset * layerShift;
        // Organic living breathing + gentle musical sway ONLY on the foreground subject!
        float fgMask = smoothstep(0.42, 0.85, curDepth);
        float breath = sin(uTime * 1.85) * 0.008 + uBass * 0.024 + uBeat * 0.018;
        vec2 sway = vec2(sin(uTime * 1.25) * 0.006 * (1.0 - curUv.y), 0.0) * (0.6 + uMid * 1.2);
        vec2 popUv = (targetUv - 0.5) * (1.0 - fgMask * breath) + 0.5 + sway * fgMask;
        curUv = mix(curUv, popUv, 0.58);
        curDepth = texture2D(uDepthTex, clamp(curUv, 0.004, 0.996)).r;
      }

      // 3. Semantic Per-Element Physics Deformation (Water, Fire/Heat, Sky/Wind!)
      vec4 sem = texture2D(uMaskTex, clamp(curUv, 0.004, 0.996));
      float mWater = sem.r;
      float mFire  = sem.g;
      float mSky   = sem.b;
      float mGlint = sem.a;

      vec2 physOffset = vec2(0.0);

      // Real animated water refraction waves on detected water/ocean zones
      if (mWater > 0.04) {
        float w1 = sin(curUv.y * 46.0 - uTime * 3.4 + curUv.x * 12.0);
        float w2 = cos(curUv.y * 74.0 - uTime * 4.8 - curUv.x * 18.0);
        physOffset.x += (w1 * 0.0048 + w2 * 0.0024) * mWater * (0.75 + uBass * 1.15);
        physOffset.y += (w1 * 0.0022) * mWater * (0.7 + uMid * 0.9);
      }

      // Rising heat-haze shimmer on detected fire / neon / glowing hot zones
      if (mFire > 0.04) {
        float hWave = sin(curUv.y * 55.0 + uTime * 7.2 + curUv.x * 24.0);
        physOffset.x += hWave * 0.0038 * mFire * (0.65 + uBass * 1.25);
        physOffset.y -= abs(hWave) * 0.0025 * mFire * (0.6 + uBeat * 1.1);
      }

      // Gentle atmospheric wind/cloud drift on detected upper sky zones
      if (mSky > 0.04) {
        float wind = sin(curUv.y * 10.0 + uTime * 0.65) * 0.0055;
        physOffset.x += (wind + sin(uTime * 0.42) * 0.004) * mSky * (0.7 + uMid * 0.8);
      }

      // 3b. AI-Directed Cover Animation Style (directly animates the album cover itself!)
      float extraChroma = 0.0;
      if (uCoverStyle == 1) {
        // FLUTTER: symmetric living wing/breath wave radiating from center axis!
        float distX = abs(curUv.x - 0.5);
        float flap = sin(uTime * 5.2 + distX * 6.0) * distX * (0.014 + uMid * 0.022 + uBeat * 0.015);
        physOffset.x += sign(curUv.x - 0.5) * flap * smoothstep(0.35, 0.8, curDepth);
        physOffset.y += cos(uTime * 5.2) * distX * 0.008 * smoothstep(0.35, 0.8, curDepth);
      } else if (uCoverStyle == 2) {
        // LIQUID: silky aquatic wave flowing across the entire cover!
        physOffset.x += sin(curUv.y * 22.0 - uTime * 2.8) * (0.006 + uBass * 0.008);
        physOffset.y += cos(curUv.x * 18.0 + uTime * 2.2) * (0.004 + uMid * 0.006);
      } else if (uCoverStyle == 4) {
        // FLAME: rising thermal heat-shimmer + upward plasma pull!
        physOffset.x += sin(curUv.y * 38.0 + uTime * 6.5) * (0.004 + uBass * 0.007) * (1.0 - curUv.y * 0.5);
      } else if (uCoverStyle == 5) {
        // GLITCH: crisp horizontal RGB digital slice on strong beats!
        if (uBeat > 0.35) {
          float band = floor(curUv.y * 18.0);
          float rShift = (hash21(vec2(band, floor(uTime * 12.0))) - 0.5) * 0.045 * uBeat;
          physOffset.x += rShift;
          extraChroma = uBeat * 0.014;
        }
      }

      vec2 finalUv = clamp(curUv + physOffset, 0.003, 0.997);
      vec3 col;

      if (extraChroma > 0.002) {
        col.r = texture2D(uTex, clamp(finalUv + vec2(extraChroma, 0.0), 0.003, 0.997)).r;
        col.g = texture2D(uTex, finalUv).g;
        col.b = texture2D(uTex, clamp(finalUv - vec2(extraChroma, 0.0), 0.003, 0.997)).b;
      } else {
        col = texture2D(uTex, finalUv).rgb;
      }

      // Holographic iridescent foil sheen for uCoverStyle == 3
      if (uCoverStyle == 3) {
        float diag = sin((finalUv.x + finalUv.y) * 9.0 - uTime * 2.2);
        vec3 holo = 0.5 + 0.5 * cos(vec3(0.0, 2.09, 4.18) + diag * 2.5 + uTime);
        float sheenBand = smoothstep(0.55, 0.98, diag);
        col += holo * sheenBand * (0.12 + uHigh * 0.24 + uBeat * 0.16);
      }

      // Subtle animated water caustic shimmer on water zones
      if (mWater > 0.08) {
        float caustic = pow(max(0.0, sin(finalUv.x * 36.0 + uTime * 2.4) * cos(finalUv.y * 44.0 - uTime * 3.1)), 3.0);
        col += uHighlight * caustic * mWater * (0.12 + uHigh * 0.25);
      }

      // Pulsing neon / fire plasma bloom on fire/neon zones
      if (mFire > 0.08) {
        float flicker = 0.72 + 0.28 * sin(uTime * 11.0 + finalUv.x * 19.0);
        col += col * mFire * flicker * (0.14 + uBass * 0.34 + uBeat * 0.28);
      }

      // 4. Subtle Background Depth-of-Field softening on bass
      float bgFactor = clamp((0.46 - curDepth) * 2.2, 0.0, 1.0);
      if (bgFactor > 0.05) {
        float bOff = (0.0028 + uBass * 0.0045) * bgFactor;
        vec3 bgBlur = (
          texture2D(uTex, clamp(finalUv + vec2(bOff, bOff), 0.003, 0.997)).rgb +
          texture2D(uTex, clamp(finalUv + vec2(-bOff, bOff), 0.003, 0.997)).rgb +
          texture2D(uTex, clamp(finalUv + vec2(bOff, -bOff), 0.003, 0.997)).rgb +
          texture2D(uTex, clamp(finalUv + vec2(-bOff, -bOff), 0.003, 0.997)).rgb
        ) * 0.25;
        col = mix(col, bgBlur * (0.94 - uBass * 0.06), bgFactor * 0.48);
      }

      // 5. Silhouette Rim-Light along Subject/Background boundary
      float de = 0.012;
      float dL = texture2D(uDepthTex, clamp(finalUv - vec2(de, 0.0), 0.003, 0.997)).r;
      float dR = texture2D(uDepthTex, clamp(finalUv + vec2(de, 0.0), 0.003, 0.997)).r;
      float dD = texture2D(uDepthTex, clamp(finalUv - vec2(0.0, de), 0.003, 0.997)).r;
      float dU = texture2D(uDepthTex, clamp(finalUv + vec2(0.0, de), 0.003, 0.997)).r;
      float silhouette = clamp(length(vec2(dL - dR, dD - dU)) * 3.8, 0.0, 1.0);
      vec3 rimCol = mix(uAccent, uHighlight, 0.55);
      col += rimCol * silhouette * (0.12 + uMid * 0.34 + uBeat * 0.28);

      // 6. Twinkling pinpoint starlight / specular glints on actual bright pinpoints!
      if (mGlint > 0.12) {
        float tw = 0.5 + 0.5 * sin(uTime * 6.5 + finalUv.x * 41.0 + finalUv.y * 29.0);
        col += uHighlight * mGlint * tw * (0.35 + uHigh * 0.75 + uBeat * 0.4);
      }

      // 7. Fine 3D surface specular highlight on foreground details
      float e = 0.004;
      float hL = luma(texture2D(uTex, clamp(finalUv - vec2(e, 0.0), 0.003, 0.997)).rgb);
      float hR = luma(texture2D(uTex, clamp(finalUv + vec2(e, 0.0), 0.003, 0.997)).rgb);
      float hD = luma(texture2D(uTex, clamp(finalUv - vec2(0.0, e), 0.003, 0.997)).rgb);
      float hU = luma(texture2D(uTex, clamp(finalUv + vec2(0.0, e), 0.003, 0.997)).rgb);
      vec3 N = normalize(vec3((hL - hR) * (2.4 + uBass * 1.8), (hD - hU) * (2.4 + uBass * 1.8), 1.0));
      vec3 L = normalize(vec3(cos(uTime * 0.65) * 0.85, sin(uTime * 0.52) * 0.85, 0.8));
      vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
      float spec = pow(max(dot(N, H), 0.0), 24.0) * (0.1 + uHigh * 0.32 + uBeat * 0.22) * (0.45 + curDepth * 0.55);

      col += uHighlight * spec;
      gl_FragColor = vec4(col, 1.0);
    }
  `;

  function compileShader(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn('[WebGL] Shader error:', gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function createProgram(gl, vertSrc, fragSrc) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vertSrc);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn('[WebGL] Link error:', gl.getProgramInfoLog(prog));
      return null;
    }
    return prog;
  }

  function setupQuad(gl, prog) {
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  }

  class BgWebGLRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.gl = canvas.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'high-performance' });
      this.ok = false;
      this.flow = 0;
      this.warp = 0;
      if (!this.gl) return;

      const gl = this.gl;
      this.prog = createProgram(gl, FULLSCREEN_VERT, BG_FRAG);
      if (!this.prog) return;
      gl.useProgram(this.prog);
      setupQuad(gl, this.prog);

      this.coverTex = gl.createTexture();
      this.hasCover = false;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.coverTex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([10, 12, 22, 255]));

      const u = (name) => gl.getUniformLocation(this.prog, name);
      this.u = {
        coverTex: u('uCoverTex'),
        hasCover: u('uHasCover'),
        res: u('uRes'),
        time: u('uTime'),
        flow: u('uFlow'),
        warp: u('uWarp'),
        bass: u('uBass'),
        mid: u('uMid'),
        high: u('uHigh'),
        beat: u('uBeat'),
        mode: u('uMode'),
        coverCenter: u('uCoverCenter'),
        deep: u('uDeep'),
        c0: u('uC0'),
        c1: u('uC1'),
        c2: u('uC2'),
        c3: u('uC3'),
        c4: u('uC4'),
        env: u('uEnv'),
      };
      gl.uniform1i(this.u.coverTex, 0);
      canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.ok = false; }, false);
      this.ok = true;
    }

    setCoverImage(img) {
      if (!this.ok || !img) return;
      const gl = this.gl;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.coverTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      this.hasCover = true;
    }

    resize(viewW, viewH) {
      if (!this.ok) return;
      // 0.5x resolution -> 4x faster fill rate, ultra-silky on GPU!
      this.canvas.width = Math.max(320, (viewW * 0.5) | 0);
      this.canvas.height = Math.max(180, (viewH * 0.5) | 0);
      this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    }

    render(dt, t, modeInt, audio, dna, coverNormX, coverNormY, bpm, env) {
      if (!this.ok || modeInt === 0) return;
      const gl = this.gl;
      const bpmMult = bpm > 50 ? bpm / 110 : 1.0;
      this.flow += dt * (0.85 + audio.sBass * 2.1 + audio.sMid * 1.1);
      this.warp += dt * (0.65 * bpmMult + audio.sEnergy * 1.85 + audio.sBeat * 0.7);

      gl.useProgram(this.prog);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.coverTex);
      gl.uniform1f(this.u.hasCover, this.hasCover ? 1.0 : 0.0);
      gl.uniform2f(this.u.res, this.canvas.width, this.canvas.height);
      gl.uniform1f(this.u.time, t);
      gl.uniform1f(this.u.flow, this.flow);
      gl.uniform1f(this.u.warp, this.warp);
      gl.uniform1f(this.u.bass, audio.sBass);
      gl.uniform1f(this.u.mid, audio.sMid);
      gl.uniform1f(this.u.high, audio.sHigh);
      gl.uniform1f(this.u.beat, audio.sBeat);
      gl.uniform1i(this.u.mode, modeInt);
      gl.uniform2f(this.u.coverCenter, coverNormX, 1.0 - coverNormY);

      const d = dna.deep;
      const p0 = dna.palette[0], p1 = dna.palette[1], p2 = dna.palette[2], p3 = dna.palette[3], p4 = dna.palette[4];
      gl.uniform3f(this.u.deep, d[0] / 255, d[1] / 255, d[2] / 255);
      gl.uniform3f(this.u.c0, p0[0] / 255, p0[1] / 255, p0[2] / 255);
      gl.uniform3f(this.u.c1, p1[0] / 255, p1[1] / 255, p1[2] / 255);
      gl.uniform3f(this.u.c2, p2[0] / 255, p2[1] / 255, p2[2] / 255);
      gl.uniform3f(this.u.c3, p3[0] / 255, p3[1] / 255, p3[2] / 255);
      gl.uniform3f(this.u.c4, p4[0] / 255, p4[1] / 255, p4[2] / 255);
      gl.uniform4f(
        this.u.env,
        env ? env.water : 0,
        env ? env.fire : 0,
        env ? env.rain : 0,
        env ? env.stars : 0
      );

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }

  class Cover3DRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' });
      this.ok = false;
      this.hasTex = false;
      if (!this.gl) return;

      const gl = this.gl;
      this.prog = createProgram(gl, FULLSCREEN_VERT, COVER_FRAG);
      if (!this.prog) return;
      gl.useProgram(this.prog);
      setupQuad(gl, this.prog);

      this.tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

      this.depthTex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.depthTex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      // Seed neutral depth texture until first artwork depth map is generated
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 128, 255]));

      this.maskTex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));

      const u = (name) => gl.getUniformLocation(this.prog, name);
      this.u = {
        tex: u('uTex'),
        depthTex: u('uDepthTex'),
        maskTex: u('uMaskTex'),
        time: u('uTime'),
        bass: u('uBass'),
        mid: u('uMid'),
        high: u('uHigh'),
        beat: u('uBeat'),
        reliefOn: u('uReliefOn'),
        parallaxMult: u('uParallaxMult'),
        coverStyle: u('uCoverStyle'),
        highlight: u('uHighlight'),
        accent: u('uAccent'),
      };
      gl.uniform1i(this.u.tex, 0);
      gl.uniform1i(this.u.depthTex, 1);
      gl.uniform1i(this.u.maskTex, 2);
      canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.ok = false; }, false);
      this.ok = true;
    }

    resize(sizePx) {
      if (!this.ok) return;
      const s = Math.max(256, Math.min(512, sizePx | 0));
      this.canvas.width = s;
      this.canvas.height = s;
      this.gl.viewport(0, 0, s, s);
    }

    setImage(img, depthCanvas, maskCanvas) {
      if (!this.ok) return;
      const gl = this.gl;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      if (depthCanvas) {
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, this.depthTex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, depthCanvas);
      }
      if (maskCanvas) {
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, maskCanvas);
      }
      this.hasTex = true;
    }

    render(t, audio, dropVal, reliefOn, highlightRGB, accentRGB, coverStyleInt = 0, parallaxMult = 1.0) {
      if (!this.ok || !this.hasTex) return;
      const gl = this.gl;
      gl.useProgram(this.prog);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.depthTex);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
      gl.uniform1f(this.u.time, t);
      gl.uniform1f(this.u.bass, audio.sBass);
      gl.uniform1f(this.u.mid, audio.sMid);
      gl.uniform1f(this.u.high, audio.sHigh);
      gl.uniform1f(this.u.beat, audio.sBeat);
      gl.uniform1f(this.u.reliefOn, reliefOn ? 1.0 : 0.0);
      gl.uniform1f(this.u.parallaxMult, parallaxMult);
      gl.uniform1i(this.u.coverStyle, coverStyleInt);
      gl.uniform3f(this.u.highlight, highlightRGB[0] / 255, highlightRGB[1] / 255, highlightRGB[2] / 255);
      const ac = accentRGB || highlightRGB;
      gl.uniform3f(this.u.accent, ac[0] / 255, ac[1] / 255, ac[2] / 255);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }

  window.ArtPulseGL = { BgWebGLRenderer, Cover3DRenderer };
})();
