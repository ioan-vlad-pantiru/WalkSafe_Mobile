import { limitPoints, withoutDetours } from "../walkingRoute";

jest.mock("../apiHelper", () => ({ mapboxToken: "test" }));

const point = (longitude: number, latitude = 46.77) => ({ longitude, latitude });

describe("limitPoints", () => {
  it("keeps the first and last point", () => {
    const points = Array.from({ length: 100 }, (_, i) => i);
    const limited = limitPoints(points);
    expect(limited).toHaveLength(25);
    expect([limited[0], limited[24]]).toEqual([0, 99]);
  });
});

describe("withoutDetours", () => {
  const route = [point(23.58), point(23.581), point(23.582), point(23.583)];
  it("drops the point next to a U-turn and never the ends", () => {
    expect(withoutDetours(route, [[23.58101, 46.77]])).toEqual([route[0], route[2], route[3]]);
    expect(withoutDetours(route, [[23.58, 46.77]])).toEqual([route[0], route[2], route[3]]);
    expect(withoutDetours([route[0], route[3]], [[23.58, 46.77]])).toEqual([route[0], route[3]]);
  });
});
