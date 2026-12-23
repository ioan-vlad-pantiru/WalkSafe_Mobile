export type RouteItem = {
  id: number;
  title: string;
  distance?: string | null;
  estimated_time?: string | null;
  average_rating?: string | null;
  photos?: string[];
  user?: { id: number; username: string; photo: string | null };
  tags?: string[];
  visibility?: "public" | "private";
  created_at?: string;
};

export type Review = {
  id: number;
  user?: { id: number; username: string; photo: string | null };
  rating: number;
  description?: string | null;
  votes?: number;
  created_at?: string;
};

export type RouteDetails = RouteItem & {
  route: { lat: string; long: string }[];
  reviews?: Review[];
};

export const toCoordinates = (points: RouteDetails["route"] = []) =>
  points
    .map((p) => ({ latitude: parseFloat(p.lat), longitude: parseFloat(p.long) }))
    .filter((p) => Number.isFinite(p.latitude) && Number.isFinite(p.longitude));
