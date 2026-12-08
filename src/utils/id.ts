let fallbackCounter = 0;

export function createId(prefix = 'item'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  fallbackCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${fallbackCounter.toString(36)}`;
}

export function formatCode(prefix: string, index: number): string {
  const num = String(index + 1).padStart(3, '0');
  return `${prefix}-${num}`;
}

export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function futureIsoDate(daysAhead: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + daysAhead);
  return dt.toISOString().slice(0, 10);
}

export function cloneBrd<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
