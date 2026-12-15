import { connection, NextResponse } from "next/server";
import { isPasswordRequired, isRequestAuthenticated } from "@/lib/auth";
import { getActiveModel, isApiKeyConfigured } from "@/lib/gemini";

export async function GET() {
  await connection();
  const authenticated = await isRequestAuthenticated();
  return NextResponse.json({
    apiKeyConfigured: isApiKeyConfigured(),
    activeModel: getActiveModel(),
    passwordRequired: isPasswordRequired(),
    authenticated,
  });
}
