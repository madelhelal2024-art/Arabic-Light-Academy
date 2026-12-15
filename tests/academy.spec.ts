import { test, expect, type Page } from "@playwright/test";
const base = "http://127.0.0.1:3215";
const act = async (page: Page, p: any, expected = 200) => {
  const r = await page.request.post("/api/academy", {
    headers: { Origin: base, "X-Academy": "1" },
    data: p,
  });
  const d = await r.json();
  expect(r.status(), JSON.stringify(d.error)).toBe(expected);
  return d;
};
const sign = async (page: Page, role: string) => {
  await page.goto("/login");
  await page.locator("[name=email]").fill(role + "@academy.test");
  await page
    .locator("[name=password]")
    .fill(process.env["PREVIEW_" + role.toUpperCase()]!);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(new RegExp("/lms/" + role + "$"));
  await expect(page.locator("h1")).toHaveText("Dashboard");
};
test("Public V18 pages, plans, 6 placement fields, Arabic and mobile menu", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#logo")).toBeVisible();
  await expect(page.locator("#home h1")).toContainText("Learn Arabic");
  await expect(page.locator("#home .ala-card")).toHaveCount(4);
  await page.screenshot({ path: "test-results/website.png" });
  await page.goto("/pricing");
  await page.locator("[data-plans] select").first().selectOption("7");
  await expect(page.locator(".price span").first()).toHaveText("$84.00");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ar");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.screenshot({ path: "test-results/arabic.png" });
  await page.locator("#menu").click();
  await expect(page.locator("#nav")).toBeVisible();
  await page.goto("/ar/quranic-arabic");
  await page.locator("main a[href*='placement']").first().click();
  await expect(page.locator("select[name=program]")).toHaveValue(
    "Qur’anic Arabic",
  );
  await page.goto("/placement");
  let f = page.locator("#placement-form");
  await f.locator("[name=name]").fill("Test applicant");
  await f.locator("[name=email]").fill("placement@example.test");
  await f.locator("[name=country]").fill("Egypt");
  await f.locator("[name=zone]").selectOption("Africa/Cairo");
  await f.locator("button").click();
  await expect(f.getByRole("status")).toContainText("saved");
  await page.screenshot({ path: "test-results/form.png", fullPage: true });
});
test("Admin sign in, builder, draft isolation, publication and history", async ({
  page,
}) => {
  await sign(page, "admin");
  await page.screenshot({ path: "test-results/admin.png" });
  await page
    .getByRole("button", { name: "Website Studio", exact: true })
    .first()
    .click();
  await page
    .getByRole("button", { name: "Arabic Light Academy", exact: true })
    .first()
    .click();
  await expect(page.locator(".studio")).toBeVisible();
  await expect(page.frameLocator("iframe").locator("h1")).toBeVisible();
  await page.screenshot({ path: "test-results/editor.png" });
  await page.getByTitle("Mobile", { exact: true }).click();
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByRole("button", { name: "Text", exact: true }).click();
  await page
    .locator(".inspector:not(.left) textarea")
    .first()
    .fill("Test headline");
  await page.getByTitle("Move up").nth(1).click();
  await page.getByTitle("Undo").click();
  await page.getByTitle("Redo").click();
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByRole("status")).toHaveText("Draft saved");
  expect(await (await page.request.get("/")).text()).not.toContain(
    "Test headline",
  );
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Published to preview");
  expect(await (await page.request.get("/")).text()).toContain("Test headline");
  await page.getByTitle("History").click();
  await page.getByRole("button", { name: "Restore original V18" }).click();
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Published to preview");
  expect(await (await page.request.get("/")).text()).not.toContain(
    "Test headline",
  );
});
test("Role isolation, schedule, assignments, payments and private books", async ({
  browser,
  page,
}) => {
  const teacher = await browser.newPage(),
    student = await browser.newPage();
  expect((await page.request.get("/api/academy")).status()).toBe(401);
  expect(
    (
      await page.request.post("/api/academy", { data: { action: "login" } })
    ).status(),
  ).toBe(403);
  await sign(page, "admin");
  await sign(teacher, "teacher");
  await sign(student, "student");
  await student.goto("/lms/admin");
  await expect(student).toHaveURL(/lms\/student$/);
  const d = await (await page.request.get("/api/academy")).json();
  const t = d.users.find((x: any) => x.role === "teacher").id,
    s = d.users.find((x: any) => x.role === "student").id;
  const create = async (p: Page, kind: string, values: any, status = 200) =>
    (await act(p, { action: "create", kind, ...values }, status)).rows?.find(
      (x: any) => x.kind === kind,
    );
  await create(student, "course", { title: "No", teacher: t }, 403);
  await act(teacher, { action: "draft", page: {} }, 403);
  const course = (
    await create(page, "course", {
      title: "Reading",
      teacher: t,
      program: "Arabic Language",
    })
  ).id;
  await create(page, "enrollment", { course, student: s });
  await create(page, "enrollment", { course, student: s }, 409);
  const lesson = {
    course,
    title: "First",
    start: "2027-01-02T14:00Z",
    end: "2027-01-02T15:00Z",
  };
  const session = await create(teacher, "session", lesson);
  await create(teacher, "session", lesson, 409);
  await create(teacher, "attendance", {
    course,
    student: s,
    ref: session.id,
    status: "Present",
    body: "Good",
  });
  const task = await create(teacher, "assignment", {
    course,
    title: "Write",
    body: "Sentence",
  });
  const sub = await create(student, "submission", {
    ref: task.id,
    body: "أهلا",
  });
  await act(student, { action: "grade", id: sub.id, score: 100 }, 403);
  await act(teacher, {
    action: "grade",
    id: sub.id,
    score: 85,
    level: "Well done",
  });
  let data = await (await student.request.get("/api/academy")).json();
  expect(data.rows.find((x: any) => x.kind === "submission").score).toBe(85);
  expect(
    data.rows.some((x: any) =>
      ["audit", "placement", "publication"].includes(x.kind),
    ),
  ).toBe(false);
  const file = await page.request.post("/api/academy", {
    headers: { Origin: base, "X-Academy": "1" },
    multipart: {
      file: {
        name: "fixture.pdf",
        mimeType: "application/pdf",
        buffer: Buffer.from("%PDF-1.4\n%%EOF"),
      },
    },
  });
  const id = (await file.json()).fileId;
  expect(id).toBeTruthy();
  const book = await create(page, "book", {
    title: "PDF",
    file: id,
    amount: 10,
    mode: "Purchase",
  });
  expect((await student.request.get("/api/files/" + id)).status()).toBe(403);
  const order = await create(student, "order", { ref: book.id });
  expect((await student.request.get("/api/files/" + id)).status()).toBe(403);
  await act(page, { action: "status", id: order.id, status: "Approved" });
  expect((await student.request.get("/api/files/" + id)).status()).toBe(200);
  await act(page, { action: "toggle", id: s });
  expect((await student.request.get("/api/academy")).status()).toBe(401);
  await act(page, { action: "toggle", id: s });
  expect((await student.request.get("/api/academy")).status()).toBe(401);
  await teacher.goto("/lms/teacher#Teaching%20Studio");
  await expect(teacher.locator("canvas")).toBeVisible();
  await teacher.locator("canvas").click();
  await teacher.getByText("Arabic text", { exact: true }).click();
  await teacher.locator("canvas").click();
  await teacher.close();
  await student.close();
});
test("Arabic & English site map, links, images and viewport widths", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const map = await (await page.request.get("/sitemap.xml")).text();
  const paths = [...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (x) => new URL(x[1]).pathname,
  );
  expect(paths.length).toBeGreaterThan(34);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const path of paths) {
    await page.setViewportSize({ width: 390, height: 844 });
    const response = await page.goto(path);
    expect(response!.status(), path).toBe(200);
    const inspect = await page.evaluate(async () => {
      const imgs = [...document.images];
      for (const img of imgs) img.loading = "eager";
      await Promise.all(imgs.map((i) => i.decode().catch(() => null)));
      return {
        missing: imgs.filter((i) => !i.naturalWidth).map((i) => i.src),
        width: document.documentElement.scrollWidth,
        links: Array.from(document.links)
          .map((x) => new URL(x.href))
          .filter((u) => u.origin === location.origin)
          .map((x) => x.pathname),
        content: document.body.innerText,
      };
    });
    if (inspect.missing.length)
      errors.push(path + " missing " + inspect.missing.join(","));
    if (inspect.width > 392) errors.push(path + " width " + inspect.width);
    if (
      inspect.content.includes("__T") ||
      inspect.content.includes("undefined")
    )
      errors.push(path + " corrupt text");
    for (const url of inspect.links)
      if (![...paths, "/ar", "/login"].includes(url))
        errors.push(path + " → " + url);
    if (path === "/ar/")
      await expect(page.locator("h1")).toContainText("العربية");
    if (path === "/ar/" || path === "/ar/placement")
      await page.evaluate(() =>
        Promise.all(
          document
            .getAnimations()
            .filter((a) => a.effect?.getTiming().iterations !== Infinity)
            .map((a) => a.finished.catch(() => null)),
        ),
      );
    if (path === "/ar/" || path === "/ar/placement")
      await page.screenshot({
        path: "test-results/" + (path === "/ar/" ? "rtl" : "rtl-form") + ".png",
      });
  }
  expect(errors).toEqual([]);
});
test("Mobile page creation, SEO, Arabic and draft conflict", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await sign(page, "admin");
  await page.screenshot({ path: "test-results/phone-admin.png" });
  await page.goto("/lms/admin#Blog%20posts");
  await page.getByRole("button", { name: "New post" }).click();
  await page.locator("[name=title]").fill("Learning letters");
  await page.locator("[name=slug]").fill("learn-letters");
  await page.getByRole("button", { name: "Create", exact: true }).click();
  await page.getByText("SEO", { exact: true }).click();
  await page
    .getByRole("textbox", { name: "Description", exact: true })
    .fill("Lesson on letters");
  await page.getByRole("button", { name: "AR", exact: true }).click();
  await page
    .locator(".inspector:not(.left) textarea")
    .first()
    .fill("تعلّم الحروف");
  await page.screenshot({ path: "test-results/phone-editor.png" });
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Published to preview");
  const post = (
    await (await page.request.get("/api/academy")).json()
  ).rows.find((x: any) => x.slug === "learn-letters");
  await act(page, { action: "draft", page: post.page, base: "" }, 409);
  await act(
    page,
    {
      action: "draft",
      page: {
        ...post.page,
        menu: [{ en: "x", ar: "x", href: "javascript:alert(1)" }],
      },
      base: post.id,
    },
    400,
  );
  await page.goto("/ar/learn-letters");
  await expect(page.locator("main h2")).toContainText("تعلّم الحروف");
  await page.goto("/blog");
  await expect(page.locator('a[href="/learn-letters"]')).toBeVisible();
});

