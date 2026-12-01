/**
 * src/cake-scene.js
 * High-DPI 3D Abstract Luminous Particle Birthday Cake Engine
 *
 * Recreates the poetic, heirloom-luxury golden particle spiral aesthetic of the
 * reference video, reimagined as an ethereal 3-tier abstract Birthday Cake
 * crowned with floating candles of light, starburst bloom, soft celestial
 * fireworks, and 3D depth-projected orbiting wish tags.
 */

(function (global) {
  'use strict';

  const PALETTES = {
    'champagne-rose': {
      skyTop: '#060812',
      skyMid: '#0e1324',
      skyBottom: '#16111e',
      auroraA: 'rgba(136, 178, 198, 0.14)',
      auroraB: 'rgba(222, 160, 152, 0.13)',
      auroraC: 'rgba(242, 206, 134, 0.10)',
      goldBright: [255, 246, 224],
      goldMain: [248, 212, 138],
      goldDeep: [232, 168, 92],
      accentRose: [244, 172, 164],
      accentPearl: [255, 250, 242],
      flameCore: [255, 253, 240],
      flameMid: [255, 206, 114],
      flameOuter: [248, 138, 108],
      floorGlow: 'rgba(244, 194, 122, 0.22)',
      fireworkColors: [
        [255, 232, 176],
        [248, 186, 178],
        [232, 216, 255],
        [255, 212, 132],
      ],
    },
    'golden-stardust': {
      skyTop: '#050811',
      skyMid: '#0c1322',
      skyBottom: '#121218',
      auroraA: 'rgba(122, 176, 188, 0.15)',
      auroraB: 'rgba(218, 186, 118, 0.12)',
      auroraC: 'rgba(148, 182, 212, 0.10)',
      goldBright: [255, 250, 232],
      goldMain: [250, 214, 126],
      goldDeep: [228, 162, 66],
      accentRose: [255, 226, 158],
      accentPearl: [255, 252, 244],
      flameCore: [255, 254, 244],
      flameMid: [255, 212, 112],
      flameOuter: [246, 148, 76],
      floorGlow: 'rgba(248, 198, 104, 0.24)',
      fireworkColors: [
        [255, 236, 174],
        [255, 208, 118],
        [224, 236, 255],
        [255, 222, 152],
      ],
    },
  };

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function easeInOutSine(t) {
    return -(Math.cos(Math.PI * t) - 1) / 2;
  }

  function rgba(rgb, a) {
    return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a.toFixed(3)})`;
  }

  /**
   * Create a soft radial sprite on an offscreen canvas so rendering 3,000+
   * luminous stardust particles stays locked at silky 60fps even on mobile WeChat.
   */
  function createGlowSprite(rgb, size, crispCore) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    if (crispCore) {
      grad.addColorStop(0, `rgba(255,255,255,1)`);
      grad.addColorStop(0.22, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.95)`);
      grad.addColorStop(0.55, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.28)`);
      grad.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
    } else {
      grad.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.85)`);
      grad.addColorStop(0.45, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.24)`);
      grad.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    return c;
  }

  class BirthdayCakeScene {
    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.wishLayer = options.wishLayer || null;
      this.paletteKey = options.palette && PALETTES[options.palette] ? options.palette : 'champagne-rose';
      this.palette = PALETTES[this.paletteKey];
      this.isReplyMode = Boolean(options.isReplyMode);
      this.reducedMotion = Boolean(options.reducedMotion);
      this.onGenesisComplete = options.onGenesisComplete || null;
      this.onCakeTap = options.onCakeTap || null;
      this.onFireworkBurst = options.onFireworkBurst || null;

      this.width = 1;
      this.height = 1;
      this.dpr = 1;
      this.isMobileDevice = (window.innerWidth < 768) || (navigator.maxTouchPoints > 0 && window.innerWidth <= 1024);
      this.rafId = null;
      this.lastTime = 0;
      this.elapsed = 0;
      this.paused = false;

      // Genesis spiral state
      this.genesisStarted = false;
      this.genesisCompleted = false;
      this.genesisElapsed = 0;
      this.genesisDuration = 4.6; // seconds for comet spiral build
      this.starburstFlash = 0;

      // Camera / orbit interaction
      this.rotY = 0;
      this.rotVelocity = 0.24; // gentle continuous spin rad/sec
      this.targetTiltX = 0.16;
      this.tiltX = 0.16;
      this.pointerDown = false;
      this.pointerDragged = false;
      this.lastPointerX = 0;
      this.lastPointerY = 0;
      this.rippleTime = -10;

      // Particle pools
      this.stars = [];
      this.cakeParticles = [];
      this.embers = [];
      this.fireworks = [];
      this.cometTrail = [];
      this.shootingStars = [];
      this.nextFireworkAt = 6.2;

      // 3D orbiting wishes
      this.wishes = []; // { id, text, el, angle, y, radius, speed, highlightUntil }

      this._buildSprites();
      this._buildStars();
      this._buildAbstractCake();
      this._buildEmbers();
      this._bindEvents();
      this.resize();
    }

    _buildSprites() {
      const p = this.palette;
      this.sprites = {
        bright: createGlowSprite(p.goldBright, 32, true),
        gold: createGlowSprite(p.goldMain, 32, true),
        deep: createGlowSprite(p.goldDeep, 32, false),
        rose: createGlowSprite(p.accentRose, 32, true),
        pearl: createGlowSprite(p.accentPearl, 32, true),
        flameCore: createGlowSprite(p.flameCore, 48, true),
        flameMid: createGlowSprite(p.flameMid, 48, false),
        flameOuter: createGlowSprite(p.flameOuter, 48, false),
      };
    }

    _buildStars() {
      this.stars = [];
      const count = 165;
      for (let i = 0; i < count; i++) {
        this.stars.push({
          nx: Math.random(),
          ny: Math.random() * 0.86,
          size: 0.6 + Math.random() * 1.6,
          baseAlpha: 0.18 + Math.random() * 0.62,
          phase: Math.random() * Math.PI * 2,
          speed: 0.7 + Math.random() * 2.0,
          warm: Math.random() > 0.55,
        });
      }
    }

    /**
     * Sculpt a poetic, slightly abstract 3-tier Luminous Stardust Birthday Cake
     * Coordinates: y in [-1.55, +1.85], x/z radius up to ~1.92
     */
    _buildAbstractCake() {
      const pts = [];
      const add = (x, y, z, size, spriteKey, order, extra = {}) => {
        pts.push({
          bx: x,
          by: y,
          bz: z,
          size,
          sprite: spriteKey,
          order: clamp(order, 0, 1),
          phase: Math.random() * Math.PI * 2,
          twinkleSpeed: 1.4 + Math.random() * 2.8,
          driftAmp: extra.driftAmp ?? 0.012,
          kind: extra.kind || 'cake',
          candleIdx: extra.candleIdx ?? -1,
          flameHeight: extra.flameHeight ?? 0,
        });
      };

      // 1. Celestial Ground Orbit Ring (abstract cake stand halo)
      const baseRingCount = 260;
      for (let i = 0; i < baseRingCount; i++) {
        const t = i / baseRingCount;
        const theta = t * Math.PI * 2;
        const r = 1.88 + (Math.random() - 0.5) * 0.06;
        const y = -1.52 + (Math.random() - 0.5) * 0.025;
        const sprite = i % 5 === 0 ? 'bright' : 'gold';
        add(
          Math.cos(theta) * r,
          y,
          Math.sin(theta) * r,
          i % 7 === 0 ? 2.5 : 1.5,
          sprite,
          0.02 + t * 0.14,
          { driftAmp: 0.008, kind: 'ring' }
        );
      }

      // Soft scattered stardust mist around the base platter
      for (let i = 0; i < 95; i++) {
        const theta = Math.random() * Math.PI * 2;
        const r = 1.42 + Math.random() * 0.62;
        add(
          Math.cos(theta) * r,
          -1.50 + (Math.random() - 0.5) * 0.08,
          Math.sin(theta) * r,
          0.9 + Math.random() * 1.4,
          Math.random() > 0.5 ? 'deep' : 'gold',
          0.05 + Math.random() * 0.15,
          { driftAmp: 0.018, kind: 'ring' }
        );
      }

      // Helper to sculpt one abstract sculptural cake tier
      const buildTier = ({
        yBottom,
        yTop,
        rBottom,
        rTop,
        shellCount,
        rimCount,
        garlandLobes,
        garlandDepth,
        orderStart,
        orderEnd,
      }) => {
        const h = yTop - yBottom;

        // A. Ethereal spiraled cylindrical stardust shell (airy, slightly abstract)
        for (let i = 0; i < shellCount; i++) {
          const u = Math.random(); // height fraction 0..1
          const theta = Math.random() * Math.PI * 2;
          // Concentrate subtly along gentle helical light-streams for sculptural texture
          const spiralWave = Math.sin(theta * 3 + u * Math.PI * 4);
          const radialJitter = (Math.random() - 0.5) * 0.07 + spiralWave * 0.014;
          const r = lerp(rBottom, rTop, u) + radialJitter;
          const y = lerp(yBottom, yTop, u);
          const order = lerp(orderStart, orderEnd, u * 0.88 + (theta / (Math.PI * 2)) * 0.12);

          const roll = Math.random();
          let sprite = 'gold';
          let size = 1.3 + Math.random() * 1.6;
          if (roll < 0.14) {
            sprite = 'bright';
            size = 2.0 + Math.random() * 1.5;
          } else if (roll < 0.34) {
            sprite = 'rose';
            size = 1.4 + Math.random() * 1.5;
          } else if (roll < 0.52) {
            sprite = 'deep';
            size = 1.6 + Math.random() * 1.6;
          }
          add(Math.cos(theta) * r, y, Math.sin(theta) * r, size, sprite, order);
        }

        // B. Inner volumetric golden mist (gives glowing depth through semi-abstract walls)
        const innerCount = Math.floor(shellCount * 0.24);
        for (let i = 0; i < innerCount; i++) {
          const u = Math.random();
          const theta = Math.random() * Math.PI * 2;
          const r = Math.sqrt(Math.random()) * lerp(rBottom, rTop, u) * 0.84;
          const y = lerp(yBottom, yTop, u);
          const order = lerp(orderStart, orderEnd, u);
          add(
            Math.cos(theta) * r,
            y,
            Math.sin(theta) * r,
            1.4 + Math.random() * 1.7,
            Math.random() > 0.45 ? 'deep' : 'rose',
            order,
            { driftAmp: 0.02 }
          );
        }

        // C. Crisp luminous bottom & top pearl rims (defines clean cake silhouette)
        for (let i = 0; i < rimCount; i++) {
          const t = i / rimCount;
          const theta = t * Math.PI * 2;
          const isPearl = i % 4 === 0;
          // Bottom rim
          add(
            Math.cos(theta) * (rBottom + 0.015),
            yBottom,
            Math.sin(theta) * (rBottom + 0.015),
            isPearl ? 2.8 : 1.7,
            isPearl ? 'pearl' : 'gold',
            lerp(orderStart, orderEnd, 0.06 + t * 0.12),
            { driftAmp: 0.006 }
          );
          // Top rim
          add(
            Math.cos(theta) * (rTop + 0.018),
            yTop,
            Math.sin(theta) * (rTop + 0.018),
            isPearl ? 3.1 : 1.9,
            isPearl ? 'bright' : 'pearl',
            lerp(orderStart, orderEnd, 0.84 + t * 0.16),
            { driftAmp: 0.006 }
          );
        }

        // D. Flowing Silk-Light Frosting Scallops / Abstract Icing Ribbons
        const garlandCount = Math.floor(rimCount * 1.45);
        for (let i = 0; i < garlandCount; i++) {
          const t = i / garlandCount;
          const theta = t * Math.PI * 2;
          const wave = 0.5 + 0.5 * Math.sin(theta * garlandLobes);
          const y = yTop - 0.05 - wave * garlandDepth;
          const r = lerp(rBottom, rTop, clamp((y - yBottom) / h, 0, 1)) + 0.038;
          const isDropPeak = wave > 0.94;
          add(
            Math.cos(theta) * r,
            y,
            Math.sin(theta) * r,
            isDropPeak ? 3.2 : 1.85,
            isDropPeak ? 'bright' : i % 3 === 0 ? 'rose' : 'pearl',
            lerp(orderStart, orderEnd, 0.65 + t * 0.30),
            { driftAmp: 0.009 }
          );
        }

        // E. Soft sparkling top cream surface (subtle concentric rings on top of tier)
        const topSurfaceCount = Math.floor(rimCount * 0.65);
        for (let i = 0; i < topSurfaceCount; i++) {
          const theta = Math.random() * Math.PI * 2;
          const r = Math.sqrt(Math.random()) * rTop * 0.96;
          add(
            Math.cos(theta) * r,
            yTop + (Math.random() - 0.5) * 0.02,
            Math.sin(theta) * r,
            1.1 + Math.random() * 1.3,
            Math.random() > 0.4 ? 'pearl' : 'gold',
            lerp(orderStart, orderEnd, 0.88 + Math.random() * 0.12),
            { driftAmp: 0.008 }
          );
        }
      };

      // Tier 1 (Grand Base Tier — adaptive count for silky 60fps on Huawei/mobile OLEDs)
      const densityScale = this.isMobileDevice ? 0.68 : 1.0;
      buildTier({
        yBottom: -1.32,
        yTop: -0.44,
        rBottom: 1.38,
        rTop: 1.30,
        shellCount: Math.round(680 * densityScale),
        rimCount: Math.round(150 * densityScale),
        garlandLobes: 9,
        garlandDepth: 0.25,
        orderStart: 0.14,
        orderEnd: 0.44,
      });

      // Tier 2 (Middle Floating Tier — slight ethereal hover gap)
      buildTier({
        yBottom: -0.34,
        yTop: 0.34,
        rBottom: 0.96,
        rTop: 0.90,
        shellCount: Math.round(480 * densityScale),
        rimCount: Math.round(116 * densityScale),
        garlandLobes: 7,
        garlandDepth: 0.20,
        orderStart: 0.44,
        orderEnd: 0.69,
      });

      // Tier 3 (Crown Tier — graceful floating top tier)
      buildTier({
        yBottom: 0.43,
        yTop: 0.95,
        rBottom: 0.60,
        rTop: 0.56,
        shellCount: Math.round(300 * densityScale),
        rimCount: Math.round(84 * densityScale),
        garlandLobes: 5,
        garlandDepth: 0.16,
        orderStart: 0.69,
        orderEnd: 0.86,
      });

      // 2. Sculptural Abstract Ribbon Halo Spiraling Around the Entire Cake
      // Echoes the signature glowing spiral trail from the reference video!
      const ribbonCount = 240;
      for (let i = 0; i < ribbonCount; i++) {
        const t = i / ribbonCount;
        const turns = 3.2;
        const theta = t * Math.PI * 2 * turns;
        const y = lerp(-1.38, 1.02, t);
        const r = lerp(1.56, 0.66, t) + Math.sin(t * Math.PI * 6) * 0.04;
        add(
          Math.cos(theta) * r,
          y,
          Math.sin(theta) * r,
          i % 3 === 0 ? 2.7 : 1.7,
          i % 4 === 0 ? 'bright' : 'gold',
          0.16 + t * 0.72,
          { driftAmp: 0.015, kind: 'ribbon' }
        );
      }

      // 3. Five Abstract Floating Candles of Light on the Crown
      this.candles = [
        { x: 0, z: 0, yBase: 0.97, height: 0.68, hero: true },
        { x: 0.30, z: 0.12, yBase: 0.97, height: 0.44, hero: false },
        { x: -0.30, z: 0.12, yBase: 0.97, height: 0.44, hero: false },
        { x: 0.17, z: -0.27, yBase: 0.97, height: 0.48, hero: false },
        { x: -0.17, z: -0.27, yBase: 0.97, height: 0.48, hero: false },
      ];

      this.candles.forEach((c, idx) => {
        const bodyCount = c.hero ? 72 : 42;
        const cOrderStart = c.hero ? 0.90 : 0.85;
        const cOrderEnd = c.hero ? 0.99 : 0.95;

        // Slender vertical filament column of stardust
        for (let i = 0; i < bodyCount; i++) {
          const u = i / bodyCount;
          const theta = u * Math.PI * 10 + idx;
          const rad = (c.hero ? 0.036 : 0.025) * (0.55 + 0.45 * Math.random());
          add(
            c.x + Math.cos(theta) * rad,
            c.yBase + u * c.height,
            c.z + Math.sin(theta) * rad,
            c.hero ? 2.1 : 1.65,
            i % 3 === 0 ? 'pearl' : 'gold',
            lerp(cOrderStart, cOrderEnd, u * 0.85),
            { driftAmp: 0.004, kind: 'candle', candleIdx: idx }
          );
        }

        // Delicate teardrop luminous flame particles
        const flameTopY = c.yBase + c.height + 0.05;
        const flameCount = c.hero ? 34 : 20;
        for (let i = 0; i < flameCount; i++) {
          const u = Math.random(); // 0 bottom of teardrop -> 1 tip
          const teardropRadius = Math.sin(u * Math.PI) * (1 - u * 0.45) * (c.hero ? 0.085 : 0.058);
          const theta = Math.random() * Math.PI * 2;
          const r = Math.random() * teardropRadius;
          const fy = flameTopY + u * (c.hero ? 0.24 : 0.17);
          const sprite = u < 0.35 ? 'flameCore' : u < 0.72 ? 'flameMid' : 'flameOuter';
          add(
            c.x + Math.cos(theta) * r,
            fy,
            c.z + Math.sin(theta) * r,
            (c.hero ? 3.2 : 2.3) * (1.15 - u * 0.45),
            sprite,
            cOrderEnd,
            { driftAmp: 0.012, kind: 'flame', candleIdx: idx, flameHeight: u }
          );
        }
      });

      this.cakeParticles = pts;
    }

    _buildEmbers() {
      this.embers = [];
      for (let i = 0; i < 42; i++) {
        this.embers.push({
          angle: Math.random() * Math.PI * 2,
          radius: 0.2 + Math.random() * 1.55,
          y: -1.4 + Math.random() * 3.3,
          vy: 0.12 + Math.random() * 0.22,
          size: 1.0 + Math.random() * 1.8,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }

    _bindEvents() {
      this._onResize = () => this.resize();
      window.addEventListener('resize', this._onResize);

      this._onPointerDown = (e) => {
        if (e.target !== this.canvas) return;
        this.pointerDown = true;
        this.pointerDragged = false;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
      };
      this._onPointerMove = (e) => {
        if (this.width > 0 && this.height > 0) {
          const ny = (e.clientY / this.height) - 0.5;
          this.targetTiltX = clamp(0.16 + ny * 0.22, 0.04, 0.34);
        }
        if (!this.pointerDown) return;
        const dx = e.clientX - this.lastPointerX;
        const dy = e.clientY - this.lastPointerY;
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
          this.pointerDragged = true;
        }
        this.rotY += dx * 0.008;
        this.rotVelocity = clamp(dx * 0.035, -1.6, 1.6);
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
      };
      this._onPointerUp = (e) => {
        if (!this.pointerDown) return;
        const wasDrag = this.pointerDragged;
        this.pointerDown = false;
        if (!wasDrag && this.genesisCompleted) {
          this.triggerSparkleRipple(e.clientX, e.clientY);
          if (this.onCakeTap) this.onCakeTap();
        }
      };

      this.canvas.addEventListener('pointerdown', this._onPointerDown);
      window.addEventListener('pointermove', this._onPointerMove, { passive: true });
      window.addEventListener('pointerup', this._onPointerUp);
      window.addEventListener('pointercancel', this._onPointerUp);
    }

    resize() {
      const rect = this.canvas.parentElement
        ? this.canvas.parentElement.getBoundingClientRect()
        : { width: window.innerWidth, height: window.innerHeight };
      this.width = Math.max(1, rect.width);
      this.height = Math.max(1, rect.height);
      const maxDpr = this.isMobileDevice ? 1.75 : 2;
      this.dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    setPalette(paletteKey) {
      if (PALETTES[paletteKey]) {
        this.paletteKey = paletteKey;
        this.palette = PALETTES[paletteKey];
        this._buildSprites();
      }
    }

    setReplyMode(enabled) {
      this.isReplyMode = Boolean(enabled);
    }

    setPaused(paused) {
      this.paused = Boolean(paused);
    }

    start() {
      if (this.rafId) return;
      this.lastTime = performance.now();
      const loop = (now) => {
        const rawDt = (now - this.lastTime) / 1000;
        this.lastTime = now;
        const dt = Math.min(rawDt, 0.05);
        if (!this.paused) {
          this._update(dt);
        }
        this._render();
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }

    stop() {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    beginGenesis({ fast = false } = {}) {
      this.genesisStarted = true;
      this.cometTrail = [];
      if (this.reducedMotion || fast) {
        this.genesisElapsed = this.genesisDuration;
        this.genesisCompleted = true;
        this.starburstFlash = 0.65;
        this._spawnOpeningFireworks();
        if (this.onGenesisComplete) this.onGenesisComplete();
      } else {
        this.genesisElapsed = 0;
        this.genesisCompleted = false;
        this.starburstFlash = 0;
      }
    }

    setWishes(wishStrings) {
      if (!this.wishLayer) return;
      // Clean existing DOM pills atomically
      this.wishLayer.replaceChildren();
      this.wishes = [];
      const list = Array.isArray(wishStrings) ? wishStrings : [];
      list.forEach((text, i) => {
        this._createWishNode(text, i, list.length, false);
      });
    }

    addWish(text) {
      if (!this.wishLayer || !text) return;
      const idx = this.wishes.length;
      const wishObj = this._createWishNode(text, idx, idx + 1, true);
      // Launch a golden shooting star arc toward the new wish position
      this.shootingStars.push({
        startX: this.width * 0.5,
        startY: this.height * 0.82,
        targetWish: wishObj,
        progress: 0,
        duration: 0.72,
      });
      this.triggerSparkleRipple(this.width * 0.5, this.height * 0.45);
      this.launchFirework(0.26 + Math.random() * 0.48, 0.18 + Math.random() * 0.18);
    }

    _createWishNode(text, idx, total, highlight) {
      const el = document.createElement('div');
      el.className = 'wish-orbit-pill' + (highlight ? ' is-featured' : '');
      const star = document.createElement('span');
      star.className = 'wish-orbit-star';
      star.setAttribute('aria-hidden', 'true');
      star.textContent = '✦';
      const label = document.createElement('span');
      label.className = 'wish-orbit-text';
      label.textContent = text;
      el.append(star, label);
      this.wishLayer.appendChild(el);

      // Distribute vertically and angularly around the 3 cake tiers
      const goldenAngle = 2.39996;
      const angle = highlight ? -this.rotY : idx * goldenAngle + 0.4;
      const yBand = [-0.62, -0.08, 0.52, -0.95, 0.25, -0.35, 0.78];
      const y = yBand[idx % yBand.length] + ((idx % 3) - 1) * 0.08;
      const radius = 1.48 + (idx % 3) * 0.22;

      const obj = {
        text,
        el,
        angle,
        y,
        radius,
        bobPhase: Math.random() * Math.PI * 2,
        highlightUntil: highlight ? this.elapsed + 5.5 : 0,
      };
      this.wishes.push(obj);
      return obj;
    }

    triggerSparkleRipple(screenX, screenY) {
      this.rippleTime = this.elapsed;
      this.starburstFlash = Math.max(this.starburstFlash, 0.55);
      // Subtle local mini-spark burst where user tapped
      if (typeof screenX === 'number' && typeof screenY === 'number') {
        const nx = clamp(screenX / this.width, 0.1, 0.9);
        const ny = clamp(screenY / this.height, 0.1, 0.85);
        this.launchFirework(nx, ny, true);
      }
    }

    _spawnOpeningFireworks() {
      this.launchFirework(0.20, 0.24, false);
      setTimeout(() => {
        if (!this.paused) this.launchFirework(0.80, 0.22, false);
      }, 480);
      setTimeout(() => {
        if (!this.paused) this.launchFirework(0.32, 0.17, false);
      }, 1150);
    }

    launchFirework(nx, ny, softMini = false) {
      const colors = this.palette.fireworkColors;
      const color = colors[Math.floor(Math.random() * colors.length)];
      const count = softMini ? 24 : 52;
      const cx = nx * this.width;
      const cy = ny * this.height;
      const sparks = [];
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.16;
        const speed = (softMini ? 32 : 52) + Math.random() * (softMini ? 55 : 108);
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          size: softMini ? 1.4 + Math.random() * 1.2 : 1.5 + Math.random() * 1.8,
          trail: [],
        });
      }
      this.fireworks.push({
        color,
        sparks,
        age: 0,
        maxAge: softMini ? 1.15 : 1.85,
      });
      if (this.onFireworkBurst) {
        this.onFireworkBurst(softMini);
      }
    }

    _project(x, y, z) {
      const cosY = Math.cos(this.rotY);
      const sinY = Math.sin(this.rotY);
      const rx = x * cosY - z * sinY;
      const rz = x * sinY + z * cosY;

      const cosX = Math.cos(this.tiltX);
      const sinX = Math.sin(this.tiltX);
      const ry = y * cosX - rz * sinX;
      const fz = y * sinX + rz * cosX;

      const cameraDist = 6.2;
      const perspective = cameraDist / (cameraDist + fz);
      const minDim = Math.min(this.width, this.height);
      const isPortrait = this.height > this.width * 1.05;
      const scale = minDim * (isPortrait ? 0.242 : 0.172);
      const centerY = this.height * (isPortrait ? 0.485 : 0.49);

      return {
        sx: this.width * 0.5 + rx * scale * perspective,
        sy: centerY - ry * scale * perspective,
        depth: fz,
        scale: perspective,
      };
    }

    _cometPositionAt(progress) {
      // Spiral path tracing the base ring -> Tier 1 -> Tier 2 -> Tier 3 -> hero flame
      if (progress < 0.16) {
        const t = progress / 0.16;
        const theta = t * Math.PI * 2.1;
        return { x: Math.cos(theta) * 1.88, y: -1.52, z: Math.sin(theta) * 1.88 };
      }
      if (progress < 0.88) {
        const t = (progress - 0.16) / 0.72;
        const theta = Math.PI * 2.1 + t * Math.PI * 2 * 4.4;
        const y = lerp(-1.32, 0.96, t);
        let r = 1.38;
        if (t < 0.42) r = lerp(1.40, 1.30, t / 0.42);
        else if (t < 0.76) r = lerp(0.98, 0.90, (t - 0.42) / 0.34);
        else r = lerp(0.62, 0.55, (t - 0.76) / 0.24);
        return { x: Math.cos(theta) * r, y, z: Math.sin(theta) * r };
      }
      const t = (progress - 0.88) / 0.12;
      const theta = t * Math.PI * 3.0;
      const r = lerp(0.55, 0.0, easeOutCubic(t));
      const y = lerp(0.96, 1.80, easeOutCubic(t));
      return { x: Math.cos(theta) * r, y, z: Math.sin(theta) * r };
    }

    _update(dt) {
      this.elapsed += dt;

      // Smoothly damp rotation back to serene gentle auto-spin
      if (!this.pointerDown) {
        const targetSpeed = this.reducedMotion ? 0.03 : 0.20;
        this.rotVelocity = lerp(this.rotVelocity, targetSpeed, dt * 2.2);
        this.rotY += this.rotVelocity * dt;
      }
      this.tiltX = lerp(this.tiltX, this.targetTiltX, dt * 3.0);

      // Genesis spiral advancement
      if (this.genesisStarted && !this.genesisCompleted) {
        this.genesisElapsed += dt;
        const rawP = clamp(this.genesisElapsed / this.genesisDuration, 0, 1);
        const easedP = easeInOutSine(rawP);
        const comet3d = this._cometPositionAt(easedP);
        const proj = this._project(comet3d.x, comet3d.y, comet3d.z);
        this.cometTrail.push({ x: proj.sx, y: proj.sy, life: 1.0 });

        if (rawP >= 1) {
          this.genesisCompleted = true;
          this.starburstFlash = 1.0;
          this._spawnOpeningFireworks();
          this.nextFireworkAt = this.elapsed + 4.8;
          if (this.onGenesisComplete) this.onGenesisComplete();
        }
      }

      // Decay comet trail
      for (let i = this.cometTrail.length - 1; i >= 0; i--) {
        this.cometTrail[i].life -= dt * 2.2;
        if (this.cometTrail[i].life <= 0) this.cometTrail.splice(i, 1);
      }

      // Decay starburst bloom
      if (this.starburstFlash > 0) {
        this.starburstFlash = Math.max(0, this.starburstFlash - dt * 0.55);
      }

      // Floating embers
      if (!this.reducedMotion) {
        for (const e of this.embers) {
          e.y += e.vy * dt;
          e.angle += 0.16 * dt;
          if (e.y > 2.25) {
            e.y = -1.45;
            e.radius = 0.25 + Math.random() * 1.45;
          }
        }
      }

      // Ambient poetic fireworks after genesis completes
      if (this.genesisCompleted && !this.reducedMotion && this.elapsed >= this.nextFireworkAt) {
        const side = Math.random() > 0.5 ? 0.14 + Math.random() * 0.18 : 0.68 + Math.random() * 0.18;
        this.launchFirework(side, 0.16 + Math.random() * 0.22, false);
        this.nextFireworkAt = this.elapsed + 5.2 + Math.random() * 4.5;
      }

      // Update fireworks
      for (let i = this.fireworks.length - 1; i >= 0; i--) {
        const fw = this.fireworks[i];
        fw.age += dt;
        const progress = fw.age / fw.maxAge;
        if (progress >= 1) {
          this.fireworks.splice(i, 1);
          continue;
        }
        for (const s of fw.sparks) {
          s.trail.push({ x: s.x, y: s.y });
          if (s.trail.length > 5) s.trail.shift();
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.vx *= Math.pow(0.24, dt);
          s.vy = s.vy * Math.pow(0.28, dt) + 28 * dt; // soft gravity droop
          s.alpha = Math.pow(1 - progress, 1.5);
        }
      }

      // Update wish-launch shooting stars
      for (let i = this.shootingStars.length - 1; i >= 0; i--) {
        const st = this.shootingStars[i];
        st.progress += dt / st.duration;
        if (st.progress >= 1) {
          this.shootingStars.splice(i, 1);
        }
      }
    }

    _render() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const p = this.palette;

      // 1. Deep Starry Night Gradient
      const skyGrad = ctx.createRadialGradient(w * 0.5, h * 0.42, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.85);
      skyGrad.addColorStop(0, this.isReplyMode ? '#181428' : p.skyMid);
      skyGrad.addColorStop(0.55, p.skyTop);
      skyGrad.addColorStop(1, '#04050b');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      // 2. Soft Celestial Horizon Aurora Bokeh (echoing sample.mp4 upper glow band!)
      const auroraBandY = h * 0.14;
      const drift = this.reducedMotion ? 0 : Math.sin(this.elapsed * 0.25) * 26;
      const auroraSpots = [
        { x: w * 0.18 + drift, y: auroraBandY, r: Math.min(w, h) * 0.28, color: p.auroraA },
        { x: w * 0.44 - drift * 0.7, y: auroraBandY * 0.85, r: Math.min(w, h) * 0.24, color: p.auroraB },
        { x: w * 0.76 + drift * 0.5, y: auroraBandY * 1.1, r: Math.min(w, h) * 0.30, color: p.auroraC },
      ];
      for (const spot of auroraSpots) {
        const ag = ctx.createRadialGradient(spot.x, spot.y, 0, spot.x, spot.y, spot.r);
        ag.addColorStop(0, spot.color);
        ag.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = ag;
        ctx.fillRect(spot.x - spot.r, spot.y - spot.r, spot.r * 2, spot.r * 2);
      }

      // 3. Twinkling Distant Starfield
      for (const st of this.stars) {
        const twinkle = this.reducedMotion
          ? 0.85
          : 0.45 + 0.55 * Math.sin(this.elapsed * st.speed + st.phase);
        const alpha = st.baseAlpha * twinkle;
        ctx.fillStyle = st.warm
          ? `rgba(255, 240, 212, ${alpha.toFixed(3)})`
          : `rgba(218, 232, 255, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(st.nx * w, st.ny * h, st.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Delicate Poetic Fireworks (rendered behind the cake)
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const fw of this.fireworks) {
        for (const s of fw.sparks) {
          if (s.alpha <= 0.02) continue;
          if (s.trail.length > 1) {
            ctx.beginPath();
            ctx.moveTo(s.trail[0].x, s.trail[0].y);
            for (let k = 1; k < s.trail.length; k++) {
              ctx.lineTo(s.trail[k].x, s.trail[k].y);
            }
            ctx.lineTo(s.x, s.y);
            ctx.strokeStyle = rgba(fw.color, s.alpha * 0.42);
            ctx.lineWidth = s.size * 0.7;
            ctx.stroke();
          }
          ctx.fillStyle = rgba(fw.color, s.alpha * 0.92);
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      if (!this.genesisStarted) {
        return;
      }

      const genesisProgress = this.genesisCompleted
        ? 1
        : easeInOutSine(clamp(this.genesisElapsed / this.genesisDuration, 0, 1));

      // 5. Warm Ambient Floor Reflection Glow Beneath the Cake
      const floorCenter = this._project(0, -1.56, 0);
      const minDim = Math.min(w, h);
      const glowW = minDim * 0.34 * clamp(genesisProgress * 2.2, 0, 1);
      if (glowW > 4) {
        ctx.save();
        ctx.translate(floorCenter.sx, floorCenter.sy);
        ctx.scale(1.65, 0.42);
        const fg = ctx.createRadialGradient(0, 0, 0, 0, 0, glowW);
        fg.addColorStop(0, p.floorGlow);
        fg.addColorStop(0.5, 'rgba(240, 180, 108, 0.07)');
        fg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(0, 0, glowW, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 6. Soft Inner Volumetric Warm Aura Behind Cake Body
      if (genesisProgress > 0.2) {
        const bodyCenter = this._project(0, -0.1, 0);
        const auraR = minDim * 0.30 * clamp((genesisProgress - 0.15) * 1.3, 0, 1);
        const bgAura = ctx.createRadialGradient(
          bodyCenter.sx, bodyCenter.sy, 0,
          bodyCenter.sx, bodyCenter.sy, auraR
        );
        bgAura.addColorStop(0, 'rgba(248, 198, 126, 0.13)');
        bgAura.addColorStop(0.55, 'rgba(222, 146, 134, 0.05)');
        bgAura.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = bgAura;
        ctx.fillRect(bodyCenter.sx - auraR, bodyCenter.sy - auraR, auraR * 2, auraR * 2);
      }

      // 7. Render 3D Abstract Particle Birthday Cake (Additive Stardust Glow)
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      const rippleAge = this.elapsed - this.rippleTime;
      const hasRipple = rippleAge >= 0 && rippleAge < 1.8;

      for (let i = 0; i < this.cakeParticles.length; i++) {
        const pt = this.cakeParticles[i];
        if (pt.order > genesisProgress) continue;

        const reveal = clamp((genesisProgress - pt.order) / 0.08, 0, 1);
        const popBoost = reveal < 1 ? 1 + Math.sin(reveal * Math.PI) * 0.85 : 1;

        let x = pt.bx;
        let y = pt.by;
        let z = pt.bz;

        if (!this.reducedMotion) {
          if (pt.kind === 'flame') {
            // Gentle flickering organic candlelight sway
            const sway = Math.sin(this.elapsed * 5.2 + pt.candleIdx * 2.1 + pt.flameHeight * 4) * 0.022 * pt.flameHeight;
            const stretch = Math.cos(this.elapsed * 6.8 + pt.candleIdx) * 0.015 * pt.flameHeight;
            x += sway;
            y += stretch;
          } else {
            // Soft poetic breathing drift
            y += Math.sin(this.elapsed * 1.15 + pt.phase) * pt.driftAmp;
          }
        }

        // Interactive tap ripple sweeping vertically up the cake
        let rippleGlow = 0;
        if (hasRipple) {
          const waveY = lerp(-1.55, 1.9, rippleAge / 1.4);
          const dist = Math.abs(y - waveY);
          if (dist < 0.36) {
            const k = (1 - dist / 0.36) * (1 - rippleAge / 1.8);
            rippleGlow = k;
            x *= 1 + k * 0.06;
            z *= 1 + k * 0.06;
          }
        }

        const proj = this._project(x, y, z);
        // Subtle depth attenuation so front particles shine crisper than back ones
        const depthAlpha = clamp(1.18 - (proj.depth + 2.0) * 0.22, 0.34, 1.0);
        const twinkle = this.reducedMotion
          ? 0.92
          : 0.62 + 0.38 * Math.sin(this.elapsed * pt.twinkleSpeed + pt.phase);

        const alpha = clamp(reveal * depthAlpha * twinkle + rippleGlow * 0.55, 0, 1);
        if (alpha < 0.03) continue;

        const radius = pt.size * proj.scale * popBoost * (1 + rippleGlow * 0.55) * (minDim < 500 ? 1.55 : 1.75);
        const sprite = this.sprites[pt.sprite];
        ctx.globalAlpha = alpha;
        ctx.drawImage(sprite, proj.sx - radius, proj.sy - radius, radius * 2, radius * 2);
      }

      // 8. Rising Gentle Golden Embers After Cake Forms
      if (genesisProgress > 0.6) {
        const emberVis = clamp((genesisProgress - 0.6) / 0.4, 0, 1);
        for (const e of this.embers) {
          const ex = Math.cos(e.angle) * e.radius;
          const ez = Math.sin(e.angle) * e.radius;
          const proj = this._project(ex, e.y, ez);
          const fadeY = 1 - Math.abs((e.y - 0.35) / 1.95);
          const a = clamp(fadeY * 0.55 * emberVis, 0, 0.7);
          if (a <= 0.02) continue;
          const r = e.size * proj.scale * 1.9;
          ctx.globalAlpha = a;
          ctx.drawImage(this.sprites.gold, proj.sx - r, proj.sy - r, r * 2, r * 2);
        }
      }

      // 9. Genesis Golden Comet Orb & Luminous Trail (00:04-00:07 signature!)
      if (!this.genesisCompleted && this.cometTrail.length > 0) {
        for (let i = 0; i < this.cometTrail.length; i++) {
          const node = this.cometTrail[i];
          const r = 16 * node.life;
          ctx.globalAlpha = node.life * 0.65;
          ctx.drawImage(this.sprites.gold, node.x - r, node.y - r, r * 2, r * 2);
        }
        const head = this.cometTrail[this.cometTrail.length - 1];
        const hr = 36;
        ctx.globalAlpha = 1;
        ctx.drawImage(this.sprites.bright, head.x - hr, head.y - hr, hr * 2, hr * 2);
      }

      // 10. Hero Crown Starburst Lens Flare (00:08 iconic sparkle apex!)
      if (genesisProgress > 0.94) {
        const crownProj = this._project(0, 1.82, 0);
        const steadyPulse = this.reducedMotion ? 1 : 0.88 + 0.12 * Math.sin(this.elapsed * 2.8);
        const burst = this.starburstFlash;
        const flareScale = (0.36 + burst * 1.15) * steadyPulse * clamp((genesisProgress - 0.94) / 0.06, 0, 1);
        const haloR = minDim * (0.075 + burst * 0.13) * steadyPulse;

        // Soft radiant circular halo
        ctx.globalAlpha = clamp(0.26 + burst * 0.55, 0, 0.92);
        ctx.drawImage(this.sprites.flameCore, crownProj.sx - haloR, crownProj.sy - haloR, haloR * 2, haloR * 2);

        // Crisp 4-point celestial cross-flare
        const armLong = minDim * 0.115 * flareScale;
        const armShort = minDim * 0.058 * flareScale;
        ctx.globalAlpha = clamp(0.65 + burst * 0.35, 0, 1);

        const drawFlareRay = (len, widthPx, angleRad) => {
          ctx.save();
          ctx.translate(crownProj.sx, crownProj.sy);
          ctx.rotate(angleRad);
          const rg = ctx.createLinearGradient(-len, 0, len, 0);
          rg.addColorStop(0, 'rgba(255, 246, 215, 0)');
          rg.addColorStop(0.45, 'rgba(255, 246, 215, 0.78)');
          rg.addColorStop(0.5, 'rgba(255, 255, 255, 1)');
          rg.addColorStop(0.55, 'rgba(255, 246, 215, 0.78)');
          rg.addColorStop(1, 'rgba(255, 246, 215, 0)');
          ctx.fillStyle = rg;
          ctx.fillRect(-len, -widthPx / 2, len * 2, widthPx);
          ctx.restore();
        };

        drawFlareRay(armLong * 1.15, 2.2, 0);
        drawFlareRay(armLong * 0.92, 2.2, Math.PI / 2);
        drawFlareRay(armShort, 1.2, Math.PI / 4);
        drawFlareRay(armShort, 1.2, -Math.PI / 4);
      }

      // 11. Wish Shooting Star Arcs
      for (const st of this.shootingStars) {
        const t = easeOutCubic(st.progress);
        const target = this._project(
          Math.cos(st.targetWish.angle) * st.targetWish.radius,
          st.targetWish.y,
          Math.sin(st.targetWish.angle) * st.targetWish.radius
        );
        const cx = lerp(st.startX, target.sx, t) + Math.sin(t * Math.PI) * 38;
        const cy = lerp(st.startY, target.sy, t) - Math.sin(t * Math.PI) * 65;
        ctx.globalAlpha = 1 - t * 0.35;
        ctx.drawImage(this.sprites.bright, cx - 22, cy - 22, 44, 44);
      }

      ctx.restore();

      // 12. Update 3D Orbiting Wish Tag DOM Positions (crisp CJK typography + depth sorting!)
      this._renderOrbitingWishes();
    }

    _renderOrbitingWishes() {
      if (!this.wishLayer || !this.genesisCompleted || this.wishes.length === 0) return;

      for (const w of this.wishes) {
        const isFeatured = this.elapsed < w.highlightUntil;
        const bob = this.reducedMotion ? 0 : Math.sin(this.elapsed * 1.4 + w.bobPhase) * 0.06;
        // Gently orbit each wish in 3D space around the cake
        const orbitAngle = w.angle + (this.reducedMotion ? 0 : this.elapsed * 0.08);
        const wx = Math.cos(orbitAngle) * w.radius;
        const wz = Math.sin(orbitAngle) * w.radius;
        const proj = this._project(wx, w.y + bob, wz);

        // Front-facing tags are crisp & bright; tags orbiting behind the cake soften smoothly
        const frontFactor = clamp(1 - (proj.depth + 1.5) / 3.4, 0.25, 1);
        const scale = isFeatured ? 1.06 : lerp(0.82, 1.0, frontFactor);
        const opacity = isFeatured ? 1 : lerp(0.32, 0.94, frontFactor);
        const zIndex = isFeatured ? 25 : Math.round(10 + frontFactor * 10);

        // Keep orbiting wish pills comfortably inside narrow mobile viewports (no edge clipping)
        const halfW = (w.el.offsetWidth || 96) * 0.5 * scale + 12;
        const clampedX = clamp(proj.sx, halfW, Math.max(halfW, this.width - halfW));

        w.el.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${proj.sy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
        w.el.style.opacity = opacity.toFixed(3);
        w.el.style.zIndex = String(zIndex);
        if (!isFeatured && w.el.classList.contains('is-featured')) {
          w.el.classList.remove('is-featured');
        }
      }
    }

    /**
     * Draw a high-res static snapshot of the abstract particle birthday cake onto
     * an external Canvas2D context (used by src/postcard.js for the WeChat Reply Postcard!).
     */
    renderStaticCakeToContext(targetCtx, cx, cy, scale) {
      const p = this.palette;
      const savedRotY = 0.42;
      const savedTiltX = 0.16;
      const cosY = Math.cos(savedRotY);
      const sinY = Math.sin(savedRotY);
      const cosX = Math.cos(savedTiltX);
      const sinX = Math.sin(savedTiltX);

      targetCtx.save();
      targetCtx.globalCompositeOperation = 'lighter';

      // Soft floor glow
      targetCtx.save();
      targetCtx.translate(cx, cy + 1.52 * scale);
      targetCtx.scale(1.6, 0.42);
      const fg = targetCtx.createRadialGradient(0, 0, 0, 0, 0, scale * 1.45);
      fg.addColorStop(0, p.floorGlow);
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      targetCtx.fillStyle = fg;
      targetCtx.beginPath();
      targetCtx.arc(0, 0, scale * 1.45, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.restore();

      for (const pt of this.cakeParticles) {
        const rx = pt.bx * cosY - pt.bz * sinY;
        const rz = pt.bx * sinY + pt.bz * cosY;
        const ry = pt.by * cosX - rz * sinX;
        const fz = pt.by * sinX + rz * cosX;
        const persp = 6.2 / (6.2 + fz);
        const sx = cx + rx * scale * persp;
        const sy = cy - ry * scale * persp;
        const alpha = clamp(1.12 - (fz + 2.0) * 0.20, 0.35, 1.0);
        const r = pt.size * persp * (scale / 160) * 1.85;
        targetCtx.globalAlpha = alpha;
        targetCtx.drawImage(this.sprites[pt.sprite], sx - r, sy - r, r * 2, r * 2);
      }

      // Crown starburst
      const crownSy = cy - (1.82 * cosX) * scale;
      const haloR = scale * 0.56;
      targetCtx.globalAlpha = 0.65;
      targetCtx.drawImage(this.sprites.flameCore, cx - haloR, crownSy - haloR, haloR * 2, haloR * 2);

      const drawRay = (len, wPx, angle) => {
        targetCtx.save();
        targetCtx.translate(cx, crownSy);
        targetCtx.rotate(angle);
        const rg = targetCtx.createLinearGradient(-len, 0, len, 0);
        rg.addColorStop(0, 'rgba(255,246,215,0)');
        rg.addColorStop(0.5, 'rgba(255,255,255,0.95)');
        rg.addColorStop(1, 'rgba(255,246,215,0)');
        targetCtx.fillStyle = rg;
        targetCtx.fillRect(-len, -wPx / 2, len * 2, wPx);
        targetCtx.restore();
      };
      drawRay(scale * 0.78, 3, 0);
      drawRay(scale * 0.62, 3, Math.PI / 2);
      drawRay(scale * 0.36, 1.8, Math.PI / 4);
      drawRay(scale * 0.36, 1.8, -Math.PI / 4);

      targetCtx.restore();
    }

    /**
     * Render a collector-grade HD Poster PNG of the main 3D Birthday Cake stage
     * (starry aurora cosmos + symmetrical fireworks + glowing 3D particle cake +
     * wishes + calligraphic Happy Birthday header, zero cluttered UI buttons).
     * Supports 'portrait' (1080x1920 phone wallpaper) & 'landscape' (1920x1200).
     */
    renderPosterCanvas({
      ratio = 'portrait',
      headline = 'Happy Birthday',
      subtitle = '',
      wishes = [],
      footerText = 'BIRTHDAY POST · 生日星光邮局',
    } = {}) {
      const isPortrait = ratio !== 'landscape';
      const W = isPortrait ? 1080 : 1920;
      const H = isPortrait ? 1920 : 1200;
      const p = this.palette;

      const out = document.createElement('canvas');
      out.width = W;
      out.height = H;
      const ctx = out.getContext('2d');

      const SERIF = '"Songti SC","STSong","Noto Serif CJK SC","Source Han Serif SC","HarmonyOS Sans SC","PingFang SC",Georgia,serif';
      const DISPLAY = '"Snell Roundhand","Baskerville","Palatino Linotype","Book Antiqua",Georgia,serif';

      // 1. Deep Starry Night Gradient
      const sky = ctx.createRadialGradient(W * 0.5, H * 0.45, 0, W * 0.5, H * 0.5, Math.max(W, H) * 0.85);
      sky.addColorStop(0, p.skyMid);
      sky.addColorStop(0.56, p.skyTop);
      sky.addColorStop(1, '#04050b');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // 2. Ethereal Upper Horizon Aurora Bokeh
      const auroraSpots = [
        { x: W * 0.20, y: H * 0.16, r: Math.min(W, H) * 0.36, c: p.auroraA },
        { x: W * 0.50, y: H * 0.14, r: Math.min(W, H) * 0.34, c: p.auroraB },
        { x: W * 0.80, y: H * 0.18, r: Math.min(W, H) * 0.38, c: p.auroraC },
      ];
      for (const s of auroraSpots) {
        const ag = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
        ag.addColorStop(0, s.c);
        ag.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = ag;
        ctx.fillRect(s.x - s.r, s.y - s.r, s.r * 2, s.r * 2);
      }

      // 3. Crisp Distant Starfield (deterministic balanced placement)
      for (let i = 0; i < 190; i++) {
        const sx = ((i * 197.31) % 1) * W;
        const sy = ((i * 83.17) % 1) * H * 0.92;
        const sr = 0.9 + ((i * 13.7) % 2.1);
        const sa = 0.25 + ((i * 29.3) % 0.65);
        ctx.fillStyle = i % 2 === 0
          ? `rgba(255, 240, 212, ${sa.toFixed(2)})`
          : `rgba(216, 232, 255, ${sa.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Delicate Poetic Celestial Fireworks Left & Right
      const drawStaticFirework = (fx, fy, maxR, rgb, rays) => {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < rays; i++) {
          const a = (i / rays) * Math.PI * 2 + (i % 3) * 0.05;
          const len = maxR * (0.62 + ((i * 17.3) % 0.42));
          const x1 = fx + Math.cos(a) * len * 0.24;
          const y1 = fy + Math.sin(a) * len * 0.24;
          const x2 = fx + Math.cos(a) * len;
          const y2 = fy + Math.sin(a) * len + len * 0.09;

          const lg = ctx.createLinearGradient(x1, y1, x2, y2);
          lg.addColorStop(0, rgba(rgb, 0));
          lg.addColorStop(1, rgba(rgb, 0.72));
          ctx.strokeStyle = lg;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();

          ctx.fillStyle = rgba(rgb, 0.94);
          ctx.beginPath();
          ctx.arc(x2, y2, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      };

      if (isPortrait) {
        drawStaticFirework(W * 0.19, H * 0.28, 128, p.fireworkColors[0], 34);
        drawStaticFirework(W * 0.82, H * 0.25, 112, p.fireworkColors[1], 30);
      } else {
        drawStaticFirework(W * 0.18, H * 0.29, 155, p.fireworkColors[0], 38);
        drawStaticFirework(W * 0.82, H * 0.26, 145, p.fireworkColors[1], 36);
      }

      // 5. Hairline Champagne-Gold Collector Frame
      const pad = isPortrait ? 44 : 42;
      ctx.save();
      ctx.strokeStyle = 'rgba(232, 190, 118, 0.26)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);
      ctx.strokeStyle = 'rgba(232, 190, 118, 0.12)';
      ctx.lineWidth = 1;
      ctx.strokeRect(pad + 12, pad + 12, W - (pad + 12) * 2, H - (pad + 12) * 2);
      ctx.restore();

      // 6. Luminous 3D Abstract Birthday Cake Centerpiece
      const cakeCx = W * 0.5;
      const cakeCy = isPortrait ? H * 0.575 : H * 0.585;
      const cakeScale = isPortrait ? 245 : 228;

      // Soft warm volumetric aura behind cake
      const auraR = cakeScale * 1.9;
      const bgAura = ctx.createRadialGradient(cakeCx, cakeCy, 0, cakeCx, cakeCy, auraR);
      bgAura.addColorStop(0, 'rgba(248, 198, 126, 0.14)');
      bgAura.addColorStop(0.55, 'rgba(222, 146, 134, 0.05)');
      bgAura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bgAura;
      ctx.fillRect(cakeCx - auraR, cakeCy - auraR, auraR * 2, auraR * 2);

      this.renderStaticCakeToContext(ctx, cakeCx, cakeCy, cakeScale);

      // 7. Floating Orbiting Wish Star-Pills
      const cleanWishes = (Array.isArray(wishes) ? wishes : []).filter(Boolean).slice(0, 6);
      if (cleanWishes.length > 0) {
        const slotsPortrait = [
          { x: W * 0.24, y: H * 0.44 },
          { x: W * 0.77, y: H * 0.47 },
          { x: W * 0.22, y: H * 0.68 },
          { x: W * 0.78, y: H * 0.65 },
          { x: W * 0.50, y: H * 0.80 },
          { x: W * 0.50, y: H * 0.34 },
        ];
        const slotsLandscape = [
          { x: W * 0.25, y: H * 0.48 },
          { x: W * 0.75, y: H * 0.46 },
          { x: W * 0.23, y: H * 0.68 },
          { x: W * 0.77, y: H * 0.67 },
          { x: W * 0.32, y: H * 0.80 },
          { x: W * 0.68, y: H * 0.80 },
        ];
        const slots = isPortrait ? slotsPortrait : slotsLandscape;

        ctx.save();
        ctx.font = `400 ${isPortrait ? 28 : 26}px ${SERIF}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        cleanWishes.forEach((wishText, i) => {
          const slot = slots[i % slots.length];
          const label = `✦ ${wishText.length > 14 ? wishText.slice(0, 13) + '…' : wishText}`;
          const tw = ctx.measureText(label).width;
          const pw = tw + 46;
          const ph = 56;
          const px = clamp(slot.x, pad + pw / 2 + 16, W - pad - pw / 2 - 16);
          const py = slot.y;
          const r = ph / 2;

          ctx.beginPath();
          ctx.moveTo(px - pw / 2 + r, py - ph / 2);
          ctx.arcTo(px + pw / 2, py - ph / 2, px + pw / 2, py + ph / 2, r);
          ctx.arcTo(px + pw / 2, py + ph / 2, px - pw / 2, py + ph / 2, r);
          ctx.arcTo(px - pw / 2, py + ph / 2, px - pw / 2, py - ph / 2, r);
          ctx.arcTo(px - pw / 2, py - ph / 2, px + pw / 2, py - ph / 2, r);
          ctx.closePath();

          ctx.fillStyle = 'rgba(18, 16, 30, 0.82)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(244, 208, 138, 0.54)';
          ctx.lineWidth = 1.6;
          ctx.stroke();

          ctx.fillStyle = '#fff3da';
          ctx.fillText(label, px, py + 1);
        });
        ctx.restore();
      }

      // 8. Editorial Top Masthead ("Happy Birthday" + Chinese Subtitle)
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const headY = isPortrait ? 198 : 132;
      ctx.shadowColor = 'rgba(248, 206, 124, 0.48)';
      ctx.shadowBlur = 28;
      ctx.fillStyle = '#fff4dc';
      ctx.font = `italic 400 ${isPortrait ? 104 : 96}px ${DISPLAY}`;
      ctx.fillText(headline, W * 0.5, headY);

      ctx.shadowBlur = 12;
      ctx.shadowColor = 'rgba(4, 6, 14, 0.9)';
      ctx.fillStyle = 'rgba(247, 232, 202, 0.90)';
      ctx.font = `400 ${isPortrait ? 34 : 30}px ${SERIF}`;
      ctx.fillText(subtitle, W * 0.5, headY + (isPortrait ? 78 : 66));

      // Subtle Poetic Footer
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(242, 214, 162, 0.58)';
      ctx.font = `400 ${isPortrait ? 24 : 22}px ${SERIF}`;
      ctx.fillText(footerText, W * 0.5, H - (isPortrait ? 92 : 76));
      ctx.restore();

      return {
        canvas: out,
        dataUrl: out.toDataURL('image/png'),
        toBlob: () =>
          new Promise((resolve) => {
            out.toBlob((blob) => resolve(blob), 'image/png');
          }),
      };
    }

    destroy() {
      this.stop();
      window.removeEventListener('resize', this._onResize);
      this.canvas.removeEventListener('pointerdown', this._onPointerDown);
      window.removeEventListener('pointermove', this._onPointerMove);
      window.removeEventListener('pointerup', this._onPointerUp);
      window.removeEventListener('pointercancel', this._onPointerUp);
    }
  }

  global.BirthdayCakeScene = BirthdayCakeScene;
})(window);
