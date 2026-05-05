export type ShapeType = "rect" | "circle" | "line" | "polygon" | "text" | "callout";

export type BaseShape = {
  id: string;
  type: ShapeType;
  x: number;
  y: number;
  rotation?: number;
};

export type RectShape = BaseShape & {
  type: "rect";
  width: number;
  height: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
};

export type CircleShape = BaseShape & {
  type: "circle";
  radius: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
};

export type LineShape = BaseShape & {
  type: "line";
  points: number[];
  stroke: string;
  strokeWidth: number;
};

export type PolygonShape = BaseShape & {
  type: "polygon";
  points: number[];
  fill: string;
  stroke: string;
  strokeWidth: number;
};

export type TextShape = BaseShape & {
  type: "text";
  text: string;
  fontSize: number;
  fontFamily: string;
  fontStyle: string;
  textDecoration: string;
  fill: string;
};

export type CalloutShape = BaseShape & {
  type: "callout";
  width: number;
  height: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
};

export type CanvasObject = RectShape | CircleShape | LineShape | PolygonShape | TextShape | CalloutShape;

export type CanvasState = {
  version: number;
  background: string;
  objects: CanvasObject[];
};
