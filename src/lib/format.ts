export function formatCurrency(value: number, compact = false): string {
  const safe = Number.isFinite(value) ? value : 0;
  if (compact && Math.abs(safe) >= 1000) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(safe);
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatPercent(value: number, digits = 0): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toFixed(digits)}%`;
}

export function formatMonthsToYears(months: number): string {
  const safe = Math.max(0, Math.round(months));
  if (safe === 0) return 'Debt-free at grad';
  const y = Math.floor(safe / 12);
  const m = safe % 12;
  if (y === 0) return `${m} mo`;
  if (m === 0) return `${y} yr`;
  return `${y}y ${m}m`;
}

/**
 * Strictly validates that an external link uses HTTPS and optionally matches allowed hostnames.
 * Defends against javascript:, data:, http:, and open-redirect vectors.
 */
export function isSafeHttpsUrl(raw: string | null | undefined, allowedHosts?: string[]): boolean {
  if (!raw || typeof raw !== 'string') return false;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username !== '' || parsed.password !== '') return false;
    if (allowedHosts && allowedHosts.length > 0) {
      if (parsed.port !== '' && parsed.port !== '443') return false;
      return allowedHosts.includes(parsed.hostname.toLowerCase());
    }
    return true;
  } catch {
    return false;
  }
}

export function sanitizeSingleLine(input: string, maxLen = 120): string {
  return input.replace(/[\r\n\t\0]/g, ' ').trim().slice(0, maxLen);
}

export function sanitizeMultiLine(input: string, maxLen = 1200): string {
  return input.replace(/\0/g, '').replace(/\r\n/g, '\n').trim().slice(0, maxLen);
}

/**
 * Defends against spreadsheet CSV formula injection (=, +, -, @, tab, CR)
 * when importing untrusted scholarship sheets or exporting CSV data.
 */
export function neutralizeCsvFormula(raw: string): string {
  const trimmed = raw.replace(/\0/g, '').trim();
  if (/^[=+\-@\t\r]/.test(trimmed)) {
    return `'${trimmed}`;
  }
  return trimmed;
}

export function isSafeRecordKey(key: string): boolean {
  return key !== '__proto__' && key !== 'constructor' && key !== 'prototype';
}

export function downloadTextFile(filename: string, content: string): void {
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80) || 'scholarknap.txt';
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeName;
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
