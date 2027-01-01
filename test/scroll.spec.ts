import { expect, test, type Page } from "@playwright/test";

for (const setup of ["window", "data-router", "container", "late-container"]) {
  test.describe(setup, () => {
    const errors: string[] = [];

    test.beforeEach(async ({ page }) => {
      errors.length = 0;
      page.on("pageerror", (error) => errors.push(error.message));
      await page.addInitScript(
        (value) => sessionStorage.setItem("setup", value),
        setup,
      );
      await page.goto("/");
      await expect(heading(page, "Home")).toBeAttached();
    });

    test.afterEach(() => expect(errors).toEqual([]));

    const scroller = (page: Page) =>
      page.locator(setup.endsWith("container") ? "main" : "html");

    async function scrollTo(page: Page, top: number) {
      await scroller(page).evaluate(
        (element, top) => element.scrollTo({ top, behavior: "instant" }),
        top,
      );
      // Let the browser send the scroll event, as it does for a real user.
      await page.waitForTimeout(100);
    }

    const expectScroll = (page: Page, top: number) =>
      expect
        .poll(() => scroller(page).evaluate((element) => element.scrollTop))
        .toBeCloseTo(top, 0);

    async function open(page: Page, link: string, title = link) {
      await page.getByRole("link", { name: link, exact: true }).click();
      await expect(heading(page, title)).toBeAttached();
    }

    test("starts new pages at the top", async ({ page }) => {
      await scrollTo(page, 1500);
      await open(page, "About");
      await expectScroll(page, 0);
    });

    test("restores the position on Back and Forward", async ({ page }) => {
      await scrollTo(page, 1500);
      await open(page, "About");
      await scrollTo(page, 900);
      await page.goBack();
      await expectScroll(page, 1500);
      await page.goForward();
      await expectScroll(page, 900);
    });

    test("restores the position after a shorter page", async ({ page }) => {
      await scrollTo(page, 1500);
      await open(page, "Short");
      await page.goBack();
      await expectScroll(page, 1500);
    });

    test("restores the position on reload", async ({ page }) => {
      await scrollTo(page, 1500);
      await open(page, "About");
      await scrollTo(page, 900);
      await page.reload();
      await expectScroll(page, 900);
      await page.goBack();
      await expectScroll(page, 1500);
    });

    test("restores the position after a full page load", async ({ page }) => {
      await scrollTo(page, 1500);
      await page.goto("/about");
      await expect(heading(page, "About")).toBeAttached();
      await page.goBack();
      await expectScroll(page, 1500);
    });

    test("starts at the top when the URL is opened again", async ({ page }) => {
      await scrollTo(page, 1500);
      await page.goto("/about");
      await page.goto("/");
      await expect(heading(page, "Home")).toBeAttached();
      await page.waitForTimeout(200);
      await expectScroll(page, 0);
    });

    test("waits for content that loads late", async ({ page }) => {
      await open(page, "Late");
      await scrollTo(page, 2500);
      await open(page, "Short");
      await page.goBack();
      await expectScroll(page, 2500);
    });

    test("restores the position after a lazy page", async ({ page }) => {
      await scrollTo(page, 1500);
      await open(page, "Lazy");
      await expectScroll(page, 0);
      await page.goBack();
      await expectScroll(page, 1500);
    });

    test("stops waiting when the user interacts", async ({ page }) => {
      await open(page, "Late");
      await scrollTo(page, 2500);
      await open(page, "Short");
      await page.goBack();
      await expect(heading(page, "Loading")).toBeAttached();
      await page.keyboard.press("Shift");
      await expect(heading(page, "Late")).toBeAttached();
      await page.waitForTimeout(200);
      await expectScroll(page, 0);
    });

    test("scrolls to the hash target", async ({ page }) => {
      await open(page, "Section", "About");
      await expectSectionAtTop(page);
    });

    test("scrolls to a hash target that renders late", async ({ page }) => {
      await open(page, "Late section", "Late");
      await expectSectionAtTop(page);
    });

    test("keeps the position with preserveScroll", async ({ page }) => {
      await scrollTo(page, 1500);
      await open(page, "Tab 2", "Home");
      await expect(page).toHaveURL("/?tab=2");
      await expectScroll(page, 1500);
      await open(page, "About");
      await page.goBack();
      await expectScroll(page, 1500);
    });

    test("works without scrollTo, which jsdom lacks", async ({ page }) => {
      await page.addInitScript(() => {
        Reflect.deleteProperty(Element.prototype, "scrollTo");
        Reflect.deleteProperty(Element.prototype, "scrollIntoView");
      });
      await page.reload();
      await expect(heading(page, "Home")).toBeAttached();
      await open(page, "Section", "About");
      await open(page, "Home");
    });
  });
}

const heading = (page: Page, name: string) =>
  page.getByRole("heading", { level: 1, name, exact: true });

const expectSectionAtTop = (page: Page) =>
  expect
    .poll(() =>
      page
        .locator("#section")
        .evaluate((element) => element.getBoundingClientRect().top),
    )
    .toBeCloseTo(0, 0);
