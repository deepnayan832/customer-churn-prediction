/**
 * 3D Customer Retention & Churn Dynamics Scene
 * Lightweight 3D orbital projection with adaptive performance, visibility pausing,
 * and reduced-motion accessibility support.
 */

export class RetentionOrbScene {
  private hostContainer: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null = null;
  private animId: number | null = null;
  private isVisible = true;
  private isPaused = false;
  private width = 0;
  private height = 0;
  private elapsed = 0;
  private readonly motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  private targetRotX = 0.25;
  private targetRotY = 0.35;
  private currentRotX = 0.25;
  private currentRotY = 0.35;
  private churnRate: number;
  private resizeObserver: ResizeObserver | null = null;
  private observer: IntersectionObserver | null = null;
  private particles: Array<{
    x: number;
    y: number;
    z: number;
    radius: number;
    color: string;
    angle: number;
    orbitRadius: number;
    orbitSpeed: number;
    isChurn: boolean;
  }> = [];

  constructor(container: HTMLElement, initialChurnRate: number) {
    this.hostContainer = container;
    this.churnRate = initialChurnRate;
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

  public setChurnRate(rate: number): void {
    this.churnRate = Math.max(0, Math.min(1, rate));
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
    this.targetRotX = 0.25;
    this.targetRotY = 0.35;
    this.currentRotX = 0.25;
    this.currentRotY = 0.35;
    this.draw();
  }

  private isLowPowerDevice(): boolean {
    const cores = typeof navigator !== "undefined" ? navigator.hardwareConcurrency : 8;
    return window.innerWidth < 640 || (typeof cores === "number" && cores > 0 && cores <= 4);
  }

  private initParticles(): void {
    this.particles = [];
    const count = this.isLowPowerDevice() ? 84 : 140;
    const churnCount = Math.round(count * this.churnRate);

    for (let i = 0; i < count; i++) {
      const isChurn = i < churnCount;
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const orbitRadius = isChurn
        ? 110 + Math.random() * 65
        : 65 + Math.random() * 45;

      this.particles.push({
        x: 0,
        y: 0,
        z: 0,
        radius: isChurn ? 1.8 + Math.random() * 2.2 : 2.0 + Math.random() * 2.5,
        color: isChurn ? "rgba(232, 109, 98, 0.88)" : "rgba(8, 145, 137, 0.92)",
        angle,
        orbitRadius,
        orbitSpeed: isChurn ? 0.68 : 0.44,
        isChurn,
      });
    }
  }

  private setupListeners(): void {
    if (!this.ctx) return;
    window.addEventListener("resize", this.resize);
    document.addEventListener("visibilitychange", this.syncAnimation);
    this.motionPreference.addEventListener("change", this.syncAnimation);
    this.hostContainer.addEventListener("keydown", this.onKeyDown);
    this.canvas.addEventListener("pointermove", this.onPointerMove, { passive: true });
    this.canvas.addEventListener("pointerleave", this.resetPointer);
    this.canvas.addEventListener("pointercancel", this.resetPointer);

    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.hostContainer);
    }
    if ("IntersectionObserver" in window) {
      this.observer = new IntersectionObserver((entries) => {
        const entry = entries[0];
        if (!entry || !this.observer) return;
        this.isVisible = entry.isIntersecting;
        this.syncAnimation();
      }, { threshold: 0.1 });
      this.observer.observe(this.canvas);
    }
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      this.targetRotY -= 0.18;
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      this.targetRotY += 0.18;
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      this.targetRotX = Math.max(-0.85, this.targetRotX - 0.14);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      this.targetRotX = Math.min(0.85, this.targetRotX + 0.14);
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

  private onPointerMove = (event: PointerEvent): void => {
    if (this.motionPreference.matches) return;
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    this.targetRotY = (x * 2 - 1) * 0.65;
    this.targetRotX = (1 - y * 2) * 0.42;
  };

  private resetPointer = (): void => {
    this.targetRotX = 0.25;
    this.targetRotY = 0.35;
  };

