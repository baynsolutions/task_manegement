/**
 * Feature + timing smoke test against local Next.js + Neon.
 * Run: npx tsx scripts/smoke-test.ts
 */
import "dotenv/config";

const BASE = process.env.SMOKE_BASE_URL ?? "http://localhost:3000";

type Step = { name: string; ok: boolean; ms: number; detail?: string };

async function timed(
  name: string,
  fn: () => Promise<{ ok: boolean; detail?: string }>,
): Promise<Step> {
  const t0 = Date.now();
  try {
    const result = await fn();
    return { name, ok: result.ok, ms: Date.now() - t0, detail: result.detail };
  } catch (e) {
    return {
      name,
      ok: false,
      ms: Date.now() - t0,
      detail: e instanceof Error ? e.message : String(e),
    };
  }
}

async function get(path: string) {
  const res = await fetch(`${BASE}${path}`, {
    redirect: "manual",
    headers: { Accept: "text/html" },
  });
  return res;
}

async function main() {
  const steps: Step[] = [];

  steps.push(
    await timed("GET /login", async () => {
      const res = await get("/login");
      const text = await res.text();
      const ok =
        res.status === 200 &&
        (text.includes("Sign in") || text.includes("Secure access"));
      return { ok, detail: `status=${res.status} bytes=${text.length}` };
    }),
  );

  steps.push(
    await timed("GET / (guest)", async () => {
      const res = await get("/");
      // 200 home or redirect to login/dashboard
      const ok = res.status === 200 || (res.status >= 300 && res.status < 400);
      return { ok, detail: `status=${res.status}` };
    }),
  );

  steps.push(
    await timed("GET /dashboard/super-admin (guest → redirect)", async () => {
      const res = await get("/dashboard/super-admin");
      const loc = res.headers.get("location") ?? "";
      const ok =
        (res.status === 307 || res.status === 302 || res.status === 303) &&
        loc.includes("/login");
      return { ok, detail: `status=${res.status} location=${loc}` };
    }),
  );

  // CSRF + credentials login via Auth.js
  steps.push(
    await timed("Login super admin", async () => {
      const csrfRes = await fetch(`${BASE}/api/auth/csrf`);
      const { csrfToken } = (await csrfRes.json()) as { csrfToken: string };
      const cookie = csrfRes.headers.getSetCookie?.() ?? [];
      const cookieHeader = cookie.map((c) => c.split(";")[0]).join("; ");

      const body = new URLSearchParams({
        csrfToken,
        email: "super@printpress.local",
        password: "password123",
        callbackUrl: `${BASE}/dashboard`,
        json: "true",
      });

      const loginRes = await fetch(`${BASE}/api/auth/callback/credentials`, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Cookie: cookieHeader,
        },
        body,
        redirect: "manual",
      });

      const setCookies = loginRes.headers.getSetCookie?.() ?? [];
      const sessionCookie = [...cookie, ...setCookies]
        .map((c) => c.split(";")[0])
        .join("; ");

      const dash = await fetch(`${BASE}/dashboard/super-admin`, {
        headers: { Cookie: sessionCookie },
        redirect: "manual",
      });
      const html = dash.status === 200 ? await dash.text() : "";
      const ok =
        dash.status === 200 &&
        (html.includes("Super Admin") || html.includes("Operations"));
      // stash cookie for next steps
      (globalThis as { __smokeCookie?: string }).__smokeCookie = sessionCookie;
      return {
        ok,
        detail: `login=${loginRes.status} dash=${dash.status} bytes=${html.length}`,
      };
    }),
  );

  const cookie = (globalThis as { __smokeCookie?: string }).__smokeCookie ?? "";

  for (const path of [
    "/dashboard/super-admin",
    "/dashboard/super-admin/settings",
    "/dashboard/profile",
    "/dashboard/inbox",
  ] as const) {
    steps.push(
      await timed(`Authed GET ${path}`, async () => {
        const res = await fetch(`${BASE}${path}`, {
          headers: { Cookie: cookie },
          redirect: "manual",
        });
        const text = res.status === 200 ? await res.text() : "";
        const ok = res.status === 200 && text.length > 500;
        return { ok, detail: `status=${res.status} bytes=${text.length}` };
      }),
    );
  }

  steps.push(
    await timed("Neon prisma ping", async () => {
      const { execSync } = await import("child_process");
      const out = execSync("npx tsx scripts/neon-ping.ts", {
        encoding: "utf8",
        cwd: process.cwd(),
      });
      const line = out.trim().split(/\r?\n/).pop() ?? "";
      const parsed = JSON.parse(line) as { ok: boolean; ms: number };
      return {
        ok: parsed.ok,
        detail: line,
      };
    }),
  );

  console.log("\n=== SMOKE / TIMING RESULTS ===\n");
  let failed = 0;
  for (const s of steps) {
    const mark = s.ok ? "PASS" : "FAIL";
    if (!s.ok) failed += 1;
    console.log(`${mark}  ${s.ms.toString().padStart(5)}ms  ${s.name}`);
    if (s.detail) console.log(`      ${s.detail}`);
  }
  console.log(
    `\n${steps.length - failed}/${steps.length} passed. Slowest: ${Math.max(...steps.map((s) => s.ms))}ms\n`,
  );
  if (failed) process.exitCode = 1;
}

main();
