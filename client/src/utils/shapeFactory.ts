import { v4 as uuidv4 } from "uuid";
import type { CanvasObject } from "../types/canvas";

export function newRect(centerX: number, centerY: number): CanvasObject {
  return {
    id: uuidv4(),
    type: "rect",
    x: centerX - 100,
    y: centerY - 60,
    width: 200,
    height: 120,
    fill: "#60a5fa",
    stroke: "#1e3a8a",
    strokeWidth: 2,
    rotation: 0,
  };
}

export function newCircle(centerX: number, centerY: number): CanvasObject {
  return {
    id: uuidv4(),
    type: "circle",
    x: centerX,
    y: centerY,
    radius: 80,
    fill: "#f472b6",
    stroke: "#831843",
    strokeWidth: 2,
    rotation: 0,
  };
}

export function newLine(centerX: number, centerY: number): CanvasObject {
  return {
    id: uuidv4(),
    type: "line",
    x: centerX - 120,
    y: centerY,
    points: [0, 0, 240, 0],
    stroke: "#64748b",
    strokeWidth: 4,
    rotation: 0,
  };
}

export function newPolygon(centerX: number, centerY: number): CanvasObject {
  const r = 70;
  const pts: number[] = [];
  for (let i = 0; i < 5; i += 1) {
    const a = (-Math.PI / 2 + (i * 2 * Math.PI) / 5) as number;
    pts.push(r * Math.cos(a), r * Math.sin(a));
  }
  return {
    id: uuidv4(),
    type: "polygon",
    x: centerX,
    y: centerY,
    points: pts,
    fill: "#34d399",
    stroke: "#064e3b",
    strokeWidth: 2,
    rotation: 0,
  };
}

export function newText(centerX: number, centerY: number): CanvasObject {
  return {
    id: uuidv4(),
    type: "text",
    x: centerX - 80,
    y: centerY - 18,
    text: "Text",
    fontSize: 28,
    fontFamily: "Arial",
    fontStyle: "normal",
    textDecoration: "none",
    fill: "#111827",
    rotation: 0,
  };
}
