import { NextResponse } from "next/server";
import { isRequestAuthenticated } from "@/lib/auth";
import { readOptionalLocalSeeds } from "@/lib/storage";

export async function GET() {
  if (!(await isRequestAuthenticated())) {
    return NextResponse.json(
      { error: "認証が必要です。" },
      { status: 401 }
    );
  }

  const seeds = await readOptionalLocalSeeds();
  return NextResponse.json(seeds);
}
