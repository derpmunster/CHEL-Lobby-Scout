export const pct = (n: number) => `${Math.round(n * 100)}%`;
export const signed = (n: number, d = 1) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(d)}`;
export const day = (t: number) => {
  const d = new Date(t);
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 86_400_000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', ...(d.getFullYear() !== new Date().getFullYear() && { year: 'numeric' as const }) });
};
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
export const clubRef = (club: { id: string | null; name: string }) => club.id ?? `name:${club.name}`;
export const noteKey = (club: { id: string | null; name: string }) => `club:${club.id ?? `name:${club.name.trim().toLowerCase()}`}`;
