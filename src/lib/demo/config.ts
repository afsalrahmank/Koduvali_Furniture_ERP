/**
 * Demo mode runs the whole app on sample data inside the browser. No request
 * ever reaches the real backend. It is ON unless NEXT_PUBLIC_DEMO_MODE=false
 * (see next.config.ts).
 */
export const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE !== "false";

/** Sign-in shown on the demo's login page. Only ever unlocks sample data. */
export const DEMO_USERNAME = "demo";
export const DEMO_PASSWORD = "demo123";
export const DEMO_REFRESH_TOKEN = "demo-refresh-token";

const b64url = (v: object) =>
  btoa(JSON.stringify(v)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

/** An unsigned token that only satisfies the client's expiry checks. */
export const createDemoToken = () => {
  const now = Math.floor(Date.now() / 1000);
  return `${b64url({ alg: "none", typ: "JWT" })}.${b64url({ sub: "demo-user", iat: now, exp: now + 7 * 86400 })}.demo`;
};

export const demoSession = () => ({
  accessToken: createDemoToken(),
  refreshToken: DEMO_REFRESH_TOKEN,
  sessionId: "demo-session",
  user: { id: "demo-user", username: "demo", email: "demo@example.com", accountType: "store" },
  store: {
    id: "demo-store",
    storeName: "Koduvali Furniture (Demo)",
    storeCode: "DEMO",
    subscriptionPlan: "demo",
    subscriptionStatus: "active",
    trialEndsAt: new Date(Date.now() + 3650 * 86400000).toISOString(),
    isTrialExpired: false,
  },
});
