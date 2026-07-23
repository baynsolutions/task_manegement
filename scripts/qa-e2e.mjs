/**
 * Production-style E2E QA against local Next.js app.
 * Run: node scripts/qa-e2e.mjs
 */
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "fs";
import { join } from "path";

const BASE = process.env.QA_BASE_URL ?? "http://localhost:3000";
const PASSWORD = "password123";
const accounts = {
  super: "super@printpress.local",
  admin: "admin.downtown@printpress.local",
  adminWest: "admin.westside@printpress.local",
  employee: "operator.downtown@printpress.local",
  employeeWest: "designer.westside@printpress.local",
};

const results = [];
const screenshotDir = join(process.cwd(), "qa-artifacts");
mkdirSync(screenshotDir, { recursive: true });

function record(id, status, detail = "") {
  results.push({ id, status, detail });
  const mark = status === "PASS" ? "✓" : status === "FAIL" ? "✗" : "•";
  console.log(`${mark} [${status}] ${id}${detail ? ` — ${detail}` : ""}`);
}

async function shot(page, name) {
  await page.screenshot({
    path: join(screenshotDir, `${name}.png`),
    fullPage: true,
  });
}

async function dismissOverlays(page) {
  // Close Next.js error overlay if present
  for (const sel of [
    'button[aria-label="Close"]',
    '[data-nextjs-dialog-overlay]',
    'button:has-text("Close")',
  ]) {
    try {
      const el = page.locator(sel).first();
      if (await el.isVisible({ timeout: 300 }).catch(() => false)) {
        await el.click({ timeout: 500 }).catch(() => {});
      }
    } catch {
      /* ignore */
    }
  }
  await page.keyboard.press("Escape").catch(() => {});
}

async function login(page, email, password = PASSWORD) {
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" }).catch(() =>
    page.goto(`${BASE}/login`, { waitUntil: "domcontentloaded" }),
  );
  await dismissOverlays(page);
  await page.waitForSelector("#email", { timeout: 60000 });
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.getByRole("button", { name: /sign in/i }).click();
  // Wait until role home — /dashboard alone is only the intermediate hop.
  await page.waitForURL(
    /\/dashboard\/(super-admin|admin|employee)/,
    { timeout: 60000 },
  );
  await page.getByRole("button", { name: /sign out/i }).waitFor({
    timeout: 30000,
  });
  await dismissOverlays(page);
  await page.waitForTimeout(400);
  return page.url();
}

