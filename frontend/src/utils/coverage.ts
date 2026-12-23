import type { Coordinates } from "./walkingRoute";

/** The part of Cluj-Napoca that the backend's street graph covers. */
const AREA = { south: 46.73, north: 46.805, west: 23.49, east: 23.715 };

export const isCovered = ({ latitude, longitude }: Coordinates): boolean =>
  latitude >= AREA.south && latitude <= AREA.north && longitude >= AREA.west && longitude <= AREA.east;

/** The same area as "west,south,east,north", for limiting a place search to it. */
export const COVERED_BBOX = [AREA.west, AREA.south, AREA.east, AREA.north].join(",");