  private resize = (): void => {
    if (!this.ctx) return;
    this.width = this.canvas.clientWidth;
    this.height = this.canvas.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, this.isLowPowerDevice() ? 1.5 : 2);
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.draw();
  };

  private syncAnimation = (): void => {
    const shouldAnimate = this.isVisible && !document.hidden && !this.isPaused && !this.motionPreference.matches;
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
      const dt = Math.max(0, Math.min((time - lastTime) / 1000, 0.1));
      lastTime = time;

      this.update(dt);
      this.draw();

      this.animId = requestAnimationFrame(render);
    };

    this.animId = requestAnimationFrame(render);
  }

  private update(dt: number): void {
    this.elapsed += dt;
    this.currentRotX += (this.targetRotX - this.currentRotX) * 0.08;
    this.currentRotY += (this.targetRotY - this.currentRotY) * 0.08;
    this.currentRotY += dt * 0.14;

    for (const p of this.particles) {
      p.angle += p.orbitSpeed * dt;
      const cosA = Math.cos(p.angle);
      const sinA = Math.sin(p.angle);
      const inclination = p.isChurn ? 0.45 : -0.25;

      p.x = cosA * p.orbitRadius;
      p.y = sinA * p.orbitRadius * Math.cos(inclination);
      p.z = sinA * p.orbitRadius * Math.sin(inclination);
    }
  }

  private draw(): void {
    const ctx = this.ctx;
    if (!ctx || this.width <= 0 || this.height <= 0) return;

    const { width, height } = this;
    const cx = width / 2;
    const cy = height / 2;
    const pulse = 1 + Math.sin(this.elapsed * 1.6) * 0.045;

    ctx.clearRect(0, 0, width, height);

    const cosY = Math.cos(this.currentRotY);
    const sinY = Math.sin(this.currentRotY);
    const cosX = Math.cos(this.currentRotX);
    const sinX = Math.sin(this.currentRotX);

    const coreGrad = ctx.createRadialGradient(cx - 15, cy - 18, 4, cx, cy, 56 * pulse);
    coreGrad.addColorStop(0, "rgba(227, 245, 242, 0.96)");
    coreGrad.addColorStop(0.32, "rgba(8, 145, 137, 0.86)");
    coreGrad.addColorStop(0.72, "rgba(6, 94, 89, 0.42)");
    coreGrad.addColorStop(1, "rgba(16, 38, 62, 0)");

    ctx.save();
    ctx.fillStyle = coreGrad;
    ctx.shadowColor = "rgba(8, 145, 137, 0.48)";
    ctx.shadowBlur = 32 * pulse;
    ctx.beginPath();
    ctx.arc(cx, cy, 48 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    this.drawOrbitalRings(ctx, cx, cy, cosX, sinX, cosY, sinY);

    const fov = 340;
    const projected = this.particles.map((p) => {
      const x1 = p.x * cosY + p.z * sinY;
      const y1 = p.y;
      const z1 = -p.x * sinY + p.z * cosY;

      const y2 = y1 * cosX - z1 * sinX;
      const z2 = y1 * sinX + z1 * cosX;

      const scale = fov / (fov + z2 + 180);
      return {
        px: cx + x1 * scale,
        py: cy + y2 * scale,
        scale,
        depth: z2,
        radius: p.radius * scale,
        color: p.color,
        isChurn: p.isChurn,
      };
    });

    projected.sort((a, b) => b.depth - a.depth);

    for (const pt of projected) {
      if (pt.scale <= 0) continue;

      ctx.save();
      ctx.beginPath();
      ctx.arc(pt.px, pt.py, Math.max(0.6, pt.radius), 0, Math.PI * 2);
      ctx.fillStyle = pt.color;
      if (pt.depth > 0) {
        ctx.shadowColor = pt.isChurn ? "rgba(232, 109, 98, 0.6)" : "rgba(8, 145, 137, 0.6)";
        ctx.shadowBlur = 8 * pt.scale;
      }
      ctx.fill();
      ctx.restore();
    }
  }

  private drawOrbitalRings(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    cosX: number,
    sinX: number,
    cosY: number,
    sinY: number
  ): void {
    ctx.save();
    ctx.strokeStyle = "rgba(232, 109, 98, 0.28)";
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    for (let theta = 0; theta <= Math.PI * 2; theta += 0.08) {
      const rx = Math.cos(theta) * 135;
      const rz = Math.sin(theta) * 135;
      const x1 = rx * cosY + rz * sinY;
      const y1 = Math.sin(theta) * 22;
      const z1 = -rx * sinY + rz * cosY;
      const y2 = y1 * cosX - z1 * sinX;
      const z2 = y1 * sinX + z1 * cosX;
      const scale = 340 / (340 + z2 + 180);
      const px = cx + x1 * scale;
      const py = cy + y2 * scale;
      if (theta === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = "rgba(8, 145, 137, 0.42)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let theta = 0; theta <= Math.PI * 2; theta += 0.08) {
      const rx = Math.cos(theta) * 88;
      const rz = Math.sin(theta) * 88;
      const x1 = rx * cosY + rz * sinY;
      const y1 = -Math.sin(theta) * 18;
      const z1 = -rx * sinY + rz * cosY;
      const y2 = y1 * cosX - z1 * sinX;
      const z2 = y1 * sinX + z1 * cosX;
      const scale = 340 / (340 + z2 + 180);
      const px = cx + x1 * scale;
      const py = cy + y2 * scale;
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
    document.removeEventListener("visibilitychange", this.syncAnimation);
    this.motionPreference.removeEventListener("change", this.syncAnimation);
    this.hostContainer.removeEventListener("keydown", this.onKeyDown);
    this.canvas.removeEventListener("pointermove", this.onPointerMove);
    this.canvas.removeEventListener("pointerleave", this.resetPointer);
    this.canvas.removeEventListener("pointercancel", this.resetPointer);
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
