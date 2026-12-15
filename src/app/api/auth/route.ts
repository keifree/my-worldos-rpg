import { NextRequest, NextResponse } from "next/server";
import {
  AUTH_COOKIE_NAME,
  createSessionToken,
  isPasswordRequired,
  verifyPassword,
} from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    if (!isPasswordRequired()) {
      return NextResponse.json({ authenticated: true });
    }

    const body = (await request.json()) as { password?: string };
    const password = body.password ?? "";

    if (!verifyPassword(password)) {
      return NextResponse.json(
        { error: "パスワードが正しくありません。" },
        { status: 401 }
      );
    }

    const token = createSessionToken();
    const response = NextResponse.json({ authenticated: true });
    response.cookies.set(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return response;
  } catch {
    return NextResponse.json(
      { error: "認証処理中にエラーが発生しました。" },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ authenticated: false });
  response.cookies.delete(AUTH_COOKIE_NAME);
  return response;
}
