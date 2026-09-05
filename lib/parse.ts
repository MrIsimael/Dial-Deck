export function parsePriceNumber(input: unknown): number | null {
  if (input === null || input === undefined) return null;
  if (typeof input === 'number') {
    return Number.isFinite(input) ? input : null;
  }
  if (typeof input !== 'string') return null;

  const cleaned = input.replace(/[^0-9.]/g, '');
  if (cleaned.trim() === '') return null;

  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

export function parseDateString(input: unknown): Date | null {
  if (input === null || input === undefined) return null;
  if (input instanceof Date) {
    return Number.isNaN(input.getTime()) ? null : input;
  }

  let raw: string;
  if (typeof input === 'string') {
    raw = input.trim();
  } else if (typeof input === 'number') {
    raw = String(input);
  } else {
    return null;
  }

  if (raw === '') return null;

  try {
    const d = new Date(raw);
    if (!Number.isNaN(d.getTime())) return d;
  } catch {
    // fall through to secondary attempts
  }

  const slashMatch = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (slashMatch) {
    const [, m, d, y] = slashMatch;
    const year = y.length === 2 ? `20${y}` : y;
    const iso = `${year}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    try {
      const d2 = new Date(iso);
      if (!Number.isNaN(d2.getTime())) return d2;
    } catch {
      /* noop */
    }
  }

  return null;
}
