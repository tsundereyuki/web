"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

const COLORS = [
  "#f6c7db",
  "#f27db3",
  "#d8c8ff",
  "#a9b8f5",
  "#ffd27a",
  "#a5dcc4",
];
const GRAVITY = 130;
/** The opening show, in seconds; after it a rocket goes up now and then. */
const OPENING = 25;

type Rocket = { x: number; y: number; vy: number; top: number; color: string };
type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  color: string;
};

const random = (min: number, max: number) => min + Math.random() * (max - min);
const pick = () => COLORS[Math.floor(Math.random() * COLORS.length)];

/**
 * Fireworks over the whole screen, for as long as it is mounted. They never
 * take a press, and with reduced motion nothing is drawn.
 */
export default function Fireworks() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0;
    let height = 0;
    let rockets: Rocket[] = [];
    let sparks: Spark[] = [];
    let elapsed = 0;
    let nextLaunch = 0;
    let last = 0;
    let frame = 0;

    const resize = () => {
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      context.setTransform(scale, 0, 0, scale, 0, 0);
    };

    const launch = () => {
      const top = random(height * 0.1, height * 0.45);
      rockets.push({
        x: random(width * 0.1, width * 0.9),
        y: height,
        // Just enough to come to rest at the top.
        vy: -Math.sqrt(2 * GRAVITY * 3 * (height - top)),
        top,
        color: pick(),
      });
    };

    const burst = ({ x, y, color }: Rocket) => {
      const reach = Math.min(width, height) * random(0.22, 0.4);
      const second = Math.random() < 0.4 ? pick() : color;
      for (let i = 0; i < 70; i++) {
        const angle = (i / 70) * Math.PI * 2 + random(-0.05, 0.05);
        // The square root fills the disc evenly rather than bunching inside.
        const speed = reach * 1.8 * Math.sqrt(random(0.15, 1));
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          age: 0,
          life: random(0.9, 1.7),
          color: i % 2 ? color : second,
        });
      }
    };

    const line = (
      { x, y, color }: { x: number; y: number; color: string },
      dx: number,
      dy: number,
      size: number,
    ) => {
      context.strokeStyle = color;
      context.lineWidth = size;
      context.beginPath();
      context.moveTo(x - dx, y - dy);
      context.lineTo(x, y);
      context.stroke();
    };

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      // Slow frames keep real time; a return to the tab does not jump ahead.
      const dt = Math.min((now - last) / 1_000, 0.1);
      last = now;
      elapsed += dt;
      if (elapsed >= nextLaunch) {
        launch();
        nextLaunch =
          elapsed + (elapsed < OPENING ? random(0.25, 0.7) : random(2.5, 5));
      }

      if (rockets.length || sparks.length) {
        // Fades what is already drawn instead of clearing it: the trails.
        context.globalCompositeOperation = "destination-out";
        context.globalAlpha = 1 - Math.exp(-dt * 11);
        context.fillRect(0, 0, width, height);
      } else {
        context.clearRect(0, 0, width, height);
      }
      context.globalCompositeOperation = "lighter";
      context.lineCap = "round";

      context.globalAlpha = 0.8;
      rockets = rockets.filter((rocket) => {
        rocket.vy += GRAVITY * 3 * dt;
        rocket.y += rocket.vy * dt;
        line(rocket, 0, rocket.vy * dt, 2);
        if (rocket.vy < -40 && rocket.y > rocket.top) return true;
        burst(rocket);
        return false;
      });

      const drag = Math.exp(-dt * 1.9);
      sparks = sparks.filter((spark) => {
        spark.age += dt;
        if (spark.age >= spark.life) return false;
        spark.vx *= drag;
        spark.vy = spark.vy * drag + GRAVITY * dt;
        spark.x += spark.vx * dt;
        spark.y += spark.vy * dt;
        context.globalAlpha = 1 - (spark.age / spark.life) ** 2;
        line(spark, spark.vx * dt, spark.vy * dt, 2);
        return true;
      });
    };

    const start = () => {
      cancelAnimationFrame(frame);
      rockets = [];
      sparks = [];
      context.clearRect(0, 0, width, height);
      if (motion.matches) return;
      // Opens with a volley.
      for (let i = 0; i < 3; i++) launch();
      last = performance.now();
      frame = requestAnimationFrame(draw);
    };

    resize();
    start();
    window.addEventListener("resize", resize);
    motion.addEventListener("change", start);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      motion.removeEventListener("change", start);
    };
  }, []);

  // In the body, clear of the page's zoom, clipping and slide.
  return createPortal(
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 size-full"
    />,
    document.body,
  );
}
