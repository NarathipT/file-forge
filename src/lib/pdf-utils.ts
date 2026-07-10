export function normalizeRotation(degrees: number): 0 | 90 | 180 | 270 {
  const normalized = ((degrees % 360) + 360) % 360;
  const allowed = [0, 90, 180, 270] as const;
  const nearest = allowed.reduce((best, current) =>
    Math.abs(current - normalized) < Math.abs(best - normalized) ? current : best
  );
  return nearest;
}

export function parsePageRanges(input: string, pageCount: number): number[] {
  if (pageCount <= 0) throw new Error("PDF must have at least one page");

  const indexes = new Set<number>();
  const parts = input
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length === 0) throw new Error("Enter at least one page or range");

  for (const part of parts) {
    const match = part.match(/^(\d+)(?:-(\d+))?$/);
    if (!match) throw new Error(`Invalid page range: ${part}`);

    const start = Number(match[1]);
    const end = match[2] ? Number(match[2]) : start;
    if (start < 1 || end < start) throw new Error(`Invalid page range: ${part}`);
    if (end > pageCount) throw new Error(`Page ${end} is outside this PDF`);

    for (let page = start; page <= end; page += 1) {
      indexes.add(page - 1);
    }
  }

  return Array.from(indexes).sort((a, b) => a - b);
}

export type PageSelectionSummary = {
  valid: boolean;
  selectedCount: number;
  label: string;
};

export function summarizePageSelection(input: string, pageCount: number): PageSelectionSummary {
  try {
    const pages = parsePageRanges(input, pageCount);
    return {
      valid: true,
      selectedCount: pages.length,
      label: `${pages.length} of ${pageCount} pages selected`
    };
  } catch (error) {
    return {
      valid: false,
      selectedCount: 0,
      label: error instanceof Error ? error.message : "Invalid page range"
    };
  }
}
