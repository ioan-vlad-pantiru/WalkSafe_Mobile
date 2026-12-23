import { mapboxToken } from "./apiHelper";
import { distanceBetween, type Position } from "./routeProgress";

export type Coordinates = { latitude: number; longitude: number };

export type RouteStep = {
  instruction: string;
  type: string;
  modifier: string;
  /** Meters from the start of the route to this maneuver. */
  at: number;
};

export type WalkingRoute = {
  line: Position[];
  distance: number;
  duration: number;
  steps: RouteStep[];
};

/** Mapbox accepts at most 25 points. Always keeps the first and last one. */
export const limitPoints = <T,>(points: T[], max = 25): T[] => {
  if (points.length <= max) return points;
  return Array.from({ length: max }, (_, i) => points[Math.round((i * (points.length - 1)) / (max - 1))]);
};

type MapboxStep = {
  distance: number;
  maneuver: { instruction: string; type?: string; modifier?: string; location: Position };
};

const requestRoute = async (points: Coordinates[]) => {
  const path = points.map((p) => `${p.longitude},${p.latitude}`).join(";");
  // `waypoints` marks only the ends as stops, so the points in between
  // don't each produce their own "You have arrived" step.
  const query = `steps=true&waypoints=0;${points.length - 1}&geometries=geojson&overview=full&language=en&access_token=${mapboxToken}`;
  const response = await fetch(`https://api.mapbox.com/directions/v5/mapbox/walking/${path}?${query}`);
  if (!response.ok) throw new Error(`Directions request failed (${response.status})`);
  const route = (await response.json()).routes?.[0];
  if (!route) throw new Error("No walking route found");
  return { route, steps: route.legs.flatMap((leg: any) => leg.steps) as MapboxStep[] };
};

/** Drops the in-between points that send the walker to a dead end and back. */
export const withoutDetours = (points: Coordinates[], uTurns: Position[]): Coordinates[] => {
  const drop = new Set<Coordinates>();
  const between = points.slice(1, -1);
  for (const turn of uTurns) {
    const [closest] = [...between].sort(
      (a, b) => distanceBetween([a.longitude, a.latitude], turn) - distanceBetween([b.longitude, b.latitude], turn)
    );
    if (closest) drop.add(closest);
  }
  return points.filter((p) => !drop.has(p));
};

/** Snaps the planned points to real footpaths and returns turn-by-turn steps. */
export const fetchWalkingRoute = async (points: Coordinates[]): Promise<WalkingRoute> => {
  let stops = limitPoints(points).filter(
    (p, i, all) =>
      i === 0 ||
      distanceBetween([p.longitude, p.latitude], [all[i - 1].longitude, all[i - 1].latitude]) > 1
  );
  if (stops.length < 2) throw new Error("A route needs at least two different points");

  let { route, steps } = await requestRoute(stops);
  for (let attempt = 0; attempt < 3; attempt++) {
    const uTurns = steps.filter((s) => s.maneuver.modifier === "uturn").map((s) => s.maneuver.location);
    const fewer = withoutDetours(stops, uTurns);
    if (fewer.length === stops.length) break;
    stops = fewer;
    ({ route, steps } = await requestRoute(stops));
  }

  let at = 0;
  return {
    line: route.geometry.coordinates,
    distance: route.distance,
    duration: route.duration,
    steps: steps.map((step) => {
      const start = at;
      at += step.distance;
      return {
        instruction: step.maneuver.instruction,
        type: step.maneuver.type ?? "",
        modifier: step.maneuver.modifier ?? "",
        at: start,
      };
    }),
  };
};
