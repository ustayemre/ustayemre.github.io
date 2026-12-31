/**
 * HiDPI 2D Particle Wordmark Engine
 * - Rasterizes the wordmark cleanly offscreen and samples particles inside glyphs
 * - Fluid spring attraction + pointer repulsion + prismatic color shift
 * - Click shockwaves, ambient organic shimmer, modal calm mode, and TR/EN reboot sequence
 */
(function () {
  const PRISM_STOPS = [
    [125, 211, 252], // #7dd3fc (ice blue)
    [196, 181, 253], // #c4b5fd (soft lavender)
    [245, 184, 224]  // #f5b8e0 (pearl pink)
  ];

  const SILVER_BRIGHT = [255, 255, 255];
  const SILVER_MUTED = [214, 220, 234];

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function samplePrismaticRgb(normX) {
    const t = clamp(normX, 0, 1);
    if (t <= 0.5) {
      const k = t * 2;
      return [
        Math.round(lerp(PRISM_STOPS[0][0], PRISM_STOPS[1][0], k)),
        Math.round(lerp(PRISM_STOPS[0][1], PRISM_STOPS[1][1], k)),
        Math.round(lerp(PRISM_STOPS[0][2], PRISM_STOPS[1][2], k))
      ];
    }
    const k = (t - 0.5) * 2;
    return [
      Math.round(lerp(PRISM_STOPS[1][0], PRISM_STOPS[2][0], k)),
      Math.round(lerp(PRISM_STOPS[1][1], PRISM_STOPS[2][1], k)),
      Math.round(lerp(PRISM_STOPS[1][2], PRISM_STOPS[2][2], k))
    ];
  }

  class ParticleWordmark {
    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d", { alpha: true });
      this.wordmark = options.wordmark || "ustayemre";
      this.onMetrics = typeof options.onMetrics === "function" ? options.onMetrics : null;

      this.width = 0;
      this.height = 0;
      this.dpr = 1;
      this.centerX = 0;
      this.centerY = 0;
      this.isMobile = false;

      this.glyphPoints = [];
      this.particles = [];
      this.shockwaves = [];

      this.pointer = { x: 0, y: 0, active: false };
      this.calm = false;
      this.mode = "idle"; // 'idle' | 'assemble' | 'burst'
      this.assembleElapsed = 0;

      this.reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      this.reducedMotion = this.reducedMotionQuery.matches;

      this.rafId = 0;
      this.lastFrameTime = 0;
      this.resizeTimer = 0;
      this.rebootTimers = [];

      this.handlePointerMove = this.handlePointerMove.bind(this);
      this.handlePointerLeave = this.handlePointerLeave.bind(this);
      this.handleTouchStart = this.handleTouchStart.bind(this);
      this.handleTouchMove = this.handleTouchMove.bind(this);
      this.handleTouchEnd = this.handleTouchEnd.bind(this);
      this.handleResize = this.handleResize.bind(this);
      this.handleMotionChange = this.handleMotionChange.bind(this);
      this.tick = this.tick.bind(this);

      this.bindEvents();
      this.measureAndPopulate();
    }

    bindEvents() {
      window.addEventListener("mousemove", this.handlePointerMove, { passive: true });
      window.addEventListener("mouseleave", this.handlePointerLeave);
      window.addEventListener("blur", this.handlePointerLeave);

      this.canvas.addEventListener("touchstart", this.handleTouchStart, { passive: true });
      this.canvas.addEventListener("touchmove", this.handleTouchMove, { passive: false });
      this.canvas.addEventListener("touchend", this.handleTouchEnd);
      this.canvas.addEventListener("touchcancel", this.handleTouchEnd);

      window.addEventListener("resize", this.handleResize);

      if (typeof this.reducedMotionQuery.addEventListener === "function") {
        this.reducedMotionQuery.addEventListener("change", this.handleMotionChange);
      }
    }

    destroy() {
      cancelAnimationFrame(this.rafId);
      clearTimeout(this.resizeTimer);
      this.rebootTimers.forEach(clearTimeout);

      window.removeEventListener("mousemove", this.handlePointerMove);
      window.removeEventListener("mouseleave", this.handlePointerLeave);
      window.removeEventListener("blur", this.handlePointerLeave);

      this.canvas.removeEventListener("touchstart", this.handleTouchStart);
      this.canvas.removeEventListener("touchmove", this.handleTouchMove);
      this.canvas.removeEventListener("touchend", this.handleTouchEnd);
      this.canvas.removeEventListener("touchcancel", this.handleTouchEnd);

      window.removeEventListener("resize", this.handleResize);

      if (typeof this.reducedMotionQuery.removeEventListener === "function") {
        this.reducedMotionQuery.removeEventListener("change", this.handleMotionChange);
      }
    }

    handleMotionChange(e) {
      this.reducedMotion = e.matches;
      if (this.reducedMotion) {
        this.particles.forEach((p) => {
          p.x = p.baseX;
          p.y = p.baseY;
          p.vx = 0;
          p.vy = 0;
          p.shimmerAlpha = 1;
        });
        this.shockwaves = [];
      }
    }

    handlePointerMove(e) {
      this.pointer.x = e.clientX;
      this.pointer.y = e.clientY;
      this.pointer.active = true;
    }

    handlePointerLeave() {
      this.pointer.active = false;
    }

    handleTouchStart(e) {
      if (e.touches.length > 0) {
        this.pointer.x = e.touches[0].clientX;
        this.pointer.y = e.touches[0].clientY;
        this.pointer.active = true;
      }
    }

    handleTouchMove(e) {
      if (e.touches.length > 0) {
        e.preventDefault();
        this.pointer.x = e.touches[0].clientX;
        this.pointer.y = e.touches[0].clientY;
        this.pointer.active = true;
      }
    }

    handleTouchEnd() {
      this.pointer.active = false;
    }

    handleResize() {
      clearTimeout(this.resizeTimer);
      this.resizeTimer = setTimeout(() => {
        this.measureAndPopulate();
      }, 120);
    }

    measureAndPopulate() {
      const rect = this.canvas.getBoundingClientRect();
      this.width = Math.max(1, Math.round(rect.width || window.innerWidth));
      this.height = Math.max(1, Math.round(rect.height || window.innerHeight));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.isMobile = this.width < 640;

      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      this.centerX = this.width * 0.5;
      this.centerY = this.height * 0.45;

      this.rasterizeGlyphMask();
      this.populateParticles();
    }

    rasterizeGlyphMask() {
      const offscreen = document.createElement("canvas");
      offscreen.width = this.width;
      offscreen.height = this.height;
      const octx = offscreen.getContext("2d", { willReadFrequently: true });

      const maxWordWidth = Math.min(this.width * 0.88, 990);
      let fontSize = clamp(Math.round(this.width * 0.165), 48, 200);
      const fontFamily = '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

      octx.textAlign = "center";
      octx.textBaseline = "middle";
      octx.font = `900 ${fontSize}px ${fontFamily}`;
      const measured = octx.measureText(this.wordmark);
      if (measured.width > maxWordWidth) {
        fontSize = clamp(Math.floor(fontSize * (maxWordWidth / measured.width)), 44, 200);
        octx.font = `900 ${fontSize}px ${fontFamily}`;
      }

      const finalMetrics = octx.measureText(this.wordmark);
      octx.fillStyle = "#ffffff";
      octx.fillText(this.wordmark, this.centerX, this.centerY);

      const img = octx.getImageData(0, 0, this.width, this.height);
      const data = img.data;
      const points = [];
      let maxGlyphY = 0;

      // Collect logical pixel coordinates inside the rendered glyphs for O(1) particle sampling
      for (let y = 0; y < this.height; y++) {
        const rowOffset = y * this.width;
        for (let x = 0; x < this.width; x++) {
          if (data[(rowOffset + x) * 4 + 3] > 128) {
            points.push({ x, y });
            if (y > maxGlyphY) maxGlyphY = y;
          }
        }
      }

      this.glyphPoints = points;

      const wordmarkBottom =
        maxGlyphY > 0
          ? maxGlyphY + 2
          : this.centerY + (finalMetrics.actualBoundingBoxDescent || fontSize * 0.48);

      if (this.onMetrics) {
        this.onMetrics({
          fontSize,
          wordmarkWidth: finalMetrics.width,
          wordmarkBottom,
          viewportHeight: this.height
        });
      }
    }

    pickGlyphPoint() {
      if (this.glyphPoints.length === 0) {
        return { x: this.centerX, y: this.centerY };
      }
      const pt = this.glyphPoints[(Math.random() * this.glyphPoints.length) | 0];
      return {
        x: pt.x + (Math.random() - 0.5) * 0.85,
        y: pt.y + (Math.random() - 0.5) * 0.85
      };
    }

    createParticle(point, scattered) {
      const normX = clamp(point.x / Math.max(1, this.width), 0, 1);
      const silverMix = Math.random();
      const restR = Math.round(lerp(SILVER_MUTED[0], SILVER_BRIGHT[0], silverMix));
      const restG = Math.round(lerp(SILVER_MUTED[1], SILVER_BRIGHT[1], silverMix));
      const restB = Math.round(lerp(SILVER_MUTED[2], SILVER_BRIGHT[2], silverMix));
      const prism = samplePrismaticRgb(normX);

      let startX = point.x;
      let startY = point.y;
      let colorMix = 0;

      if (scattered) {
        const angle = Math.random() * Math.PI * 2;
        const spread = 80 + Math.random() * Math.max(this.width, this.height) * 0.52;
        startX = this.centerX + Math.cos(angle) * spread;
        startY = this.centerY + Math.sin(angle) * spread * 0.72;
        colorMix = 0.72 + Math.random() * 0.28;
      }

      const maxLife = 85 + Math.random() * 145;
      return {
        x: startX,
        y: startY,
        baseX: point.x,
        baseY: point.y,
        vx: 0,
        vy: 0,
        size: 0.8 + Math.random() * 1.15,
        baseAlpha: 0.68 + Math.random() * 0.32,
        shimmerAlpha: 1,
        restR,
        restG,
        restB,
        prismR: prism[0],
        prismG: prism[1],
        prismB: prism[2],
        colorMix,
        life: Math.random() * maxLife,
        maxLife,
        staggerDelay: clamp(normX * 0.65 + Math.random() * 0.35, 0, 1)
      };
    }

    populateParticles(scattered = false) {
      const areaRatio = (this.width * this.height) / 2073600;
      const targetCount = clamp(Math.round(6200 * Math.sqrt(areaRatio)), 2600, 7000);
      const list = new Array(targetCount);

      for (let i = 0; i < targetCount; i++) {
        list[i] = this.createParticle(this.pickGlyphPoint(), scattered);
      }
      this.particles = list;
    }

    start() {
      if (this.rafId) return;
      this.lastFrameTime = performance.now();
      this.rafId = requestAnimationFrame(this.tick);
    }

    bootScatterIn() {
      if (this.reducedMotion) {
        this.mode = "idle";
        this.start();
        return;
      }

      this.populateParticles(true);
      this.mode = "assemble";
      this.assembleElapsed = 0;
      this.start();
    }

    triggerShockwave(clientX, clientY) {
      if (this.reducedMotion || this.calm || this.mode === "burst") return;

      const rect = this.canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;

      this.shockwaves.push({
        x,
        y,
        radius: 6,
        maxRadius: Math.max(this.width, this.height) * 0.72,
        speed: this.isMobile ? 9.5 : 12.5,
        thickness: this.isMobile ? 48 : 64,
        strength: this.isMobile ? 12 : 16,
        life: 1
      });
    }

    setCalm(isCalm) {
      this.calm = Boolean(isCalm);
    }

    rebootSequence(onMidpoint, onReveal, onComplete) {
      this.rebootTimers.forEach(clearTimeout);
      this.rebootTimers = [];

      if (this.reducedMotion) {
        if (typeof onMidpoint === "function") onMidpoint();
        if (typeof onReveal === "function") onReveal();
        if (typeof onComplete === "function") onComplete();
        return;
      }

      this.mode = "burst";
      this.shockwaves = [];

      // Disperse particles outward with radial swirl & prismatic glow
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const dx = p.x - this.centerX;
        const dy = p.y - this.centerY;
        const dist = Math.hypot(dx, dy) || 1;
        const angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.55;
        const speed = 6 + Math.random() * 14 + clamp(160 / (dist + 40), 0, 6);

        p.vx = Math.cos(angle) * speed;
        p.vy = Math.sin(angle) * speed;
        p.colorMix = 0.85 + Math.random() * 0.15;
      }

      const midpointTimer = setTimeout(() => {
        if (typeof onMidpoint === "function") onMidpoint();

        // Assign fresh glyph targets & subtle left-to-right assembly wave
        for (let i = 0; i < this.particles.length; i++) {
          const p = this.particles[i];
          const pt = this.pickGlyphPoint();
          const normX = clamp(pt.x / Math.max(1, this.width), 0, 1);
          const prism = samplePrismaticRgb(normX);

          p.baseX = pt.x;
          p.baseY = pt.y;
          p.prismR = prism[0];
          p.prismG = prism[1];
          p.prismB = prism[2];
          p.staggerDelay = clamp(normX * 0.6 + Math.random() * 0.4, 0, 1);
        }

        this.mode = "assemble";
        this.assembleElapsed = 0;
      }, 420);

      const revealTimer = setTimeout(() => {
        if (typeof onReveal === "function") onReveal();
      }, 760);

      const finishTimer = setTimeout(() => {
        this.mode = "idle";
        if (typeof onComplete === "function") onComplete();
      }, 1280);

      this.rebootTimers.push(midpointTimer, revealTimer, finishTimer);
    }

    tick(now) {
      const dt = Math.min((now - this.lastFrameTime) / 16.6667, 2.5);
      this.lastFrameTime = now;

      this.update(dt);
      this.render();

      this.rafId = requestAnimationFrame(this.tick);
    }

    update(dt) {
      if (this.mode === "assemble") {
        this.assembleElapsed += dt * 16.6667;
        if (this.assembleElapsed > 1150) {
          this.mode = "idle";
        }
      }

      const radius = this.isMobile ? 160 : 230;
      const pointerActive = this.pointer.active && !this.calm && !this.reducedMotion && this.mode !== "burst";
      const px = this.pointer.x;
      const py = this.pointer.y;

      // Advance active shockwaves
      for (let w = this.shockwaves.length - 1; w >= 0; w--) {
        const wave = this.shockwaves[w];
        wave.radius += wave.speed * dt;
        wave.life = clamp(1 - wave.radius / wave.maxRadius, 0, 1);
        if (wave.radius >= wave.maxRadius) {
          this.shockwaves.splice(w, 1);
        }
      }

      const particles = this.particles;
      const count = particles.length;
      const springK = this.mode === "assemble" ? 0.088 : 0.082;
      const damping = this.mode === "burst" ? 0.96 : 0.8;

      for (let i = 0; i < count; i++) {
        const p = particles[i];

        if (this.reducedMotion) {
          if (this.pointer.active && !this.calm) {
            const dist = Math.hypot(px - p.baseX, py - p.baseY);
            const targetMix = dist < radius ? Math.pow((radius - dist) / radius, 1.35) : 0;
            p.colorMix += (targetMix - p.colorMix) * 0.14 * dt;
          } else {
            p.colorMix += (0 - p.colorMix) * 0.14 * dt;
          }
          continue;
        }

        if (this.mode === "burst") {
          p.vx *= Math.pow(damping, dt);
          p.vy *= Math.pow(damping, dt);
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          continue;
        }

        // During assemble, hold each particle briefly by its stagger delay for an organic sweep
        const unlocked = this.mode !== "assemble" || this.assembleElapsed >= p.staggerDelay * 360;

        if (unlocked) {
          const ax = (p.baseX - p.x) * springK;
          const ay = (p.baseY - p.y) * springK;
          p.vx += ax * dt;
          p.vy += ay * dt;
        } else {
          // Gentle drift while waiting for stagger
          p.vx *= 0.98;
          p.vy *= 0.98;
        }

        let targetColorMix = 0;

        // Pointer radial repulsion + tiny swirl + prismatic shift
        if (pointerActive && unlocked) {
          const dx = p.x - px;
          const dy = p.y - py;
          const distSq = dx * dx + dy * dy;

          if (distSq < radius * radius && distSq > 0.001) {
            const dist = Math.sqrt(distSq);
            const falloff = Math.pow((radius - dist) / radius, 1.35);
            const nx = dx / dist;
            const ny = dy / dist;
            const impulse = falloff * (this.isMobile ? 4.2 : 5.4) * dt;

            p.vx += nx * impulse - ny * impulse * 0.08;
            p.vy += ny * impulse + nx * impulse * 0.08;
            targetColorMix = Math.max(targetColorMix, clamp(falloff * 1.35, 0, 1));
          }
        }

        // Shockwave ring impulse
        if (this.shockwaves.length > 0 && unlocked) {
          for (let w = 0; w < this.shockwaves.length; w++) {
            const wave = this.shockwaves[w];
            const dx = p.x - wave.x;
            const dy = p.y - wave.y;
            const dist = Math.hypot(dx, dy);
            const delta = Math.abs(dist - wave.radius);

            if (delta < wave.thickness && dist > 0.1) {
              const band = (1 - delta / wave.thickness) * wave.life;
              const impulse = band * wave.strength * 0.32 * dt;
              p.vx += (dx / dist) * impulse;
              p.vy += (dy / dist) * impulse;
              targetColorMix = Math.max(targetColorMix, clamp(band * 1.4, 0, 1));
            }
          }
        }

        const dampFactor = Math.pow(damping, dt);
        p.vx *= dampFactor;
        p.vy *= dampFactor;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        // Ambient living shimmer inside glyph mask when calm is off
        if (this.mode === "idle" && !this.calm) {
          p.life -= dt;
          if (p.life <= 0) {
            const pt = this.pickGlyphPoint();
            const normX = clamp(pt.x / Math.max(1, this.width), 0, 1);
            const prism = samplePrismaticRgb(normX);

            p.baseX = pt.x;
            p.baseY = pt.y;
            p.x = pt.x;
            p.y = pt.y;
            p.vx = 0;
            p.vy = 0;
            p.prismR = prism[0];
            p.prismG = prism[1];
            p.prismB = prism[2];
            p.maxLife = 85 + Math.random() * 145;
            p.life = p.maxLife;
            p.shimmerAlpha = 0.08;
          }
        }

        if (p.shimmerAlpha < 1) {
          p.shimmerAlpha = Math.min(1, p.shimmerAlpha + 0.06 * dt);
        }

        const colorRate = targetColorMix > p.colorMix ? 0.24 : 0.075;
        p.colorMix += (targetColorMix - p.colorMix) * clamp(colorRate * dt, 0, 1);
      }
    }

    render() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);

      // Draw gossamer shockwave rings behind particles
      for (let w = 0; w < this.shockwaves.length; w++) {
        const wave = this.shockwaves[w];
        const alpha = wave.life * 0.22;
        if (alpha <= 0.005) continue;

        ctx.beginPath();
        ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(196, 181, 253, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }

      const particles = this.particles;
      const count = particles.length;

      for (let i = 0; i < count; i++) {
        const p = particles[i];
        const mix = p.colorMix;

        const r = mix < 0.01 ? p.restR : Math.round(lerp(p.restR, p.prismR, mix));
        const g = mix < 0.01 ? p.restG : Math.round(lerp(p.restG, p.prismG, mix));
        const b = mix < 0.01 ? p.restB : Math.round(lerp(p.restB, p.prismB, mix));
        const alpha = p.baseAlpha * p.shimmerAlpha;

        ctx.fillStyle = `rgba(${r},${g},${b},${alpha.toFixed(2)})`;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
    }
  }

  window.ParticleWordmark = ParticleWordmark;
})();
