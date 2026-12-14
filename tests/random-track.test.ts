import { beforeEach, describe, expect, test } from "vitest";
import { getRandomTrack } from "@/lib/random-track";
import { clearTracks, seedTracks } from "./helpers";

/** Walks positions 0..count-1 for a seed and returns the song names in order. */
async function walk(regionCode: string, seed: string, count: number) {
  const names: string[] = [];
  for (let position = 0; position < count; position++) {
    const { track } = await getRandomTrack(regionCode, { seed, position });
    names.push(track!.name);
  }
  return names;
}

describe("getRandomTrack", () => {
  beforeEach(clearTracks);

  test("returns no song and a total of 0 for a region with no songs", async () => {
    expect(await getRandomTrack("FRA")).toEqual({ track: null, total: 0 });
  });

  test("returns the song's details with a Spotify link", async () => {
    await seedTracks("FRA", 1);

    expect(await getRandomTrack("FRA")).toEqual({
      track: {
        name: "FRA song 1",
        artists: "FRA artist 1",
        spotifyUrl: "https://open.spotify.com/track/FRA-track-1",
        imageUrl: null,
        explicit: false,
      },
      total: 1,
    });
  });

  test("says when a song is explicit", async () => {
    await seedTracks("FRA", 1, 1);

    expect((await getRandomTrack("FRA")).track?.explicit).toBe(true);
  });

  test("only returns songs saved for the requested region", async () => {
    await seedTracks("FRA", 5);
    await seedTracks("JPN", 5);

    for (let attempt = 0; attempt < 20; attempt++) {
      const { track } = await getRandomTrack("JPN");
      expect(track?.name).toMatch(/^JPN song/);
    }
  });

  test("can return every song in the region", async () => {
    await seedTracks("FRA", 3);

    const seen = new Set<string>();
    for (let attempt = 0; attempt < 100 && seen.size < 3; attempt++) {
      seen.add((await getRandomTrack("FRA")).track!.name);
    }
    expect(seen.size).toBe(3);
  });

  test("total counts only the region's songs, with or without a seed", async () => {
    await seedTracks("FRA", 4);
    await seedTracks("JPN", 7);

    expect((await getRandomTrack("FRA")).total).toBe(4);
    expect((await getRandomTrack("JPN", { seed: "abc" })).total).toBe(7);
  });

  describe("with a seed", () => {
    test("the same seed gives the same order", async () => {
      await seedTracks("FRA", 10);

      expect(await walk("FRA", "seed-a", 10)).toEqual(
        await walk("FRA", "seed-a", 10),
      );
    });

    test("walking every position returns each song exactly once", async () => {
      await seedTracks("FRA", 10);

      const names = await walk("FRA", "seed-a", 10);

      expect(new Set(names).size).toBe(10);
    });

    test("different seeds give different orders", async () => {
      await seedTracks("FRA", 10);

      expect(await walk("FRA", "seed-a", 10)).not.toEqual(
        await walk("FRA", "seed-b", 10),
      );
    });

    test("a seed without a position returns the first song of that order", async () => {
      await seedTracks("FRA", 10);

      const [first] = await walk("FRA", "seed-a", 1);
      const { track } = await getRandomTrack("FRA", { seed: "seed-a" });

      expect(track!.name).toBe(first);
    });

    test("returns no song past the end, but still reports the total", async () => {
      await seedTracks("FRA", 3);

      expect(
        await getRandomTrack("FRA", { seed: "seed-a", position: 3 }),
      ).toEqual({ track: null, total: 3 });
    });

    test("returns no song and a total of 0 for a region with no songs", async () => {
      expect(
        await getRandomTrack("FRA", { seed: "seed-a", position: 0 }),
      ).toEqual({ track: null, total: 0 });
    });
  });

  test("a position without a seed is ignored and gives a random song", async () => {
    await seedTracks("FRA", 3);

    const seen = new Set<string>();
    for (let attempt = 0; attempt < 100 && seen.size < 3; attempt++) {
      seen.add((await getRandomTrack("FRA", { position: 0 })).track!.name);
    }
    expect(seen.size).toBe(3);
  });

  describe("explicit song filtering", () => {
    test("includes explicit songs by default", async () => {
      await seedTracks("FRA", 5, 2);

      const names = new Set<string>();
      for (let position = 0; position < 5; position++) {
        const { track, total } = await getRandomTrack("FRA", {
          seed: "seed-a",
          position,
        });
        expect(total).toBe(5);
        names.add(track!.name);
      }
      expect(names.size).toBe(5);
    });

    test("total counts only non-explicit songs when explicit songs are excluded", async () => {
      await seedTracks("FRA", 5, 2);

      expect(
        (await getRandomTrack("FRA", { includeExplicit: false })).total,
      ).toBe(3);
      expect(
        (
          await getRandomTrack("FRA", {
            seed: "seed-a",
            includeExplicit: false,
          })
        ).total,
      ).toBe(3);
    });

    test("a random song is never explicit when explicit songs are excluded", async () => {
      await seedTracks("FRA", 5, 4);

      for (let attempt = 0; attempt < 30; attempt++) {
        const { track } = await getRandomTrack("FRA", {
          includeExplicit: false,
        });
        expect(track!.name).toBe("FRA song 5");
      }
    });

    test("walking every position returns each non-explicit song once when explicit songs are excluded", async () => {
      await seedTracks("FRA", 6, 3);

      const names: string[] = [];
      for (let position = 0; position < 3; position++) {
        const { track } = await getRandomTrack("FRA", {
          seed: "seed-a",
          position,
          includeExplicit: false,
        });
        names.push(track!.name);
      }

      expect(names.sort()).toEqual(["FRA song 4", "FRA song 5", "FRA song 6"]);
    });

    test("returns no song past the last non-explicit song, but still reports the total when explicit songs are excluded", async () => {
      await seedTracks("FRA", 6, 3);

      expect(
        await getRandomTrack("FRA", {
          seed: "seed-a",
          position: 3,
          includeExplicit: false,
        }),
      ).toEqual({ track: null, total: 3 });
    });

    test("returns no song and a total of 0 when every song for a region is explicit and explicit songs have been filtered out", async () => {
      await seedTracks("FRA", 3, 3);

      expect(await getRandomTrack("FRA", { includeExplicit: false })).toEqual({
        track: null,
        total: 0,
      });
    });
  });
});
