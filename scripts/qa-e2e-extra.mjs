import { chromium } from "playwright";

const BASE = "http://localhost:3000";
const results = [];
const rec = (id, ok, d = "") => {
  results.push({ id, status: ok ? "PASS" : "FAIL", d });
  console.log(`${ok ? "✓" : "✗"} ${id}${d ? " — " + d : ""}`);
};

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

async function login(email) {
  await page.context().clearCookies();
  await page.goto(`${BASE}/login`);
  await page.waitForSelector("#email");
  await page.fill("#email", email);
  await page.fill("#password", "password123");
  await page.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL(/\/dashboard\/(super-admin|admin|employee)/, {
    timeout: 60000,
  });
}

try {
  await login("admin.downtown@printpress.local");
  await page.goto(`${BASE}/dashboard/admin`);
  await page.waitForTimeout(1000);
  await page.getByRole("button", { name: /table/i }).click().catch(() => {});
  await page.waitForTimeout(600);

  const edit = page.getByRole("button", { name: /edit/i }).first();
  const hasEdit = await edit.isVisible().catch(() => false);
  rec("TASK-08 Edit control present", hasEdit);
  if (hasEdit) {
    await edit.click();
    await page.waitForTimeout(500);
    const title = page.locator('input[name="title"]').first();
    if (await title.isVisible().catch(() => false)) {
      const v = await title.inputValue();
      await title.fill(`${v} EDITED`);
      await page
        .locator("form")
        .filter({ has: page.locator('input[name="title"]') })
        .getByRole("button", { name: /save/i })
        .first()
        .click();
      await page.waitForTimeout(1800);
      rec(
        "TASK-09 Edit task save",
        await page.getByText(/EDITED/).first().isVisible().catch(() => false),
      );
    } else {
      rec("TASK-09 Edit task save", false, "form missing");
    }
  }

  const del = page.getByRole("button", { name: /delete/i }).first();
  const hasDel = await del.isVisible().catch(() => false);
  rec("TASK-10 Delete control present", hasDel);
  if (hasDel) {
    page.once("dialog", (d) => d.accept());
    await del.click();
    await page.waitForTimeout(1800);
    rec("TASK-11 Delete invoked", true);
  }

  await login("admin.westside@printpress.local");
  await page.goto(`${BASE}/dashboard/admin`);
  await page.waitForTimeout(1000);
  const jobLeak = await page
    .getByText(/QA Job/)
    .first()
    .isVisible()
    .catch(() => false);
  rec(
    "RBAC-05 Westside admin does not see Downtown QA jobs",
    !jobLeak,
    jobLeak ? "saw QA Job" : "clean",
  );

  await login("super@printpress.local");
  await page.goto(`${BASE}/dashboard/super-admin`);
  await page.waitForTimeout(1000);
  const manage = page.getByRole("button", { name: /manage/i }).first();
  rec("SA-05 Manage user control", await manage.isVisible().catch(() => false));
  await manage.click().catch(() => {});
  await page.waitForTimeout(600);
  const deact = page
    .getByRole("button", { name: /deactivate|disable|set inactive|inactive/i })
    .first();
  const hasDeact = await deact.isVisible().catch(() => false);
  rec("SA-06 Deactivate control visible", hasDeact);

  // Board/Table toggle on SA
  const board = page.getByRole("button", { name: /^board$/i }).first();
  const table = page.getByRole("button", { name: /^table$/i }).first();
  rec("UI-04 Board toggle", await board.isVisible().catch(() => false));
  rec("UI-05 Table toggle", await table.isVisible().catch(() => false));

  const n = await page.request.post(`${BASE}/api/notifications`);
  rec(
    "API-05 Mark notifications",
    n.ok() || [200, 204].includes(n.status()),
    `status=${n.status()}`,
  );

  // Cross-branch DM via SEND TO select (employee)
  await login("operator.downtown@printpress.local");
  await page.goto(`${BASE}/dashboard/inbox`);
  await page.waitForTimeout(1200);
  const sendTo = page.locator("select").first();
  let crossOk = false;
  if (await sendTo.isVisible().catch(() => false)) {
    const opts = await sendTo.locator("option").evaluateAll((els) =>
      els.map((e) => ({ v: e.value, t: e.textContent || "" })),
    );
    const west = opts.find((o) => /Westside Designer/i.test(o.t));
    if (west?.v) {
      await sendTo.selectOption(west.v);
      await page.waitForTimeout(600);
      const body = `Cross QA ${Date.now()}`;
      await page.getByPlaceholder(/message/i).fill(body);
      await page.getByRole("button", { name: /send/i }).click();
      await page.waitForTimeout(1500);
      crossOk = await page.getByText(body).first().isVisible().catch(() => false);
    }
  }
  rec("MSG-03b Cross-branch via SEND TO", crossOk);
} catch (e) {
  rec("SUPP-CRASH", false, String(e));
} finally {
  await browser.close();
  const pass = results.filter((x) => x.status === "PASS").length;
  const fail = results.filter((x) => x.status === "FAIL").length;
  console.log(`\nSUPPLEMENTAL: PASS ${pass} FAIL ${fail}`);
  if (fail) process.exitCode = 1;
}
