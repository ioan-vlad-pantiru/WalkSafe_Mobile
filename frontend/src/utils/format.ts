// Numbers and their units are joined with non-breaking spaces.
export const formatDistance = (meters: number): string => {
  if (meters >= 1000) return `${(meters / 1000).toFixed(1)} km`;
  if (meters >= 100) return `${Math.round(meters / 10) * 10} m`;
  return `${Math.max(0, Math.round(meters / 5) * 5)} m`;
};

export const formatDuration = (seconds: number): string => {
  const minutes = Math.max(1, Math.round(seconds / 60));
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return rest ? `${Math.floor(minutes / 60)} h ${rest} min` : `${minutes / 60} h`;
};

/** Backend durations look like "00:25:00", or "1 02:00:00" past a day. */
export const formatBackendDuration = (value?: string | null): string | null => {
  if (!value) return null;
  const [clock, days] = value.split(" ").reverse();
  const [h, m, s] = clock.split(":").map(Number);
  const total = (Number(days) || 0) * 86400 + h * 3600 + m * 60 + (s || 0);
  return Number.isFinite(total) ? formatDuration(total) : null;
};

export const formatKm = (value?: string | number | null): string | null => {
  const km = Number(value);
  return value == null || value === "" || !Number.isFinite(km) ? null : `${km.toFixed(1)} km`;
};

export const formatClock = (date: Date): string =>
  date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
