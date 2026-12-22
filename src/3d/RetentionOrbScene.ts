/**
 * 3D Customer Retention & Churn Dynamics Observatory Scene
 * Lightweight zero-CDN 3D orbital projection featuring:
 * - Atmospheric glass sphere with rotating 3D meridian wireframe
 * - Live equatorial churn-share gauge arc
 * - Theme-aware Light/Dark palettes (updated in place without teardown)
 * - Cheap layered halo glow (no per-particle shadowBlur bottleneck)
 * - Pointer hover + drag rotation, keyboard arrows/R/0, pause/resume
 * - Visibility/offscreen pausing, adaptive DPR, and reduced-motion support
 */

export type OrbTheme = "light" | "dark";

interface OrbitalParticle {
  x: number;
  y: number;
  z: number;
  radius: number;
  angle: number;
  orbitRadius: number;
  orbitSpeed: number;
  verticalOffset: number;
  isChurn: boolean;
}

interface Palette {
  coreInner: string;
  coreMid: string;
  coreOuter: string;
  coreRim: string;
  halo: string;
  meridian: string;
  retainedRing: string;
  churnRing: string;
  retainedDot: string;
  retainedHalo: string;
  churnDot: string;
  churnHalo: string;
  specHighlight: string;
  gaugeTrack: string;
  gaugeValue: string;
}

const PALETTES: Record<OrbTheme, Palette> = {
  light: {
    coreInner: "rgba(235, 255, 252, 0.96)",
    coreMid: "rgba(8, 145, 137, 0.86)",
    coreOuter: "rgba(6, 78, 74, 0.56)",
    coreRim: "rgba(94, 234, 212, 0.72)",
    halo: "rgba(8, 145, 137, 0.22)",
    meridian: "rgba(255, 255, 255, 0.34)",
    retainedRing: "rgba(8, 145, 137, 0.42)",
    churnRing: "rgba(210, 74, 64, 0.36)",
    retainedDot: "rgba(6, 128, 120, 0.94)",
    retainedHalo: "rgba(20, 184, 166, 0.22)",
    churnDot: "rgba(212, 74, 65, 0.92)",
    churnHalo: "rgba(232, 109, 98, 0.24)",
    specHighlight: "rgba(255, 255, 255, 0.65)",
    gaugeTrack: "rgba(16, 38, 62, 0.14)",
    gaugeValue: "rgba(212, 74, 65, 0.88)",
  },
  dark: {
    coreInner: "rgba(204, 251, 241, 0.95)",
    coreMid: "rgba(20, 184, 166, 0.78)",
    coreOuter: "rgba(13, 44, 68, 0.62)",
    coreRim: "rgba(94, 234, 212, 0.82)",
    halo: "rgba(45, 212, 191, 0.26)",
    meridian: "rgba(153, 246, 228, 0.28)",
    retainedRing: "rgba(45, 212, 191, 0.44)",
    churnRing: "rgba(251, 113, 133, 0.44)",
    retainedDot: "rgba(94, 234, 212, 0.95)",
    retainedHalo: "rgba(45, 212, 191, 0.28)",
    churnDot: "rgba(251, 113, 133, 0.95)",
    churnHalo: "rgba(251, 113, 133, 0.28)",
    specHighlight: "rgba(240, 253, 250, 0.55)",
    gaugeTrack: "rgba(148, 163, 184, 0.22)",
    gaugeValue: "rgba(251, 113, 133, 0.92)",
  },
};

export class RetentionOrbScene {
  private hostContainer: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null = null;
  private animId: number | null = null;
  private isVisible = true;
  private isPaused = false;
  private isDragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragBaseRotX = 0.28;
  private dragBaseRotY = 0.35;
  private width = 0;
  private height = 0;
  private elapsed = 0;
  private readonly motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  private targetRotX = 0.28;
  private targetRotY = 0.35;
  private currentRotX = 0.28;
  private currentRotY = 0.35;
  private scrollTilt = 0;
  private churnRate: number;
  private theme: OrbTheme;
  private resizeObserver: ResizeObserver | null = null;
  private observer: IntersectionObserver | null = null;
  private particles: OrbitalParticle[] = [];

