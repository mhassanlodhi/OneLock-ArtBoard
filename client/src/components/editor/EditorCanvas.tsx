import { useCallback, useEffect, useRef } from "react";
import { Circle, Layer, Line, Rect, Stage, Text, Transformer } from "react-konva";
import type Konva from "konva";
import type { CanvasObject } from "../../types/canvas";
import { useEditorStore } from "../../store/editorStore";

type Props = {
  scale: number;
  canEdit: boolean;
  stageWidth: number;
  stageHeight: number;
  onStageReady?: (stage: Konva.Stage) => void;
  onLocalChange?: () => void;
};

function ShapeView({
  obj,
  canEdit,
  isSelected,
  onSelect,
  onChange,
}: {
  obj: CanvasObject;
  canEdit: boolean;
  isSelected: boolean;
  onSelect: (id: string) => void;
  onChange: (id: string, next: CanvasObject) => void;
}) {
  const common = {
    id: obj.id,
    rotation: obj.rotation ?? 0,
    draggable: canEdit,
    listening: canEdit,
    onClick: () => onSelect(obj.id),
    onTap: () => onSelect(obj.id),
    onDragEnd: (e: Konva.KonvaEventObject<DragEvent>) => {
      const node = e.target;
      const next = { ...obj, x: node.x(), y: node.y() } as CanvasObject;
      onChange(obj.id, next);
    },
    onTransformEnd: (e: Konva.KonvaEventObject<Event>) => {
      const node = e.target;
      const scaleX = node.scaleX();
      const scaleY = node.scaleY();
      node.scaleX(1);
      node.scaleY(1);
      if (obj.type === "rect" || obj.type === "callout") {
        onChange(obj.id, {
          ...obj,
          x: node.x(),
          y: node.y(),
          rotation: node.rotation(),
          width: Math.max(8, node.width() * scaleX),
          height: Math.max(8, node.height() * scaleY),
        });
      } else if (obj.type === "circle") {
        onChange(obj.id, {
          ...obj,
          x: node.x(),
          y: node.y(),
          rotation: node.rotation(),
          radius: Math.max(4, obj.radius * Math.max(scaleX, scaleY)),
        });
      } else if (obj.type === "text") {
        onChange(obj.id, {
          ...obj,
          x: node.x(),
          y: node.y(),
          rotation: node.rotation(),
          fontSize: Math.max(8, obj.fontSize * scaleY),
        });
      } else if (obj.type === "line") {
        const dx = node.x() - obj.x;
        const dy = node.y() - obj.y;
        const pts = obj.points.map((p, i) => (i % 2 === 0 ? p + dx : p + dy));
        onChange(obj.id, {
          ...obj,
          x: node.x(),
          y: node.y(),
          rotation: node.rotation(),
          points: pts,
        });
      } else if (obj.type === "polygon") {
        const dx = node.x() - obj.x;
        const dy = node.y() - obj.y;
        const pts = obj.points.map((p, i) => (i % 2 === 0 ? p + dx : p + dy));
        onChange(obj.id, {
          ...obj,
          x: node.x(),
          y: node.y(),
          rotation: node.rotation(),
          points: pts,
        });
      }
    },
  };

  if (obj.type === "rect" || obj.type === "callout") {
    const radius = obj.type === "callout" ? 18 : 0;
    return (
      <Rect
        {...common}
        x={obj.x}
        y={obj.y}
        width={obj.width}
        height={obj.height}
        fill={obj.fill}
        stroke={isSelected ? "#fbbf24" : obj.stroke}
        strokeWidth={isSelected ? 3 : obj.strokeWidth}
        cornerRadius={radius}
      />
    );
  }
  if (obj.type === "circle") {
    return (
      <Circle
        {...common}
        x={obj.x}
        y={obj.y}
        radius={obj.radius}
        fill={obj.fill}
        stroke={isSelected ? "#fbbf24" : obj.stroke}
        strokeWidth={isSelected ? 3 : obj.strokeWidth}
      />
    );
  }
  if (obj.type === "line") {
    return (
      <Line
        {...common}
        x={obj.x}
        y={obj.y}
        points={obj.points}
        stroke={isSelected ? "#fbbf24" : obj.stroke}
        strokeWidth={isSelected ? Math.max(obj.strokeWidth, 4) : obj.strokeWidth}
      />
    );
  }
  if (obj.type === "polygon") {
    return (
      <Line
        {...common}
        x={obj.x}
        y={obj.y}
        points={obj.points}
        closed
        fill={obj.fill}
        stroke={isSelected ? "#fbbf24" : obj.stroke}
        strokeWidth={isSelected ? 3 : obj.strokeWidth}
      />
    );
  }
  if (obj.type === "text") {
    return (
      <Text
        {...common}
        x={obj.x}
        y={obj.y}
        text={obj.text}
        fontSize={obj.fontSize}
        fontFamily={obj.fontFamily}
        fontStyle={obj.fontStyle}
        textDecoration={obj.textDecoration}
        fill={obj.fill}
        onDblClick={() => {
          if (!canEdit) return;
          const nextText = window.prompt("Edit text", obj.text);
          if (nextText === null) return;
          onChange(obj.id, { ...obj, text: nextText });
        }}
      />
    );
  }
  return null;
}

