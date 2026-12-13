"use client";

import { useEffect, useRef } from "react";

const surfaceSelector = ".panel, .portal, .button, .portal-deck, .nav a, .feedback-button, .scene-control, .chip";

/** One bounded animation loop for stars, cursor light, and every tactile surface. */
export function CosmicEnvironment() {
  const starsRef = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = starsRef.current;
    const glow = glowRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !glow || !context) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    let width = 0;
    let height = 0;
    let frame = 0;
    let previous = 0;
    let elapsed = 0;
    let active: HTMLElement | null = null;
    const pointer = { x: -1000, y: -1000, visible: false };
    let stars: { x: number; y: number; size: number; phase: number; depth: number }[] = [];

    const resetSurface = () => {
      if (!active) return;
      active.style.removeProperty("--tilt-x");
      active.style.removeProperty("--tilt-y");
      active.style.removeProperty("--lift");
      active.removeAttribute("data-illuminated");
      active = null;
    };
    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Stable seeded stars prevent a random flicker during hydration or resizing.
      let seed = 731;
      const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      stars = Array.from({ length: Math.min(420, Math.floor(width * height / 2600)) }, () => ({
        x: random() * width, y: random() * height, size: .45 + random() * 1.35,
        phase: random() * Math.PI * 2, depth: .3 + random() * .7,
      }));
    };
    const paint = () => {
      context.clearRect(0, 0, width, height);
      const dx = pointer.visible && !reduced.matches ? (pointer.x / width - .5) * 9 : 0;
      const dy = pointer.visible && !reduced.matches ? (pointer.y / height - .5) * 9 : 0;
      for (const star of stars) {
        const alpha = .3 + (.5 + .5 * Math.sin(elapsed * .0005 + star.phase)) * .6;
        const x = star.x + dx * star.depth;
        const y = star.y + dy * star.depth;
        context.fillStyle = `rgba(210,235,255,${alpha})`;
        context.beginPath();
        context.arc(x, y, star.size, 0, Math.PI * 2);
        context.fill();
        if (star.size > 1.55) {
          context.fillStyle = `rgba(135,222,255,${alpha * .08})`;
          context.beginPath(); context.arc(x, y, 5, 0, Math.PI * 2); context.fill();
        }
      }
      if (!reduced.matches) {
        const cycle = (elapsed % 15000) / 15000;
        if (cycle < .075) {
          const progress = cycle / .075;
          const x = width * .72 - progress * 240;
          const y = height * .13 + progress * 115;
          const trail = context.createLinearGradient(x + 100, y - 48, x, y);
          trail.addColorStop(0, "transparent"); trail.addColorStop(1, "rgba(164,234,255,.75)");
          context.strokeStyle = trail; context.lineWidth = 1;
          context.beginPath(); context.moveTo(x + 100, y - 48); context.lineTo(x, y); context.stroke();
        }
      }
    };
    const updatePointer = (event: PointerEvent) => {
      if (!fine.matches || event.pointerType === "touch") return;
      pointer.x = event.clientX; pointer.y = event.clientY; pointer.visible = true;
      const next = event.target instanceof Element ? event.target.closest<HTMLElement>(surfaceSelector) : null;
      if (next !== active) { resetSurface(); active = next; }
      if (active) {
        const bounds = active.getBoundingClientRect();
        const x = (pointer.x - bounds.left) / bounds.width;
        const y = (pointer.y - bounds.top) / bounds.height;
        active.style.setProperty("--spot-x", `${x * 100}%`);
        active.style.setProperty("--spot-y", `${y * 100}%`);
        active.setAttribute("data-illuminated", "true");
        if (!reduced.matches) {
          const strength = active.classList.contains("portal-deck") ? 2 : 6;
          active.style.setProperty("--tilt-x", `${(.5 - y) * strength}deg`);
          active.style.setProperty("--tilt-y", `${(x - .5) * strength}deg`);
          active.style.setProperty("--lift", "-4px");
        }
      }
      if (reduced.matches) { glow.style.transform = `translate3d(${pointer.x}px,${pointer.y}px,0)`; glow.style.opacity = "1"; paint(); }
    };
    const leave = () => { pointer.visible = false; glow.style.opacity = "0"; resetSurface(); };
    const tick = (time: number) => {
      frame = 0;
      if (document.hidden) return;
      if (time - previous > 32) {
        elapsed += Math.min(time - previous, 64); previous = time;
        paint();
        glow.style.transform = `translate3d(${pointer.x}px,${pointer.y}px,0)`;
        glow.style.opacity = pointer.visible ? "1" : "0";
      }
      if (!reduced.matches) frame = requestAnimationFrame(tick);
    };
    const resume = () => {
      cancelAnimationFrame(frame); frame = 0;
      if (document.hidden) { leave(); return; }
      previous = performance.now(); paint();
      if (!reduced.matches) frame = requestAnimationFrame(tick);
      else resetSurface();
    };
    const onResize = () => { resize(); paint(); };
    resize(); resume();
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("pointermove", updatePointer, { passive: true });
    document.addEventListener("pointerleave", leave);
    window.addEventListener("blur", leave);
    document.addEventListener("visibilitychange", resume);
    reduced.addEventListener("change", resume);
    return () => {
      cancelAnimationFrame(frame); resetSurface();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", updatePointer);
      document.removeEventListener("pointerleave", leave);
      window.removeEventListener("blur", leave);
      document.removeEventListener("visibilitychange", resume);
      reduced.removeEventListener("change", resume);
    };
  }, []);

  return <><div className="cosmic-environment" aria-hidden="true">
    <canvas ref={starsRef} className="starfield" />
    <div className="cosmic-vignette" />
  </div><div ref={glowRef} className="cursor-light" aria-hidden="true"><span /></div></>;
}
