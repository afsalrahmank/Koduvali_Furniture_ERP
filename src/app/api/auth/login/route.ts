import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { DEMO_MODE, DEMO_PASSWORD, DEMO_USERNAME, demoSession } from "@/lib/demo/config";

/**
 * Koduvali Furniture login.
 *
 * Staff sign in with the app's own username/password (ERP_LOGIN_USERNAME /
 * ERP_LOGIN_PASSWORD). When those match, this route signs in to the backend
 * with the store's real credentials, which only ever live on the server.
 * The refresh token is handed to the client so token refresh keeps working
 * (the backend accepts it in the request body).
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const safeEqual = (a: string, b: string) => {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
};

export async function POST(req: Request) {
  if (DEMO_MODE) {
    const { username, password } = await req.json().catch(() => ({}));
    const ok = String(username ?? "").trim().toLowerCase() === DEMO_USERNAME && password === DEMO_PASSWORD;
    return ok
      ? NextResponse.json(demoSession(), { headers: { "Cache-Control": "no-store" } })
      : NextResponse.json({ message: "Incorrect username or password." }, { status: 401 });
  }

  const {
    ERP_LOGIN_USERNAME,
    ERP_LOGIN_PASSWORD,
    BACKEND_USERNAME,
    BACKEND_PASSWORD,
    BACKEND_STORE_CODE,
  } = process.env;
  const apiBase = (process.env.NEXT_PUBLIC_API_BASE_URL || "").replace(/\/+$/, "");

  if (!ERP_LOGIN_USERNAME || !ERP_LOGIN_PASSWORD || !BACKEND_USERNAME || !BACKEND_PASSWORD || !BACKEND_STORE_CODE || !apiBase) {
    return NextResponse.json({ message: "Login is not configured on the server." }, { status: 500 });
  }

  let body: { username?: unknown; password?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: "Invalid request." }, { status: 400 });
  }
  const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  // Evaluate both comparisons so timing doesn't reveal which one failed
  const userOk = safeEqual(username, ERP_LOGIN_USERNAME.toLowerCase());
  const passOk = safeEqual(password, ERP_LOGIN_PASSWORD);
  if (!userOk || !passOk) {
    await new Promise((r) => setTimeout(r, 400));
    return NextResponse.json({ message: "Incorrect username or password." }, { status: 401 });
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${apiBase}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        username: BACKEND_USERNAME,
        password: BACKEND_PASSWORD,
        storeCode: BACKEND_STORE_CODE,
      }),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ message: "Could not reach the server. Check your internet connection." }, { status: 502 });
  }

  const data = await upstream.json().catch(() => ({}));
  if (!upstream.ok) {
    return NextResponse.json(
      { message: data?.message || "Sign-in failed. Please try again." },
      { status: upstream.status === 401 ? 502 : upstream.status }
    );
  }

  let refreshToken: string | undefined = data.refreshToken;
  if (!refreshToken) {
    for (const c of upstream.headers.getSetCookie()) {
      const m = c.match(/^refreshToken=([^;]+)/);
      if (m) refreshToken = decodeURIComponent(m[1]);
    }
  }

  return NextResponse.json(
    {
      accessToken: data.accessToken,
      refreshToken,
      sessionId: data.sessionId,
      user: data.user,
      store: data.store,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