test("Admin navigation, placement follow-up, scoped course edits and logout", async ({
  page,
}) => {
  await sign(page, "admin");
  await act(page, {
    action: "request",
    kind: "placement",
    name: "Follow-up test",
    email: "review@sample.test",
    program: "Arabic Language",
    zone: "Africa/Cairo",
    country: "Egypt",
    period: "Morning",
  });
  const info = await (await page.request.get("/api/academy")).json();
  await act(page, {
    action: "create",
    kind: "course",
    title: "Beginner class",
    program: "Arabic Language",
    teacher: info.users.find((u: any) => u.role === "teacher").id,
  });
  await page.getByTitle("Refresh", { exact: true }).click();
  await expect(page.getByText("Follow-up test")).toBeVisible();
  await page.getByRole("button", { name: "Site Builder", exact: true }).click();
  await page.getByRole("button", { name: /Placement requests/ }).click();
  await expect(page.locator("h1")).toHaveText("Placement requests");
  await page
    .getByRole("row")
    .filter({ hasText: "Follow-up test" })
    .getByRole("button", { name: "View", exact: true })
    .click();
  await page.getByText("Update status").click();
  await page.locator("select[name=status]").selectOption("Assessed");
  await page.locator("textarea[name=level]").fill("Introductory Arabic");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(
    page.getByRole("row").filter({ hasText: "Follow-up test" }),
  ).toContainText("Assessed");
  await page.getByRole("button", { name: "Learning Content" }).click();
  await page
    .locator("nav")
    .getByRole("button", { name: "Courses", exact: true })
    .click();
  await page
    .getByRole("row")
    .filter({ hasText: "Beginner class" })
    .getByRole("button", { name: "View", exact: true })
    .click();
  await page.getByText("Edit details").click();
  await page.locator("input[name=title]").fill("Reading practice");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.locator("tbody")).toContainText("Reading practice");
  const result = await (await page.request.get("/api/academy")).json();
  const course = result.rows.find((x: any) => x.title === "Reading practice");
  expect(course.kind).toBe("course");
  await page.getByTitle("Sign out").click();
  await expect(page).toHaveURL(/\/login$/);
  expect((await page.request.get("/api/academy")).status()).toBe(401);
  await sign(page, "teacher");
  await act(page, { action: "edit", id: course.id, title: "No" }, 403);
  await page.goto("/lms/teacher#Courses");
  await expect(page.locator("tbody")).toContainText("Reading practice");
});

