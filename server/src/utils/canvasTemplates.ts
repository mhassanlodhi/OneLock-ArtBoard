import type { TemplateType } from "../models/DesignFile.js";
import { v4 as uuidv4 } from "uuid";

export interface CanvasDimensions {
  width: number;
  height: number;
  background: string;
  canvasState: Record<string, unknown>;
}

export function getTemplateDefaults(templateType: TemplateType): CanvasDimensions {
  switch (templateType) {
    case "social-post":
      return {
        width: 1080,
        height: 1080,
        background: "#f8fafc",
        canvasState: {
          version: 1,
          background: "#f8fafc",
          objects: [
            {
              id: uuidv4(),
              type: "rect",
              x: 140,
              y: 140,
              width: 800,
              height: 800,
              fill: "#ffffff",
              stroke: "#e2e8f0",
              strokeWidth: 2,
              rotation: 0,
            },
            {
              id: uuidv4(),
              type: "text",
              x: 200,
              y: 480,
              text: "Social Post",
              fontSize: 56,
              fontFamily: "Arial",
              fontStyle: "bold",
              textDecoration: "none",
              fill: "#0f172a",
            },
          ],
        },
      };
    case "poster":
      return {
        width: 1200,
        height: 1800,
        background: "#1e293b",
        canvasState: {
          version: 1,
          background: "#1e293b",
          objects: [
            {
              id: uuidv4(),
              type: "text",
              x: 120,
              y: 200,
              text: "Poster Title",
              fontSize: 72,
              fontFamily: "Georgia",
              fontStyle: "bold",
              textDecoration: "none",
              fill: "#f8fafc",
            },
            {
              id: uuidv4(),
              type: "line",
              x: 120,
              y: 320,
              points: [0, 0, 800, 0],
              stroke: "#94a3b8",
              strokeWidth: 4,
            },
          ],
        },
      };
    case "presentation-slide":
      return {
        width: 1920,
        height: 1080,
        background: "#ffffff",
        canvasState: {
          version: 1,
          background: "#ffffff",
          objects: [
            {
              id: uuidv4(),
              type: "rect",
              x: 0,
              y: 0,
              width: 520,
              height: 1080,
              fill: "#2563eb",
              stroke: "transparent",
              strokeWidth: 0,
              rotation: 0,
            },
            {
              id: uuidv4(),
              type: "text",
              x: 600,
              y: 420,
              text: "Slide headline",
              fontSize: 64,
              fontFamily: "Arial",
              fontStyle: "bold",
              textDecoration: "none",
              fill: "#0f172a",
            },
          ],
        },
      };
    case "blank":
    default:
      return {
        width: 800,
        height: 600,
        background: "#ffffff",
        canvasState: {
          version: 1,
          background: "#ffffff",
          objects: [],
        },
      };
  }
}
