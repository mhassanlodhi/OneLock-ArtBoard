type Props = {
  disabled: boolean;
  fillColor: string;
  strokeColor: string;
  fontFamily: string;
  fontSize: number;
  onAddRect: () => void;
  onAddCircle: () => void;
  onAddLine: () => void;
  onAddPolygon: () => void;
  onAddText: () => void;
  onDelete: () => void;
  onFillChange: (c: string) => void;
  onStrokeChange: (c: string) => void;
  onFontFamily: (f: string) => void;
  onFontSize: (n: number) => void;
  onToggleBold: () => void;
  onToggleItalic: () => void;
  onToggleUnderline: () => void;
};

const btn =
  "rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm font-medium text-slate-100 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40";

export function EditorToolbar({
  disabled,
  fillColor,
  strokeColor,
  fontFamily,
  fontSize,
  onAddRect,
  onAddCircle,
  onAddLine,
  onAddPolygon,
  onAddText,
  onDelete,
  onFillChange,
  onStrokeChange,
  onFontFamily,
  onFontSize,
  onToggleBold,
  onToggleItalic,
  onToggleUnderline,
}: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 bg-slate-950/80 px-4 py-3">
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btn} disabled={disabled} onClick={onAddRect}>
          Rectangle
        </button>
        <button type="button" className={btn} disabled={disabled} onClick={onAddCircle}>
          Circle
        </button>
        <button type="button" className={btn} disabled={disabled} onClick={onAddLine}>
          Line
        </button>
        <button type="button" className={btn} disabled={disabled} onClick={onAddPolygon}>
          Polygon
        </button>
        <button type="button" className={btn} disabled={disabled} onClick={onAddText}>
          Text
        </button>
      </div>
      <div className="mx-2 hidden h-8 w-px bg-slate-800 sm:block" />
      <label className="flex items-center gap-2 text-xs text-slate-400">
        Font
        <select
          className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-sm text-slate-100"
          value={fontFamily}
          disabled={disabled}
          onChange={(e) => onFontFamily(e.target.value)}
        >
          <option>Arial</option>
          <option>Georgia</option>
          <option>Inter</option>
          <option>Times New Roman</option>
          <option>Courier New</option>
        </select>
      </label>
      <label className="flex items-center gap-2 text-xs text-slate-400">
        Size
        <input
          type="number"
          className="w-20 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-sm text-slate-100"
          value={fontSize}
          min={8}
          max={200}
          disabled={disabled}
          onChange={(e) => onFontSize(Number(e.target.value) || 8)}
        />
      </label>
      <div className="flex gap-1">
        <button type="button" className={btn} disabled={disabled} onClick={onToggleBold}>
          B
        </button>
        <button type="button" className={btn} disabled={disabled} onClick={onToggleItalic}>
          I
        </button>
        <button type="button" className={btn} disabled={disabled} onClick={onToggleUnderline}>
          U
        </button>
      </div>
      <div className="mx-2 hidden h-8 w-px bg-slate-800 sm:block" />
      <label className="flex items-center gap-2 text-xs text-slate-400">
        Fill
        <input type="color" value={fillColor} disabled={disabled} onChange={(e) => onFillChange(e.target.value)} />
      </label>
      <label className="flex items-center gap-2 text-xs text-slate-400">
        Stroke
        <input type="color" value={strokeColor} disabled={disabled} onChange={(e) => onStrokeChange(e.target.value)} />
      </label>
      <button type="button" className={`${btn} border-red-900/60 text-red-200`} disabled={disabled} onClick={onDelete}>
        Delete
      </button>
    </div>
  );
}