async function logout(page) {
  await dismissOverlays(page);
  const btn = page.getByRole("button", { name: /sign out|log out/i }).first();
  if (await btn.isVisible({ timeout: 3000 }).catch(() => false)) {
    await btn.click().catch(() => {});
  }
  await page.waitForTimeout(800);
  // Always clear cookies so the next login is clean (Auth.js redirect races).
  await page.context().clearCookies();
  await page.goto(`${BASE}/login`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#email", { timeout: 60000 });
  await page.waitForTimeout(200);
}

async function expectUrl(page, pattern, id) {
  const ok = pattern.test(page.url());
  record(id, ok ? "PASS" : "FAIL", page.url());
  return ok;
}

async function expectStatus(page, path, expectedStatuses, id, cookies) {
  const res = await page.request.get(`${BASE}${path}`, {
    headers: cookies ? undefined : {},
  });
  // Use page context cookies automatically via page.goto check instead
  const response = await page.goto(`${BASE}${path}`, {
    waitUntil: "domcontentloaded",
  });
  const status = response?.status() ?? 0;
  const finalUrl = page.url();
  const ok =
    expectedStatuses.includes(status) ||
    (expectedStatuses.includes("redirect") && finalUrl !== `${BASE}${path}`);
  record(id, ok ? "PASS" : "FAIL", `status=${status} url=${finalUrl}`);
  return ok;
}

async function run() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();
  const consoleErrors = [];
  page.on("pageerror", (err) => consoleErrors.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });

  const stamp = Date.now();
  const jobTitle = `QA Job ${stamp}`;
  const branchName = `QA Branch ${stamp}`;
  const newUserEmail = `qa.user.${stamp}@printpress.local`;

  try {
    // Warm Turbopack so tests don't race "Compiling..."
    await page.goto(`${BASE}/login`, { waitUntil: "networkidle", timeout: 90000 }).catch(() => {});
    await page.waitForSelector("#email", { timeout: 90000 });

    // ---------- AUTH ----------
    let url = await login(page, accounts.super);
    await expectUrl(page, /\/dashboard\/super-admin/, "AUTH-01 Super Admin lands on SA dashboard");
    await shot(page, "01-super-admin");

    await logout(page);
    url = await login(page, accounts.admin);
    await expectUrl(page, /\/dashboard\/admin/, "AUTH-02 Admin lands on admin dashboard");

    await logout(page);
    url = await login(page, accounts.employee);
    await expectUrl(page, /\/dashboard\/employee/, "AUTH-03 Employee lands on employee dashboard");

    // Bad password
    await logout(page);
    await page.goto(`${BASE}/login`);
    await page.fill("#email", accounts.employee);
    await page.fill("#password", "wrong-password");
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.waitForTimeout(2000);
    const stayedLogin =
      page.url().includes("/login") ||
      (await page.locator("text=/invalid/i").isVisible().catch(() => false));
    record(
      "AUTH-04 Bad password rejected",
      stayedLogin || page.url().includes("/login") ? "PASS" : "FAIL",
      page.url(),
    );

    // ---------- RBAC URL GUARDS ----------
    await login(page, accounts.employee);
    await page.goto(`${BASE}/dashboard/super-admin`);
    await page.waitForTimeout(1000);
    record(
      "RBAC-01 Employee blocked from SA dashboard",
      !page.url().includes("/super-admin") ? "PASS" : "FAIL",
      page.url(),
    );

    await page.goto(`${BASE}/dashboard/admin`);
    await page.waitForTimeout(1000);
    record(
      "RBAC-02 Employee blocked from Admin dashboard",
      !page.url().includes("/dashboard/admin") ||
        page.url().includes("/employee")
        ? "PASS"
        : "FAIL",
      page.url(),
    );

    await logout(page);
    await login(page, accounts.admin);
    await page.goto(`${BASE}/dashboard/super-admin`);
    await page.waitForTimeout(1000);
    record(
      "RBAC-03 Admin blocked from SA dashboard",
      !page.url().includes("/super-admin") ? "PASS" : "FAIL",
      page.url(),
    );

    // ---------- ADMIN: CREATE TASK ----------
    await page.goto(`${BASE}/dashboard/admin`);
    await page.waitForTimeout(800);
    await page.getByRole("button", { name: /\+?\s*new print job/i }).click();
    await page.fill("#title", jobTitle);
    await page.fill(
      "#description",
      "QA print specs: 500 A5 flyers, matte, CMYK",
    );
    // Select downtown operator
    const assignSelect = page.locator("#assignedToId");
    const options = await assignSelect.locator("option").allTextContents();
    const opIdx = options.findIndex((t) => /Downtown Operator/i.test(t));
    if (opIdx >= 0) {
      const values = await assignSelect.locator("option").evaluateAll((els) =>
        els.map((e) => e.value),
      );
      await assignSelect.selectOption(values[opIdx]);
    } else {
      // pick first non-empty
      const values = await assignSelect.locator("option").evaluateAll((els) =>
        els.map((e) => e.value).filter(Boolean),
      );
      if (values[0]) await assignSelect.selectOption(values[0]);
    }
    await page.getByRole("button", { name: /create job/i }).click();
    await page.waitForTimeout(2500);
    const jobVisible = await page.getByText(jobTitle).first().isVisible().catch(() => false);
    record("TASK-01 Admin creates print job", jobVisible ? "PASS" : "FAIL", jobTitle);
    await shot(page, "02-admin-created-job");

    // Admin should NOT see Accept for someone else's task as advance (assignee only)
    // (may still see the task)
    const acceptAsAdmin = await page
      .locator(`text=${jobTitle}`)
      .locator("xpath=ancestor::*[contains(@class,'rounded') or self::tr][1]")
      .getByRole("button", { name: /accept/i })
      .first()
      .isVisible()
      .catch(() => false);
    // Soft check — UI may hide advance for non-assignee
    record(
      "TASK-02 Admin cannot advance unassigned-to-self job (assignee-only)",
      !acceptAsAdmin ? "PASS" : "WARN",
      acceptAsAdmin ? "Accept visible for admin — authz may be UI-only leak" : "Advance hidden",
    );

    // ---------- EMPLOYEE LIFECYCLE ----------
    await logout(page);
    await login(page, accounts.employee);
    await page.goto(`${BASE}/dashboard/employee`);
    await page.waitForTimeout(1000);
    const empSeesJob = await page.getByText(jobTitle).first().isVisible().catch(() => false);
    record("TASK-03 Employee sees assigned job", empSeesJob ? "PASS" : "FAIL");

    // Advance PENDING → ACCEPTED → IN_PROGRESS → DONE (exact UI labels)
    async function clickExact(label) {
      const btn = page.getByRole("button", { name: label, exact: true }).first();
      if (!(await btn.isVisible({ timeout: 4000 }).catch(() => false))) return false;
      await btn.click();
      await page.waitForTimeout(1600);
      return true;
    }

    const accepted = await clickExact("Accept");
    record("TASK-04 Employee Accept", accepted ? "PASS" : "FAIL");
    const started = await clickExact("Start");
    record("TASK-04b Employee Start", started ? "PASS" : "FAIL");
    const markedDone = await clickExact("Mark done");
    record("TASK-05 Employee Mark done", markedDone ? "PASS" : "FAIL");
    await shot(page, "03-employee-after-advance");

    const reopen = await page
      .getByRole("button", { name: "Reopen job", exact: true })
      .first()
      .isVisible()
      .catch(() => false);
    record("TASK-05b DONE shows Reopen job", reopen ? "PASS" : "WARN");

    // ---------- RATING (ADMIN) ----------
    await logout(page);
    await login(page, accounts.admin);
    await page.goto(`${BASE}/dashboard/admin`);
    await page.waitForTimeout(1000);
    // Try to rate
    const rateBtn = page.getByRole("button", { name: /rate|submit rating|save rating/i }).first();
    const starBtn = page.locator('button[aria-label*="star"], button:has-text("★")').first();
    let rated = false;
    if (await page.getByText(jobTitle).first().isVisible().catch(() => false)) {
      // Click stars if present
      const stars = page.locator(`text=${jobTitle}`).locator("xpath=ancestor::*[self::article or self::div or self::tr][1]").locator("button").filter({ hasText: /★|☆|[1-5]/ });
      // Simpler: look for Rate form submit
      const submitRate = page.getByRole("button", { name: /save|submit|rate/i });
      // Click 5th star-like control if any
      const rateArea = page.locator("form").filter({ has: page.locator('input[name="rating"]') });
      if ((await rateArea.count()) > 0) {
        const form = rateArea.first();
        // click stars inside
        const starButtons = form.locator("button[type='button']");
        const sc = await starButtons.count();
        if (sc >= 4) {
          await starButtons.nth(3).click();
        }
        await form.getByRole("button", { name: /save|submit|rate/i }).click().catch(async () => {
          await form.locator('button[type="submit"]').click();
        });
        await page.waitForTimeout(1500);
        rated = true;
      }
    }
    record("TASK-06 Admin rates completed job", rated ? "PASS" : "WARN", rated ? "submitted" : "no rate form (task may not be DONE)");
    await shot(page, "04-admin-rating");

    // ---------- MESSAGING ----------
    await page.goto(`${BASE}/dashboard/inbox`);
    await page.waitForTimeout(1500);
    record(
      "MSG-01 Inbox loads",
      page.url().includes("/inbox") ? "PASS" : "FAIL",
      page.url(),
    );
    // Pick a contact
    const contact = page.locator("button, a, [role='button']").filter({
      hasText: /Westside Designer|Global Super|Downtown Operator|Westside Branch/i,
    }).first();
    let msgOk = false;
    if (await contact.isVisible({ timeout: 5000 }).catch(() => false)) {
      await contact.click();
      await page.waitForTimeout(800);
      const box = page.getByPlaceholder(/message/i);
      if (await box.isVisible().catch(() => false)) {
        const body = `QA message ${stamp}`;
        await box.fill(body);
        await page.getByRole("button", { name: /send/i }).click();
        await page.waitForTimeout(1500);
        msgOk = await page.getByText(body).first().isVisible().catch(() => false);
      }
    }
    record("MSG-02 Send DM", msgOk ? "PASS" : "FAIL");
    await shot(page, "05-inbox");

    // API checks with session cookies
    const notif = await page.request.get(`${BASE}/api/notifications?summary=1`);
    record(
      "API-01 Notifications summary",
      notif.ok() ? "PASS" : "FAIL",
      `status=${notif.status()}`,
    );
    const msgSum = await page.request.get(`${BASE}/api/messages/summary`);
    record(
      "API-02 Messages summary",
      msgSum.ok() ? "PASS" : "FAIL",
      `status=${msgSum.status()}`,
    );
    const contactsApi = await page.request.get(`${BASE}/api/messages/contacts`);
    record(
      "API-03 Messages contacts",
      contactsApi.ok() ? "PASS" : "FAIL",
      `status=${contactsApi.status()}`,
    );

    // ---------- PROFILE ----------
    await page.goto(`${BASE}/dashboard/profile`);
    await page.waitForTimeout(800);
    const nameInput = page.locator('input[name="name"]').first();
    if (await nameInput.isVisible().catch(() => false)) {
      const current = await nameInput.inputValue();
      await nameInput.fill(`${current.replace(/ QA$/, "")} QA`);
      await page.getByRole("button", { name: "Save profile", exact: true }).click();
      await page.waitForTimeout(1500);
      const updated = await nameInput.inputValue();
      record(
        "PROF-01 Update profile name",
        updated.includes("QA") ? "PASS" : "WARN",
        updated,
      );
      // revert
      await nameInput.fill(current.replace(/ QA$/, "") || "Downtown Branch Admin");
      await page.getByRole("button", { name: "Save profile", exact: true }).click();
      await page.waitForTimeout(1000);
    } else {
      record("PROF-01 Update profile name", "FAIL", "name input missing");
    }
    await shot(page, "06-profile");

    // ---------- SUPER ADMIN: branch + user + settings ----------
    await logout(page);
    await login(page, accounts.super);
    await page.goto(`${BASE}/dashboard/super-admin`);
    await page.waitForTimeout(1000);

    // Create branch
    await page.getByRole("button", { name: /\+?\s*new branch/i }).click();
    await page.fill("#branch-name", branchName);
    await page.fill("#branch-location", "99 QA Street");
    await page.getByRole("button", { name: /create branch/i }).click();
    await page.waitForTimeout(2500);
    const branchOk = await page.getByText(branchName).first().isVisible().catch(() => false);
    record("SA-01 Create branch", branchOk ? "PASS" : "FAIL", branchName);

    // Create user
    await page.getByRole("button", { name: /\+?\s*add person/i }).first().click();
    await page.waitForTimeout(400);
    await page.locator('input[name="name"]').fill("QA Temp Employee");
    await page.locator('input[name="email"]').fill(newUserEmail);
    await page.locator('input[name="password"]').fill("password123");
    // role select
    const roleSel = page.locator('select[name="role"]');
    if (await roleSel.isVisible().catch(() => false)) {
      await roleSel.selectOption("EMPLOYEE");
    }
    const branchSel = page.locator('select[name="branchId"]');
    if (await branchSel.isVisible().catch(() => false)) {
      const values = await branchSel.locator("option").evaluateAll((els) =>
        els.map((e) => ({ v: e.value, t: e.textContent || "" })),
      );
      const match = values.find((o) => o.t.includes(branchName));
      if (match?.v) await branchSel.selectOption(match.v);
      else {
        const first = values.find((o) => o.v);
        if (first?.v) await branchSel.selectOption(first.v);
      }
    }
    await page.locator("form").filter({ has: page.locator('input[name="email"]') }).getByRole("button", { name: /create|add/i }).click();
    await page.waitForTimeout(2500);
    const userOk =
      (await page.getByText(newUserEmail).first().isVisible().catch(() => false)) ||
      (await page.getByText("QA Temp Employee").first().isVisible().catch(() => false));
    record("SA-02 Create user", userOk ? "PASS" : "WARN", newUserEmail);
    await shot(page, "07-super-admin");

    // Brand settings
    await page.goto(`${BASE}/dashboard/super-admin/settings`);
    await page.waitForTimeout(1000);
    const brandInput = page.locator('input[name="brandName"]');
    if (await brandInput.isVisible().catch(() => false)) {
      const prev = await brandInput.inputValue();
      await brandInput.fill(`Messi QA ${stamp}`);
      await page
        .locator("form")
        .filter({ has: page.locator('input[name="brandName"]') })
        .getByRole("button", { name: /save/i })
        .first()
        .click();
      await page.waitForTimeout(1500);
      const after = await brandInput.inputValue();
      record(
        "SA-03 Update brand settings",
        after.includes("QA") ? "PASS" : "FAIL",
        after,
      );
      // restore
      await brandInput.fill(prev || "Messi Printing Press");
      await page
        .locator("form")
        .filter({ has: page.locator('input[name="brandName"]') })
        .getByRole("button", { name: /save/i })
        .first()
        .click();
      await page.waitForTimeout(1000);
    } else {
      record("SA-03 Update brand settings", "FAIL", "brandName missing");
    }
    await shot(page, "08-settings");

    // New user can log in
    await logout(page);
    let newUserLoginOk = false;
    try {
      await login(page, newUserEmail);
      newUserLoginOk = /\/dashboard\/employee/.test(page.url());
    } catch (e) {
      newUserLoginOk = false;
    }
    record("SA-04 New employee can login", newUserLoginOk ? "PASS" : "FAIL", page.url());

    // ---------- ANON GUARDS ----------
    await logout(page);
    await page.context().clearCookies();
    await page.goto(`${BASE}/dashboard/admin`);
    await page.waitForTimeout(1000);
    record(
      "AUTH-05 Anon redirected from dashboard",
      page.url().includes("/login") ? "PASS" : "FAIL",
      page.url(),
    );

    const anonApi = await page.request.get(`${BASE}/api/messages/summary`);
    record(
      "API-04 Anon messages API rejected",
      anonApi.status() === 401 || anonApi.status() === 403 || !anonApi.ok()
        ? "PASS"
        : "FAIL",
      `status=${anonApi.status()}`,
    );

    // ---------- CROSS-BRANCH MESSAGE ----------
    await login(page, accounts.employee);
    await page.goto(`${BASE}/dashboard/inbox`);
    await page.waitForTimeout(1200);
    const westContact = page.getByText(/Westside Designer/i).first();
    let cross = false;
    if (await westContact.isVisible({ timeout: 5000 }).catch(() => false)) {
      await westContact.click();
      await page.waitForTimeout(600);
      const box = page.getByPlaceholder(/message/i);
      const body = `Cross-branch QA ${stamp}`;
      await box.fill(body);
      await page.getByRole("button", { name: /send/i }).click();
      await page.waitForTimeout(1500);
      cross = await page.getByText(body).first().isVisible().catch(() => false);
    }
    record("MSG-03 Cross-branch messaging allowed", cross ? "PASS" : "WARN");

    // ---------- LEADERBOARD / PAGE SMOKE ----------
    await page.goto(`${BASE}/dashboard/employee`);
    await page.waitForTimeout(800);
    record(
      "UI-01 Employee dashboard renders",
      (await page.locator("body").innerText()).length > 50 ? "PASS" : "FAIL",
    );

    // Reopen check after DONE (reload employee board / table)
    await page.getByRole("button", { name: /table/i }).click().catch(() => {});
    await page.waitForTimeout(600);
    const reopen2 = await page
      .getByRole("button", { name: /reopen job/i })
      .first()
      .isVisible()
      .catch(() => false);
    record("TASK-07 Reopen control visible after DONE", reopen2 ? "PASS" : "WARN");

    await logout(page);
    await login(page, accounts.adminWest);
    await expectUrl(page, /\/dashboard\/admin/, "AUTH-06 Westside admin login");
    await page.goto(`${BASE}/dashboard/admin`);
    record(
      "UI-02 Westside admin dashboard",
      page.url().includes("/admin") ? "PASS" : "FAIL",
      page.url(),
    );

    // Employee cannot create jobs — no New print job on employee dashboard
    await logout(page);
    await login(page, accounts.employee);
    await page.goto(`${BASE}/dashboard/employee`);
    const createBtn = await page
      .getByRole("button", { name: /new print job/i })
      .isVisible()
      .catch(() => false);
    record(
      "RBAC-04 Employee has no create-job control",
      !createBtn ? "PASS" : "FAIL",
    );

    // Invalid login email format / empty handled by HTML required — skip
    // People page: view teammate
    await page.goto(`${BASE}/dashboard/admin`); // should bounce
    await page.waitForTimeout(500);
    // Find a people link from employee dashboard if any
    await page.goto(`${BASE}/dashboard/employee`);
    const peopleLink = page.getByRole("link", { name: /downtown|operator|admin|designer/i }).first();
    // Soft: profile self
    await page.getByRole("link", { name: /profile/i }).click().catch(async () => {
      await page.goto(`${BASE}/dashboard/profile`);
    });
    await page.waitForTimeout(800);
    record(
      "UI-03 Profile page loads",
      page.url().includes("/profile") ? "PASS" : "FAIL",
      page.url(),
    );

  } catch (err) {
    record("SUITE-CRASH", "FAIL", String(err));
    await shot(page, "99-crash").catch(() => {});
    console.error(err);
  } finally {
    // Console noise summary
    const uniqueErrors = [...new Set(consoleErrors)].slice(0, 15);
    if (uniqueErrors.length) {
      record(
        "CONSOLE-ERRORS",
        uniqueErrors.some((e) => /unexpected response|TypeError|ReferenceError/i.test(e))
          ? "FAIL"
          : "WARN",
        uniqueErrors.join(" | ").slice(0, 500),
      );
    } else {
      record("CONSOLE-ERRORS", "PASS", "none captured");
    }

    await browser.close();
  }

  const pass = results.filter((r) => r.status === "PASS").length;
  const fail = results.filter((r) => r.status === "FAIL").length;
  const warn = results.filter((r) => r.status === "WARN").length;

  const report = {
    base: BASE,
    when: new Date().toISOString(),
    summary: { pass, fail, warn, total: results.length },
    results,
  };
  writeFileSync(
    join(screenshotDir, "report.json"),
    JSON.stringify(report, null, 2),
  );

  console.log("\n========== QA SUMMARY ==========");
  console.log(`PASS ${pass}  FAIL ${fail}  WARN ${warn}  TOTAL ${results.length}`);
  console.log(`Artifacts: ${screenshotDir}`);
  if (fail > 0) process.exitCode = 1;
}

run();