  constructor(container: HTMLElement, initialChurnRate: number, initialTheme?: OrbTheme) {
    this.hostContainer = container;
    this.churnRate = Number.isFinite(initialChurnRate) ? Math.max(0, Math.min(1, initialChurnRate)) : 0;
    this.theme =
      initialTheme ?? (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

    this.canvas = document.createElement("canvas");
    this.canvas.className = "retention-3d-canvas";
    this.canvas.setAttribute("aria-hidden", "true");
    this.ctx = this.canvas.getContext("2d", { alpha: true });
    if (!this.ctx) {
      const fallback = document.createElement("div");
      fallback.className = "webgl-fallback";
      fallback.setAttribute("role", "status");
      fallback.textContent =
        "Interactive 3D retention orb canvas is unavailable in this browser context. Review exact cohort figures below.";
      container.replaceChildren(fallback);
      return;
    }
    container.replaceChildren(this.canvas);
    this.initParticles();
    this.update(0);
    this.resize();
    this.setupListeners();
    this.syncAnimation();
  }

  public setTheme(theme: OrbTheme): void {
    this.theme = theme;
    this.draw();
  }

  public setChurnRate(rate: number): void {
    this.churnRate = Number.isFinite(rate) ? Math.max(0, Math.min(1, rate)) : 0;
    this.initParticles();
    this.update(0);
    this.draw();
  }

  public togglePause(): boolean {
    this.isPaused = !this.isPaused;
    this.syncAnimation();
    return this.isPaused;
  }

  public isMotionPaused(): boolean {
    return this.isPaused || this.motionPreference.matches;
  }

  public resetView(): void {
    this.targetRotX = 0.28;
    this.targetRotY = 0.35;
    this.currentRotX = 0.28;
    this.currentRotY = 0.35;
    this.draw();
  }

  private isLowPowerDevice(): boolean {
    const cores = typeof navigator !== "undefined" ? navigator.hardwareConcurrency : 8;
    return window.innerWidth < 640 || (typeof cores === "number" && cores > 0 && cores <= 4);
  }

  private initParticles(): void {
    this.particles = [];
    const count = this.isLowPowerDevice() ? 76 : 132;
    const churnCount = Math.round(count * this.churnRate);

    // Deterministic golden-ratio distribution prevents jittering cluster jumps on cohort switch.
    for (let i = 0; i < count; i += 1) {
      const isChurn = i < churnCount;
      const seed = (i * 0.61803398875) % 1;
      const jitter = (seed - 0.5) * 0.28;
      const angle = (i / Math.max(1, isChurn ? churnCount : count - churnCount)) * Math.PI * 2 + jitter;
      const orbitRadius = isChurn ? 114 + seed * 42 : 74 + seed * 28;

      this.particles.push({
        x: 0,
        y: 0,
        z: 0,
        radius: isChurn ? 2.1 + seed * 1.9 : 2.0 + seed * 2.1,
        angle,
        orbitRadius,
        orbitSpeed: isChurn ? 0.56 + seed * 0.14 : 0.34 + seed * 0.12,
        verticalOffset: (seed - 0.5) * (isChurn ? 22 : 14),
        isChurn,
      });
    }
  }

  private setupListeners(): void {
    if (!this.ctx) return;
    window.addEventListener("resize", this.resize);
    window.addEventListener("scroll", this.onScroll, { passive: true });
    document.addEventListener("visibilitychange", this.syncAnimation);
    this.motionPreference.addEventListener("change", this.syncAnimation);
    this.hostContainer.addEventListener("keydown", this.onKeyDown);
    this.canvas.addEventListener("pointerdown", this.onPointerDown);
    this.canvas.addEventListener("pointermove", this.onPointerMove, { passive: true });
    this.canvas.addEventListener("pointerup", this.onPointerUp);
    this.canvas.addEventListener("pointerleave", this.onPointerUp);
    this.canvas.addEventListener("pointercancel", this.onPointerUp);

    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.hostContainer);
    }
    if ("IntersectionObserver" in window) {
      this.observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry || !this.observer) return;
          this.isVisible = entry.isIntersecting;
          this.syncAnimation();
        },
        { threshold: 0.08 },
      );
      this.observer.observe(this.canvas);
    }
  }

  private onScroll = (): void => {
    if (this.motionPreference.matches || !this.isVisible) return;
    const progress = Math.max(0, Math.min(1, window.scrollY / 600));
    this.scrollTilt = progress * 0.24;
  };

  private onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      this.targetRotY -= 0.2;
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      this.targetRotY += 0.2;
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      this.targetRotX = Math.max(-0.9, this.targetRotX - 0.16);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      this.targetRotX = Math.min(0.9, this.targetRotX + 0.16);
    } else if (event.key.toLowerCase() === "r" || event.key === "0") {
      event.preventDefault();
      this.resetView();
      return;
    } else {
      return;
    }
    if (this.isPaused || this.motionPreference.matches) {
      this.currentRotX = this.targetRotX;
      this.currentRotY = this.targetRotY;
      this.draw();
    }
  };

  private onPointerDown = (event: PointerEvent): void => {
    if (event.button !== 0) return;
    this.isDragging = true;
    this.dragStartX = event.clientX;
    this.dragStartY = event.clientY;
    this.dragBaseRotX = this.targetRotX;
    this.dragBaseRotY = this.targetRotY;
    this.canvas.setPointerCapture?.(event.pointerId);
  };

  private onPointerMove = (event: PointerEvent): void => {
    if (this.isDragging) {
      const dx = event.clientX - this.dragStartX;
      const dy = event.clientY - this.dragStartY;
      this.targetRotY = this.dragBaseRotY + dx * 0.008;
      this.targetRotX = Math.max(-0.9, Math.min(0.9, this.dragBaseRotX + dy * 0.007));
      if (this.isPaused || this.motionPreference.matches) {
        this.currentRotX = this.targetRotX;
        this.currentRotY = this.targetRotY;
        this.draw();
      }
      return;
    }
    if (this.motionPreference.matches) return;
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    this.targetRotY = (x * 2 - 1) * 0.55 + 0.35;
    this.targetRotX = (1 - y * 2) * 0.34 + 0.16;
  };

  private onPointerUp = (event: PointerEvent): void => {
    if (this.isDragging) {
      this.isDragging = false;
      this.canvas.releasePointerCapture?.(event.pointerId);
    } else if (event.type === "pointerleave" || event.type === "pointercancel") {
      this.targetRotX = 0.28;
      this.targetRotY = 0.35;
    }
  };

  private resize = (): void => {
    if (!this.ctx) return;
    const nextW = this.canvas.clientWidth;
    const nextH = this.canvas.clientHeight;
    if (nextW <= 0 || nextH <= 0) return;
    this.width = nextW;
    this.height = nextH;
    const dpr = Math.min(window.devicePixelRatio || 1, this.isLowPowerDevice() ? 1.5 : 2);
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.draw();
  };

  private syncAnimation = (): void => {
    const shouldAnimate =
      this.isVisible && !document.hidden && !this.isPaused && !this.motionPreference.matches;
    if (shouldAnimate) {
      if (this.ctx && this.animId === null) this.start();
    } else {
      if (this.animId !== null) {
        cancelAnimationFrame(this.animId);
        this.animId = null;
      }
      this.draw();
    }
  };

  private start(): void {
    let lastTime = performance.now();

    const render = (time: number) => {
      if (document.hidden || !this.isVisible || this.isPaused || this.motionPreference.matches) {
        this.animId = null;
        return;
      }
      const dt = Math.max(0, Math.min((time - lastTime) / 1000, 0.08));
      lastTime = time;
      this.update(dt);
      this.draw();
      this.animId = requestAnimationFrame(render);
    };

    this.animId = requestAnimationFrame(render);
  }

  private update(dt: number): void {
    this.elapsed += dt;
    const effectiveTargetX = this.targetRotX + this.scrollTilt;
    this.currentRotX += (effectiveTargetX - this.currentRotX) * 0.08;
    this.currentRotY += (this.targetRotY - this.currentRotY) * 0.08;
    if (!this.isDragging) {
      this.currentRotY += dt * 0.14;
    }

    for (const p of this.particles) {
      p.angle += p.orbitSpeed * dt;
      const cosA = Math.cos(p.angle);
      const sinA = Math.sin(p.angle);
      const inclination = p.isChurn ? 0.5 : -0.28;
      p.x = cosA * p.orbitRadius;
      p.y = sinA * p.orbitRadius * Math.cos(inclination) * 0.42 + p.verticalOffset * 0.35;
      p.z = sinA * p.orbitRadius * Math.sin(inclination) + sinA * p.orbitRadius * 0.65;
    }
  }

  private project(
    x: number,
    y: number,
    z: number,
    cx: number,
    cy: number,
    cosX: number,
    sinX: number,
    cosY: number,
    sinY: number,
    zoom: number,
  ) {
    const x1 = x * cosY + z * sinY;
    const z1 = -x * sinY + z * cosY;
    const y2 = y * cosX - z1 * sinX;
    const z2 = y * sinX + z1 * cosX;
    const fov = 360;
    const scale = (fov / (fov + z2 + 190)) * zoom;
    return { px: cx + x1 * scale, py: cy + y2 * scale, scale, depth: z2 };
  }

  private draw(): void {
    const ctx = this.ctx;
    if (!ctx || this.width <= 0 || this.height <= 0) return;

    const pal = PALETTES[this.theme];
    const { width, height } = this;
    const cx = width / 2;
    const cy = height / 2;
    const zoom = Math.min(width, height) / 260;
    const pulse = 1 + Math.sin(this.elapsed * 1.45) * 0.035;
    const sphereR = 54 * zoom * pulse;

    ctx.clearRect(0, 0, width, height);

    const cosY = Math.cos(this.currentRotY);
    const sinY = Math.sin(this.currentRotY);
    const cosX = Math.cos(this.currentRotX);
    const sinX = Math.sin(this.currentRotX);

    // 1. Back half of particles (behind core)
    const projected = this.particles.map((p) => ({
      ...this.project(p.x, p.y, p.z, cx, cy, cosX, sinX, cosY, sinY, zoom),
      radius: p.radius,
      isChurn: p.isChurn,
    }));
    projected.sort((a, b) => b.depth - a.depth);

    const drawParticles = (behind: boolean) => {
      for (const pt of projected) {
        if (behind ? pt.depth <= 0 : pt.depth > 0) continue;
        if (pt.scale <= 0) continue;
        const r = Math.max(0.8, pt.radius * pt.scale * 1.3);
        // Cheap halo circle replaces expensive per-particle shadowBlur
        ctx.beginPath();
        ctx.arc(pt.px, pt.py, r * 2.25, 0, Math.PI * 2);
        ctx.fillStyle = pt.isChurn ? pal.churnHalo : pal.retainedHalo;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(pt.px, pt.py, r, 0, Math.PI * 2);
        ctx.fillStyle = pt.isChurn ? pal.churnDot : pal.retainedDot;
        ctx.fill();
      }
    };

    // Soft outer ambient halo
    const ambient = ctx.createRadialGradient(cx, cy, sphereR * 0.4, cx, cy, sphereR * 2.15);
    ambient.addColorStop(0, pal.halo);
    ambient.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = ambient;
    ctx.beginPath();
    ctx.arc(cx, cy, sphereR * 2.15, 0, Math.PI * 2);
    ctx.fill();

    // Back orbital rings
    this.drawOrbitArc(ctx, cx, cy, 128, 0.5, pal.churnRing, 1.35, [5, 7], cosX, sinX, cosY, sinY, zoom);
    this.drawOrbitArc(ctx, cx, cy, 90, -0.28, pal.retainedRing, 1.7, [], cosX, sinX, cosY, sinY, zoom);
    drawParticles(true);

    // 2. Glassmorphic atmospheric core sphere
    const coreGrad = ctx.createRadialGradient(
      cx - sphereR * 0.34,
      cy - sphereR * 0.36,
      sphereR * 0.06,
      cx,
      cy,
      sphereR,
    );
    coreGrad.addColorStop(0, pal.coreInner);
    coreGrad.addColorStop(0.36, pal.coreMid);
    coreGrad.addColorStop(0.86, pal.coreOuter);
    coreGrad.addColorStop(1, pal.coreRim);

    ctx.beginPath();
    ctx.arc(cx, cy, sphereR, 0, Math.PI * 2);
    ctx.fillStyle = coreGrad;
    ctx.fill();

    // Rotating 3D wireframe meridian arcs on the sphere surface
    this.drawMeridians(ctx, cx, cy, sphereR, pal.meridian, cosX, sinX, cosY, sinY);

    // Specular rim & glass lens crescent
    ctx.beginPath();
    ctx.arc(cx, cy, sphereR, 0, Math.PI * 2);
    ctx.strokeStyle = pal.coreRim;
    ctx.lineWidth = 1.15;
    ctx.stroke();

    const specGrad = ctx.createRadialGradient(
      cx - sphereR * 0.35,
      cy - sphereR * 0.38,
      0,
      cx - sphereR * 0.28,
      cy - sphereR * 0.32,
      sphereR * 0.5,
    );
    specGrad.addColorStop(0, pal.specHighlight);
    specGrad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = specGrad;
    ctx.beginPath();
    ctx.arc(cx - sphereR * 0.22, cy - sphereR * 0.24, sphereR * 0.42, 0, Math.PI * 2);
    ctx.fill();

    // 3. Outer precision churn-share gauge arc
    const gaugeR = sphereR + 12 * zoom;
    ctx.beginPath();
    ctx.arc(cx, cy, gaugeR, -Math.PI / 2, Math.PI * 1.5);
    ctx.strokeStyle = pal.gaugeTrack;
    ctx.lineWidth = 3 * Math.max(0.8, zoom);
    ctx.stroke();

    if (this.churnRate > 0) {
      ctx.beginPath();
      ctx.arc(
        cx,
        cy,
        gaugeR,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * this.churnRate,
      );
      ctx.strokeStyle = pal.gaugeValue;
      ctx.lineWidth = 3.2 * Math.max(0.8, zoom);
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.lineCap = "butt";
    }

    // 4. Front half of particles (in front of core)
    drawParticles(false);
  }

  private drawMeridians(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    sphereR: number,
    color: string,
    cosX: number,
    sinX: number,
    cosY: number,
    sinY: number,
  ): void {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.85;
    for (let m = 0; m < 3; m += 1) {
      const phi = (m * Math.PI) / 3;
      const cosPhi = Math.cos(phi);
      const sinPhi = Math.sin(phi);
      ctx.beginPath();
      let started = false;
      for (let t = 0; t <= Math.PI * 2 + 0.05; t += 0.14) {
        const sx = Math.cos(t) * cosPhi * sphereR;
        const sy = Math.sin(t) * sphereR;
        const sz = Math.cos(t) * sinPhi * sphereR;
        const x1 = sx * cosY + sz * sinY;
        const z1 = -sx * sinY + sz * cosY;
        const y2 = sy * cosX - z1 * sinX;
        const z2 = sy * sinX + z1 * cosX;
        if (z2 < 0) {
          const px = cx + x1;
          const py = cy + y2;
          if (!started) {
            ctx.moveTo(px, py);
            started = true;
          } else {
            ctx.lineTo(px, py);
          }
        } else {
          started = false;
        }
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawOrbitArc(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number,
    inclination: number,
    color: string,
    lineWidth: number,
    dash: number[],
    cosX: number,
    sinX: number,
    cosY: number,
    sinY: number,
    zoom: number,
  ): void {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    if (dash.length) ctx.setLineDash(dash);
    ctx.beginPath();
    for (let theta = 0; theta <= Math.PI * 2 + 0.04; theta += 0.1) {
      const ox = Math.cos(theta) * radius;
      const oy = Math.sin(theta) * radius * Math.cos(inclination) * 0.42;
      const oz = Math.sin(theta) * radius * Math.sin(inclination) + Math.sin(theta) * radius * 0.65;
      const { px, py } = this.project(ox, oy, oz, cx, cy, cosX, sinX, cosY, sinY, zoom);
      if (theta === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  public destroy(): void {
    this.isVisible = false;
    this.isPaused = true;
    this.syncAnimation();
    window.removeEventListener("resize", this.resize);
    window.removeEventListener("scroll", this.onScroll);
    document.removeEventListener("visibilitychange", this.syncAnimation);
    this.motionPreference.removeEventListener("change", this.syncAnimation);
    this.hostContainer.removeEventListener("keydown", this.onKeyDown);
    this.canvas.removeEventListener("pointerdown", this.onPointerDown);
    this.canvas.removeEventListener("pointermove", this.onPointerMove);
    this.canvas.removeEventListener("pointerup", this.onPointerUp);
    this.canvas.removeEventListener("pointerleave", this.onPointerUp);
    this.canvas.removeEventListener("pointercancel", this.onPointerUp);
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    this.canvas.remove();
  }
}
