/** [longitude, latitude] */
export type Position = [number, number];

const EARTH_RADIUS = 6371e3;
const rad = (degrees: number) => (degrees * Math.PI) / 180;

export const distanceBetween = (a: Position, b: Position): number => {
  const dLat = rad(b[1] - a[1]);
  const dLon = rad(b[0] - a[0]);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS * Math.asin(Math.min(1, Math.sqrt(h)));
};

export type RouteMatch = {
  /** Meters walked along the line. */
  along: number;
  /** Meters between the walker and the line. */
  offset: number;
  /** Closest point on the line. */
  point: Position;
  /** Index of the line vertex just before that point. */
  segment: number;
};

/**
 * Finds the walker on the route line. When two parts of the route are about
 * equally close (a loop, or the same street twice), it prefers the part
 * nearest to `previousAlong`, so progress doesn't jump.
 */
export const matchToRoute = (line: Position[], user: Position, previousAlong = 0): RouteMatch => {
  const kx = Math.cos(rad(user[1])) * rad(1) * EARTH_RADIUS;
  const ky = rad(1) * EARTH_RADIUS;
  let walked = 0;
  let best: RouteMatch | null = null;
  let bestScore = Infinity;

  for (let i = 0; i < line.length - 1; i++) {
    const ax = (line[i][0] - user[0]) * kx;
    const ay = (line[i][1] - user[1]) * ky;
    const dx = (line[i + 1][0] - line[i][0]) * kx;
    const dy = (line[i + 1][1] - line[i][1]) * ky;
    const lengthSquared = dx * dx + dy * dy;
    const t = lengthSquared ? Math.min(1, Math.max(0, -(ax * dx + ay * dy) / lengthSquared)) : 0;
    const offset = Math.hypot(ax + t * dx, ay + t * dy);
    const length = Math.sqrt(lengthSquared);
    const along = walked + t * length;
    const score = offset + Math.min(30, Math.abs(along - previousAlong) * 0.05);
    if (score < bestScore) {
      bestScore = score;
      best = {
        along,
        offset,
        segment: i,
        point: [
          line[i][0] + t * (line[i + 1][0] - line[i][0]),
          line[i][1] + t * (line[i + 1][1] - line[i][1]),
        ],
      };
    }
    walked += length;
  }
  return best ?? { along: 0, offset: 0, point: line[0] ?? user, segment: 0 };
};

/** Compass bearing from a to b, 0 to 360. */
export const bearingBetween = (a: Position, b: Position): number => {
  const dLon = rad(b[0] - a[0]);
  const y = Math.sin(dLon) * Math.cos(rad(b[1]));
  const x =
    Math.cos(rad(a[1])) * Math.sin(rad(b[1])) - Math.sin(rad(a[1])) * Math.cos(rad(b[1])) * Math.cos(dLon);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
};

/** Direction the route takes from the matched point, looking a few meters ahead. */
export const routeBearing = (line: Position[], match: RouteMatch, lookAhead = 12): number => {
  const ahead = line.slice(match.segment + 1);
  const target = ahead.find((p) => distanceBetween(match.point, p) >= lookAhead) ?? ahead[ahead.length - 1];
  return target ? bearingBetween(match.point, target) : 0;
};

/** Index of the next maneuver still ahead. The last step is the arrival. */
export const nextStepIndex = (steps: { at: number }[], along: number, passed = 8): number => {
  const index = steps.findIndex((step, i) => i > 0 && step.at > along + passed);
  return index === -1 ? Math.max(0, steps.length - 1) : index;
};

export const boundsOf = (line: Position[]): { ne: Position; sw: Position } => {
  const lons = line.map((p) => p[0]);
  const lats = line.map((p) => p[1]);
  return {
    ne: [Math.max(...lons), Math.max(...lats)],
    sw: [Math.min(...lons), Math.min(...lats)],
  };
};
