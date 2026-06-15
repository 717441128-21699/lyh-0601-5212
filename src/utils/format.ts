export function formatNumber(n: number, decimals: number = 2): string {
  if (n === null || n === undefined || isNaN(n)) return '-';
  return n.toLocaleString('zh-CN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatPercent(n: number): string {
  if (n === null || n === undefined || isNaN(n)) return '-';
  return `${(n * 100).toFixed(2)}%`;
}

export function formatDateTime(iso: string): string {
  if (!iso) return '-';
  const date = new Date(iso);
  if (isNaN(date.getTime())) return '-';
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatDate(iso: string): string {
  if (!iso) return '-';
  const date = new Date(iso);
  if (isNaN(date.getTime())) return '-';
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function formatChange(num: number): string {
  if (num === null || num === undefined || isNaN(num)) return '-';
  const sign = num > 0 ? '+' : num < 0 ? '' : '';
  const arrow = num > 0 ? '↑' : num < 0 ? '↓' : '';
  const colorClass = num > 0 ? 'text-success-500' : num < 0 ? 'text-danger-500' : 'text-dark-200';
  return `<span class="${colorClass}">${sign}${num.toFixed(2)}${arrow}</span>`;
}
