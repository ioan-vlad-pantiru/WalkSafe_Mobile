import { distanceBetween, matchToRoute, routeBearing, nextStepIndex, type Position } from "../routeProgress";

// Roughly 380 m east, then 445 m north, in Cluj-Napoca.
const line: Position[] = [
  [23.58, 46.77],
  [23.585, 46.77],
  [23.585, 46.774],
];
const firstLeg = distanceBetween(line[0], line[1]);

describe("matchToRoute", () => {
  it("measures progress and distance from the line", () => {
    const match = matchToRoute(line, [23.5825, 46.7701]);
    expect(match.along).toBeCloseTo(firstLeg / 2, -1);
    expect(match.offset).toBeGreaterThan(10);
    expect(match.offset).toBeLessThan(12);
    expect(match.segment).toBe(0);
  });

  it("continues past the corner", () => {
    const match = matchToRoute(line, [23.585, 46.772], firstLeg);
    expect(match.along).toBeCloseTo(firstLeg + distanceBetween(line[1], [23.585, 46.772]), -1);
    expect(match.segment).toBe(1);
  });

  it("does not jump ahead when the route comes back along the same street", () => {
    const thereAndBack: Position[] = [line[0], line[1], line[0]];
    const user: Position = [23.581, 46.77];
    expect(matchToRoute(thereAndBack, user, 60).along).toBeLessThan(100);
    expect(matchToRoute(thereAndBack, user, firstLeg * 2 - 90).along).toBeGreaterThan(firstLeg);
  });
});

describe("routeBearing", () => {
  it("points along the current part of the route", () => {
    expect(routeBearing(line, matchToRoute(line, [23.5825, 46.77]))).toBeCloseTo(90, 0);
    expect(routeBearing(line, matchToRoute(line, [23.585, 46.772], firstLeg))).toBeCloseTo(0, 0);
  });
});

describe("nextStepIndex", () => {
  const steps = [{ at: 0 }, { at: 200 }, { at: 500 }];
  it("skips the departure and moves on once a turn is passed", () => {
    expect(nextStepIndex(steps, 0)).toBe(1);
    expect(nextStepIndex(steps, 195)).toBe(2);
    expect(nextStepIndex(steps, 499)).toBe(2);
  });
});
