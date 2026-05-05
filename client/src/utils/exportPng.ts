type DataUrlStage = {
  toDataURL(config?: { pixelRatio?: number }): string;
};

export function downloadStagePng(stage: DataUrlStage, filename: string): void {
  const uri = stage.toDataURL({ pixelRatio: 2 });
  const a = document.createElement("a");
  a.href = uri;
  a.download = filename.endsWith(".png") ? filename : `${filename}.png`;
  a.click();
}

export function downloadJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".json") ? filename : `${filename}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