export function EditorCanvas({ scale, canEdit, stageWidth, stageHeight, onStageReady, onLocalChange }: Props) {
  const objects = useEditorStore((s) => s.canvasState.objects);
  const background = useEditorStore((s) => s.canvasState.background);
  const selectedId = useEditorStore((s) => s.selectedId);
  const setSelectedId = useEditorStore((s) => s.setSelectedId);
  const setObjects = useEditorStore((s) => s.setObjects);

  const layerRef = useRef<Konva.Layer>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const stageRef = useRef<Konva.Stage>(null);

  useEffect(() => {
    if (stageRef.current) onStageReady?.(stageRef.current);
  }, [onStageReady, stageWidth, stageHeight, scale]);

  useEffect(() => {
    const layer = layerRef.current;
    const tr = trRef.current;
    if (!layer || !tr) return;
    if (!canEdit || !selectedId) {
      tr.nodes([]);
      layer.batchDraw();
      return;
    }
    const node = layer.findOne(`#${selectedId}`);
    if (node) {
      tr.nodes([node]);
    } else {
      tr.nodes([]);
    }
    tr.getLayer()?.batchDraw();
  }, [selectedId, objects, canEdit]);

  const updateObject = useCallback(
    (id: string, next: CanvasObject) => {
      const nextObjects = objects.map((o) => (o.id === id ? next : o));
      setObjects(nextObjects);
      onLocalChange?.();
    },
    [objects, setObjects, onLocalChange]
  );

  const handleStageMouseDown = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    if (e.target === e.target.getStage()) {
      setSelectedId(null);
    }
  };

  return (
    <Stage
      width={stageWidth}
      height={stageHeight}
      scaleX={scale}
      scaleY={scale}
      ref={stageRef}
      onMouseDown={handleStageMouseDown}
      onTouchStart={handleStageMouseDown}
    >
      <Layer>
        <Rect x={0} y={0} width={10000} height={10000} fill={background} listening={false} />
      </Layer>
      <Layer ref={layerRef}>
        {objects.map((obj) => (
          <ShapeView
            key={obj.id}
            obj={obj}
            canEdit={canEdit}
            isSelected={obj.id === selectedId}
            onSelect={setSelectedId}
            onChange={updateObject}
          />
        ))}
        <Transformer
          ref={trRef}
          rotateEnabled
          borderStroke="#38bdf8"
          anchorStroke="#38bdf8"
          enabledAnchors={canEdit ? undefined : []}
          boundBoxFunc={(oldBox, newBox) => {
            if (newBox.width < 8 || newBox.height < 8) return oldBox;
            return newBox;
          }}
        />
      </Layer>
    </Stage>
  );
}
