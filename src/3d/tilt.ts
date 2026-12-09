/**
 * Lightweight 3D Card Tilt & Specular Interaction Helper
 * Tracks mouse movement and resets when motion is reduced.
 */

export function attach3DTilt(element: HTMLElement, maxTilt = 8, scale = 1.02): () => void {
  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");

  const onMouseMove = (e: MouseEvent) => {
    if (motionPreference.matches) return;
    const rect = element.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;

    const rotX = (0.5 - y) * maxTilt * 2;
    const rotY = (x - 0.5) * maxTilt * 2;

    element.style.transform = `perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale3d(${scale}, ${scale}, ${scale})`;
    element.style.setProperty("--pointer-x", `${(x * 100).toFixed(1)}%`);
    element.style.setProperty("--pointer-y", `${(y * 100).toFixed(1)}%`);
  };

  const onMouseEnter = () => {
    if (motionPreference.matches) return;
    element.style.transition = "transform 0.12s cubic-bezier(0.2, 0, 0, 1)";
  };

  const onMouseLeave = () => {
    if (motionPreference.matches) return;
    element.style.transition = "transform 0.45s cubic-bezier(0.2, 0.8, 0.2, 1)";
    element.style.transform = "perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)";
  };

  const onMotionChange = () => {
    if (!motionPreference.matches) return;
    element.style.removeProperty("transition");
    element.style.removeProperty("transform");
    element.style.removeProperty("--pointer-x");
    element.style.removeProperty("--pointer-y");
  };

  motionPreference.addEventListener("change", onMotionChange);
  element.addEventListener("mouseenter", onMouseEnter);
  element.addEventListener("mousemove", onMouseMove);
  element.addEventListener("mouseleave", onMouseLeave);

  return () => {
    motionPreference.removeEventListener("change", onMotionChange);
    element.removeEventListener("mouseenter", onMouseEnter);
    element.removeEventListener("mousemove", onMouseMove);
    element.removeEventListener("mouseleave", onMouseLeave);
  };
}

export function initAll3DTilts(root: HTMLElement): () => void {
  const tiltCards = root.querySelectorAll<HTMLElement>(
    ".stat-card, .source-card, .method-card"
  );
  const glareOnlyPanels = root.querySelectorAll<HTMLElement>(".panel, .candidate-card");
  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  const cleanups: Array<() => void> = [];

  tiltCards.forEach((card) => {
    cleanups.push(attach3DTilt(card, 3, 1.01));
  });

  glareOnlyPanels.forEach((panel) => {
    const onMove = (e: MouseEvent) => {
      if (motionPreference.matches) return;
      const rect = panel.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      panel.style.setProperty("--pointer-x", `${(((e.clientX - rect.left) / rect.width) * 100).toFixed(1)}%`);
      panel.style.setProperty("--pointer-y", `${(((e.clientY - rect.top) / rect.height) * 100).toFixed(1)}%`);
    };
    panel.addEventListener("mousemove", onMove);
    cleanups.push(() => panel.removeEventListener("mousemove", onMove));
  });

  return () => {
    cleanups.forEach((cleanup) => cleanup());
  };
}