test("Header menu, file protection, drag and drop and undoable archiving", async ({
  page,
}) => {
  await sign(page, "admin");
  await page.goto("/lms/admin#Website%20Studio");
  await page.getByText("Header & footer", { exact: true }).click();
  await page.getByText("Menu", { exact: true }).click();
  await page.getByText("Add link", { exact: true }).click();
  const fields = page.locator(".inspector.left .box").last().locator("input");
  await fields.nth(0).fill("Questions");
  await fields.nth(1).fill("الأسئلة");
  await fields.nth(2).fill("/faq");
  await page.getByText("Publish", { exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Published to preview");
  expect(await (await page.request.get("/ar")).text()).toContain("الأسئلة</a>");
  await page.getByTitle("History").click();
  await page.getByText("Restore original V18").click();
  await page.getByText("Publish", { exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Published to preview");
  await page.getByText("Pages", { exact: true }).click();
  await page.getByText("New page", { exact: true }).click();
  await page.locator("input[name=title]").fill("Preview class");
  await page.locator("input[name=slug]").fill("preview-class");
  await page.getByText("Create", { exact: true }).click();
  await page.getByText("Add", { exact: true }).click();
  await page.getByText("Image", { exact: true }).click();
  await page.getByLabel("Upload image").setInputFiles("public/v18/logo.png");
  await expect(page.getByLabel("Image 1", { exact: true })).toHaveValue(
    /^\/api\/files\//,
  );
  const file = await page.getByLabel("Image 1", { exact: true }).inputValue();
  const anon = await page.context().browser()!.newContext({ baseURL: base });
  expect((await anon.request.get(file)).status()).toBe(403);
  const layers = page.locator(".layer");
  await layers.nth(1).dragTo(layers.nth(0));
  await expect(layers.nth(0)).toContainText("picture");
  await page.getByText("Publish", { exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Published to preview");
  expect((await anon.request.get(file)).status()).toBe(200);
  await page.getByText("SEO", { exact: true }).click();
  page.once("dialog", (d) => d.accept());
  await page.getByText("Archive page").click();
  await expect(page.locator("tbody")).toContainText("Archived");
  expect((await anon.request.get("/preview-class")).status()).toBe(404);
  expect((await anon.request.get(file)).status()).toBe(403);
  await page.getByText("Preview class", { exact: true }).click();
  await page.getByText("Publish", { exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Published to preview");
  expect((await anon.request.get("/preview-class")).status()).toBe(200);
  await anon.close();
});
