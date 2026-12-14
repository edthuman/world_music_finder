import { NextResponse, type NextRequest } from "next/server";
import { getRandomTrack } from "@/lib/random-track";
import { regionCodes } from "@/lib/regions";

const validSeed = /^[A-Za-z0-9-]{1,64}$/;
const validPosition = /^\d{1,9}$/;

export async function GET(
  request: NextRequest,
  ctx: RouteContext<"/api/regions/[code]/random-track">,
) {
  const { code } = await ctx.params;
  if (!regionCodes.has(code)) {
    return NextResponse.json({ error: "Unknown region" }, { status: 404 });
  }

  const { searchParams } = request.nextUrl;
  const seed = searchParams.get("seed");
  const position = searchParams.get("position");
  const explicit = searchParams.get("explicit")?.toLowerCase();
  if (seed !== null && !validSeed.test(seed)) {
    return NextResponse.json(
      { error: "Invalid seed provided" },
      { status: 400 },
    );
  }
  if (position !== null && !validPosition.test(position)) {
    return NextResponse.json(
      { error: "Invalid position provided" },
      { status: 400 },
    );
  }

  if (explicit !== undefined && explicit !== "true" && explicit !== "false") {
    return NextResponse.json(
      { error: "Invalid explicit provided" },
      { status: 400 },
    );
  }

  try {
    const { track, total } = await getRandomTrack(code, {
      seed: seed ?? undefined,
      position: position === null ? undefined : Number(position),
      includeExplicit: explicit !== "false",
    });
    if (!track) {
      return NextResponse.json(
        {
          error:
            total === 0
              ? "No songs for this region yet"
              : "No more songs for this region",
        },
        { status: 404 },
      );
    }
    return NextResponse.json(
      { ...track, total },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error(`Could not get a random song for ${code}`, error);
    return NextResponse.json(
      { error: "Something went wrong getting a song for this region" },
      { status: 500 },
    );
  }
}
