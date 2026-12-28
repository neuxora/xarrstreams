"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface LiquidDockProps {
  activeIndex: number;
  className?: string;
  children: React.ReactNode;
}

/**
 * Reusable Liquid Glass dock inspired by Kyant0/AndroidLiquidGlass.
 * Drives damped-spring pill position, squash-and-stretch velocity,
 * elastic panel offset, interactive glow, and prism rim CSS variables.
 */
export function LiquidDock({
  activeIndex,
  className,
  children,
}: LiquidDockProps) {
  const trackRef = React.useRef<HTMLDivElement>(null);
  const indicatorRef = React.useRef<HTMLDivElement>(null);

  const springRef = React.useRef({
    x: 4,
    v: 0,
    targetX: 4,
    width: 44,
    press: 0,
    targetPress: 0,
    panelOffset: 0,
    targetPanelOffset: 0,
    dragging: false,
    startPointerX: 0,
    rafId: 0,
  });

  const measureItem = React.useCallback((index: number) => {
    const track = trackRef.current;
    if (!track || index < 0) return null;
    const el = track.querySelector<HTMLElement>(
      `[data-dock-index="${index}"]`
    );
    if (!el) return null;
    const trackRect = track.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    return {
      x: elRect.left - trackRect.left,
      width: elRect.width,
    };
  }, []);

  const runLoop = React.useCallback(() => {
    const s = springRef.current;
    const track = trackRef.current;
    const indicator = indicatorRef.current;
    if (!track || !indicator) {
      s.rafId = 0;
      return;
    }

    const stiffness = 0.24;
    const damping = 0.72;

    const force = (s.targetX - s.x) * stiffness;
    s.v = (s.v + force) * damping;
    s.x += s.v;

    s.press += (s.targetPress - s.press) * 0.25;
    s.panelOffset += (s.targetPanelOffset - s.panelOffset) * 0.22;

    const speed = Math.min(Math.abs(s.v) / 22, 1);
    const stretchX = 1 + s.press * 0.06 + speed * 0.14;
    const squashY = 1 + s.press * 0.06 - speed * 0.08;
    const panelScale = 1 + s.press * 0.015;

    indicator.style.width = `${s.width}px`;
    indicator.style.setProperty("--ind-x", `${s.x.toFixed(2)}px`);
    indicator.style.setProperty("--ind-sx", stretchX.toFixed(3));
    indicator.style.setProperty("--ind-sy", squashY.toFixed(3));
    indicator.style.setProperty("--ind-press", s.press.toFixed(3));
    track.style.setProperty("--ind-press", s.press.toFixed(3));
    track.style.setProperty(
      "--panel-offset",
      `${s.panelOffset.toFixed(2)}px`
    );
    track.style.setProperty("--panel-scale", panelScale.toFixed(3));

    const settled =
      Math.abs(s.targetX - s.x) < 0.15 &&
      Math.abs(s.v) < 0.1 &&
      Math.abs(s.targetPress - s.press) < 0.01 &&
      Math.abs(s.targetPanelOffset - s.panelOffset) < 0.05;

    if (!settled) {
      s.rafId = window.requestAnimationFrame(runLoop);
    } else {
      s.x = s.targetX;
      s.press = s.targetPress;
      s.panelOffset = s.targetPanelOffset;
      s.rafId = 0;
    }
  }, []);

  const schedule = React.useCallback(() => {
    if (!springRef.current.rafId && typeof window !== "undefined") {
      springRef.current.rafId = window.requestAnimationFrame(runLoop);
    }
  }, [runLoop]);

  React.useEffect(() => {
    const spring = springRef.current;
    const sync = () => {
      const m = measureItem(activeIndex);
      if (!m) return;
      spring.width = m.width;
      spring.targetX = m.x;
      const reduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced || (spring.rafId === 0 && Math.abs(spring.x - 4) < 0.1)) {
        spring.x = m.x;
      }
      schedule();
    };
    sync();
    window.addEventListener("resize", sync);
    return () => {
      window.removeEventListener("resize", sync);
      if (spring.rafId) {
        window.cancelAnimationFrame(spring.rafId);
        spring.rafId = 0;
      }
    };
  }, [activeIndex, measureItem, schedule]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    track.style.setProperty("--glow-x", `${relX.toFixed(1)}px`);

    const s = springRef.current;
    if (s.dragging) {
      const dx = e.clientX - s.startPointerX;
      s.targetPanelOffset = Math.max(-4, Math.min(4, dx * 0.12));
      const clampedX = Math.max(
        4,
        Math.min(rect.width - s.width - 4, relX - s.width / 2)
      );
      s.targetX = clampedX;
      schedule();
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = springRef.current;
    s.dragging = true;
    s.startPointerX = e.clientX;
    s.targetPress = 1;
    indicatorRef.current?.setAttribute("data-pressing", "true");
    schedule();
  };

  const handlePointerEnd = () => {
    const s = springRef.current;
    s.dragging = false;
    s.targetPress = 0;
    s.targetPanelOffset = 0;
    indicatorRef.current?.setAttribute("data-pressing", "false");
    const m = measureItem(activeIndex);
    if (m) {
      s.width = m.width;
      s.targetX = m.x;
    }
    schedule();
  };

  return (
    <div
      ref={trackRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onPointerLeave={handlePointerEnd}
      className={cn(
        "liquid-glass liquid-dock-track inline-flex w-max max-w-full items-center gap-0.5 overflow-x-auto no-scrollbar rounded-full p-1 sm:gap-1 sm:p-1.5 sm:overflow-visible",
        className
      )}
    >
      <div aria-hidden="true" className="liquid-dock-glow" />
      <div
        ref={indicatorRef}
        aria-hidden="true"
        data-pressing="false"
        className={cn(
          "liquid-dock-indicator",
          activeIndex < 0 && "opacity-0"
        )}
      />
      {children}
    </div>
  );
}
