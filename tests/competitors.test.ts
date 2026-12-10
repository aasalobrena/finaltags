import type { Competition } from "@wca/helpers";
import { describe, expect, it } from "vitest";
import { WCIF_EXTENSION_ID } from "../src/config";
import { deriveCompetitors } from "../src/domain/competitors";

type Entry = { id: number; country: string; rank: number };

const buildWcif = (
  firstRound: Entry[],
  finalists: number[],
  prioritizeLocals: boolean,
): Competition =>
  ({
    formatVersion: "1.0",
    id: "Test2026",
    name: "Test 2026",
    shortName: "Test 2026",
    persons: firstRound.map((entry) => ({
      registrantId: entry.id,
      name: `Person ${entry.id}`,
      wcaUserId: entry.id,
      countryIso2: entry.country,
      assignments: [],
    })),
    events: [
      {
        id: "333",
        rounds: [
          {
            id: "333-r1",
            format: "a",
            results: firstRound.map((entry) => ({
              personId: entry.id,
              ranking: entry.rank,
              attempts: [],
              best: 1000 + entry.rank,
              average: 1000 + entry.rank,
            })),
          },
          {
            id: "333-r2",
            format: "a",
            results: finalists.map((id) => ({
              personId: id,
              ranking: null,
              attempts: [],
              best: 0,
              average: 0,
            })),
          },
        ],
      },
    ],
    schedule: { venues: [] },
    extensions: [
      {
        id: WCIF_EXTENSION_ID,
        specUrl: "",
        data: {
          region: { type: "country", id: "ES", prioritizeLocals },
        },
      },
    ],
  }) as unknown as Competition;

const seeds = (wcif: Competition) =>
  Object.fromEntries(
    deriveCompetitors({ wcif, eventId: "333", countries: [] }).map(
      (competitor) => [competitor.name, competitor.seed],
    ),
  );

const firstRound: Entry[] = [
  { id: 1, country: "FR", rank: 1 },
  { id: 2, country: "ES", rank: 2 },
  { id: 3, country: "PT", rank: 3 },
  { id: 4, country: "ES", rank: 4 },
  { id: 5, country: "ES", rank: 5 },
];

describe("deriveCompetitors", () => {
  it("does not count a withdrawn local competitor in any seed", () => {
    expect(seeds(buildWcif(firstRound, [1, 3, 4, 5], true))).toEqual({
      "Person 1": 1,
      "Person 3": 2,
      "Person 4": 1,
      "Person 5": 2,
    });
  });

  it("ranks locals among locals when prioritizing a country", () => {
    expect(seeds(buildWcif(firstRound, [1, 2, 3, 4], true))).toEqual({
      "Person 1": 1,
      "Person 2": 1,
      "Person 3": 3,
      "Person 4": 2,
    });
  });

  it("does not count a withdrawn foreign competitor in any seed", () => {
    expect(seeds(buildWcif(firstRound, [2, 3, 4, 5], true))).toEqual({
      "Person 2": 1,
      "Person 3": 2,
      "Person 4": 2,
      "Person 5": 3,
    });
  });

  it("does not count withdrawn competitors when locals are not prioritized", () => {
    expect(seeds(buildWcif(firstRound, [2, 3, 4, 5], false))).toEqual({
      "Person 2": 1,
      "Person 3": 2,
      "Person 4": 3,
      "Person 5": 4,
    });
  });
});
