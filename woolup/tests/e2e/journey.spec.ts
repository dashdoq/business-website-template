import { expect, test, type Page } from "@playwright/test";
import { ADMIN } from "./setup";
import { actLikeAPerson, checkPage, linkFromEmail, login, visitor } from "./helpers";

test.describe.configure({ mode: "serial" });

const MAKER = { email: "greta@e2e.test", password: "slip-stitch-purl-7" };
const BUYER = { email: "paul@e2e.test", password: "warm-ears-in-winter" };
let anyone: Page, admin: Page, maker: Page, buyer: Page;

test.beforeAll(async ({ browser }) => {
  [anyone, admin, maker, buyer] = await Promise.all([visitor(browser), visitor(browser), visitor(browser), visitor(browser)]);
});

test("before launch, only the landing page is public", async () => {
  await anyone.goto("/");
  await expect(anyone.getByRole("heading", { level: 1 })).toHaveText("Your knitting deserves to be discovered.");
  await checkPage(anyone, "/");
  await checkPage(anyone, "/join/manage?id=x&key=y");
  for (const path of ["/shop", "/makers", "/cart", "/register", "/dashboard"]) {
    await anyone.goto(path);
    await expect(anyone).toHaveURL(/3100\/$/);
  }
  expect((await anyone.request.get("/api/uploads")).status()).toBe(404);
});

test("a maker registers and confirms", async () => {
  await maker.goto("/");
  await maker.getByRole("link", { name: "Join as a founding maker" }).first().click();
  await actLikeAPerson(maker);
  await maker.getByRole("button", { name: "Join as a founding maker" }).click();
  await expect(maker.getByText("Enter your first name.")).toBeVisible();
  await maker.getByLabel("First name").fill("Greta");
  await maker.getByLabel("Email address").first().fill(MAKER.email);
  await maker.getByLabel("Country you live in").selectOption("DE");
  await maker.getByText("Sweaters", { exact: true }).last().click();
  await maker.getByLabel(/I have read the/).check();
  await maker.getByRole("button", { name: "Join as a founding maker" }).click();
  await expect(maker.getByRole("heading", { name: "Check your inbox, Greta" })).toBeVisible();

  await maker.goto(await linkFromEmail(MAKER.email, /confirm-your-place/));
  const confirm = maker.getByRole("button", { name: /confirm/i });
  if (await confirm.isVisible()) await confirm.click();
  await expect(maker.getByRole("heading", { name: /Greta/ })).toBeVisible();
});

test("the administrator exports the list, grants access and invites", async () => {
  await login(admin, ADMIN);
  await admin.goto("/admin/registrations");
  await expect(admin.getByText(MAKER.email)).toBeVisible();
  const download = admin.waitForEvent("download");
  await admin.getByRole("link", { name: "Export CSV" }).click();
  expect((await download).suggestedFilename()).toMatch(/\.csv$/);

  await admin.goto("/admin/launch");
  await admin.getByRole("button", { name: "Turn on maker access" }).click();
  await expect(admin.getByRole("button", { name: "Turn off maker access" })).toBeVisible();
  await admin.goto("/admin/registrations");
  await admin.getByRole("button", { name: /Invite all 1 confirmed/ }).click();
  await admin.getByRole("dialog").getByRole("button", { name: /Send|Invite/ }).click();
  await expect(admin.getByRole("cell", { name: "Invited" })).toBeVisible();
});

test("nobody else can open the administration", async () => {
  await anyone.goto("/admin");
  await expect(anyone).toHaveURL(/\/login/);
  expect((await anyone.request.get("/admin/registrations/export", { maxRedirects: 0 })).status()).not.toBe(200);
});

test("the maker opens a shop before the marketplace opens", async () => {
  await maker.goto(await linkFromEmail(MAKER.email, /your-woolup-shop-is-ready/));
  await maker.getByLabel("Shop name").fill("Greta strickt");
  await maker.getByLabel("As a private person").check();
  await maker.getByLabel("I am 18 or older.").check();
  await maker.getByLabel(/I accept the/).check();
  await maker.getByLabel("Choose a password").fill(MAKER.password);
  await maker.getByRole("button", { name: "Open my shop" }).click();
  await expect(maker.getByRole("heading", { name: "Your shop is open, Greta" })).toBeVisible({ timeout: 20_000 });

  await maker.goto("/dashboard/shipping/new");
  await maker.getByLabel("Name of this profile").fill("Parcel");
  await maker.getByLabel(/All countries.*First piece|First piece.*All countries/).fill("9,50");
  await maker.getByRole("button", { name: "Use for the whole EU" }).click();
  await maker.getByLabel(/Germany.*First piece|First piece.*Germany/).fill("4,90");
  await maker.getByRole("button", { name: "Save profile" }).click();
  await expect(maker).toHaveURL(/\/dashboard\/shipping$/);

  await maker.goto("/dashboard/account");
  await maker.getByLabel("Full legal name").fill("Greta Example");
  await maker.getByLabel("Street and house number").fill("Teststr. 1");
  await maker.getByLabel("Postal code").fill("10115");
  await maker.getByLabel("Town or city").fill("Berlin");
  await maker.getByRole("button", { name: "Save details" }).click();
  await expect(maker.getByText(/saved/i).first()).toBeVisible();
});

test("the maker lists a piece with photos", async () => {
  await maker.goto("/dashboard/products/new");
  await maker.getByLabel("Name", { exact: true }).fill("Oatmeal cable sweater");
  await maker.getByRole("button", { name: "Publish" }).click();
  await expect(maker.getByText(/still missing|at least one photo/i).first()).toBeVisible();

  await maker.locator("input[type=file]").setInputFiles(["public/images/demo/cable-sweater.webp", "public/images/demo/cable-sweater-detail.webp"]);
  await expect(maker.getByRole("button", { name: "Remove photo 2" })).toBeVisible({ timeout: 20_000 });
  await maker.getByRole("button", { name: "Make main" }).click();
  await maker.getByRole("button", { name: "Move photo 2 forward" }).click();
  await maker.getByLabel("Category").selectOption({ label: "Sweaters" });
  await maker.getByRole("textbox", { name: "Description" }).fill("A heavy sweater with cables from hem to collar, knitted in one piece.");
  await maker.getByLabel(/Its story/).fill("My aunt drew the cables on the back of a train ticket.");
  await maker.getByText("Natural", { exact: true }).click();
  await maker.getByText("Hand wash cold", { exact: true }).click();
  await maker.getByLabel("One of a kind").check();
  await maker.getByRole("textbox", { name: "Price" }).fill("185");
  await maker.getByRole("button", { name: "Save and preview" }).click();
  await expect(maker.getByRole("heading", { name: "Oatmeal cable sweater" })).toBeVisible();
  await expect(maker.getByText("train ticket")).toBeVisible();

  await maker.goto("/dashboard/products");
  await maker.getByRole("link", { name: "Oatmeal cable sweater" }).click();
  await maker.getByRole("button", { name: "Publish" }).click();
  await expect(maker.getByText("For sale").first()).toBeVisible();
});

test("the marketplace opens, but only on purpose", async () => {
  await anyone.goto("/shop");
  await expect(anyone).toHaveURL(/3100\/$/);
  await admin.goto("/admin/launch");
  await admin.getByRole("button", { name: "Open the marketplace" }).click();
  const dialog = admin.getByRole("dialog");
  await dialog.getByRole("button", { name: "Open the marketplace" }).click();
  await expect(dialog).toBeVisible();
  await dialog.getByLabel(/to confirm/).fill("open woolup");
  await dialog.getByRole("button", { name: "Open the marketplace" }).click();
  await expect(admin.getByText("Open to everyone")).toBeVisible();
  await expect(async () => {
    await anyone.goto("/shop");
    await expect(anyone.getByRole("heading", { name: "Handmade knitwear" })).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 15_000 });
});

test("a buyer finds the piece and pays for it", async () => {
  await buyer.goto("/");
  await buyer.getByRole("searchbox").first().fill("cable");
  await buyer.keyboard.press("Enter");
  await buyer.getByRole("link", { name: "Oatmeal cable sweater" }).first().click();
  await expect(buyer.getByText("train ticket")).toBeVisible();
  await buyer.getByRole("button", { name: "Add to cart" }).click();
  await buyer.getByRole("link", { name: "Go to cart" }).click();
  await buyer.getByRole("link", { name: /checkout/i }).click();
  await expect(buyer).toHaveURL(/\/login/);

  await buyer.locator("main").getByRole("link", { name: /create an account/i }).click();
  await actLikeAPerson(buyer);
  await buyer.getByLabel("Your name").fill("Paul Buyer");
  await buyer.getByLabel("Email address").first().fill(BUYER.email);
  await buyer.getByLabel("Password", { exact: true }).fill(BUYER.password);
  await buyer.getByLabel("Country you live in").selectOption("FR");
  await buyer.getByLabel(/I accept/).check();
  await buyer.getByRole("button", { name: "Create account" }).click();
  await expect(buyer).toHaveURL(/\/checkout/, { timeout: 20_000 });
  await buyer.goto(await linkFromEmail(BUYER.email, /confirm-your-email/));
  const verify = buyer.getByRole("button", { name: /confirm/i });
  if (await verify.isVisible()) await verify.click();
  await expect(buyer.getByText(/confirmed/i).first()).toBeVisible();

  await buyer.goto("/checkout");
  await buyer.getByLabel("Full name").fill("Paul Buyer");
  await buyer.getByLabel("Street and house number").fill("1 rue Exemple");
  await buyer.getByLabel("Postal code").fill("75001");
  await buyer.getByLabel("Town or city").fill("Paris");
  await buyer.getByLabel("Country").selectOption("FR");
  await buyer.getByLabel(/I accept the/).check();
  await buyer.getByRole("button", { name: "Order and pay €194.50" }).click();
  await buyer.getByRole("button", { name: "Simulate a successful payment" }).click();
  await expect(buyer).toHaveURL(/\/checkout\/success/);
  await expect(buyer.getByRole("heading", { level: 1 })).toContainText(/thank you/i);
});

test("the only piece is now sold", async () => {
  await anyone.goto("/shop");
  await expect(anyone.getByText("Sold", { exact: true })).toBeVisible();
  await anyone.getByRole("link", { name: "Oatmeal cable sweater" }).click();
  await expect(anyone.getByRole("button", { name: "Add to cart" })).toHaveCount(0);
});

test("buyer and maker write to each other", async () => {
  await buyer.goto("/account/orders");
  await buyer.getByRole("link", { name: /WU-|Oatmeal/ }).first().click();
  await buyer.getByRole("link", { name: "Contact the maker" }).click();
  await buyer.getByLabel("Your message").fill("Could you add a card? It's a present.");
  await buyer.getByRole("button", { name: "Send message" }).click();
  await expect(buyer.getByText("It's a present.")).toBeVisible();
  await maker.goto("/dashboard/messages");
  await maker.getByRole("link", { name: /Paul/ }).click();
  await maker.getByLabel("Your reply").fill("Of course, with pleasure.");
  await maker.getByRole("button", { name: "Send" }).click();
  await expect(maker.getByText("with pleasure")).toBeVisible();
});

test("the maker sends it and gets paid once it arrives", async () => {
  await maker.goto("/dashboard/orders");
  await maker.getByRole("link", { name: /WU-|Oatmeal/ }).first().click();
  await maker.getByLabel(/^Carrier/).fill("DHL");
  await maker.getByLabel(/^Tracking number/).fill("JD0001");
  await maker.getByRole("button", { name: "Mark as sent" }).click();
  await expect(maker.getByText("On its way").first()).toBeVisible();

  await buyer.goto(await linkFromEmail(BUYER.email, /your-order-is-on-its-way/));
  await expect(buyer.getByText("JD0001")).toBeVisible();
  await buyer.getByRole("button", { name: "Yes, I have it" }).click();
  await buyer.getByText("Write a review").click();
  await buyer.getByRole("radio", { name: "5 stars" }).check({ force: true });
  await buyer.getByLabel("How is it?").fill("Heavier and softer than I expected.");
  await buyer.getByRole("button", { name: "Publish review" }).click();
  await expect(buyer.getByText("Heavier and softer than I expected.")).toBeVisible();

  await maker.goto("/dashboard/earnings");
  await expect(maker.getByText("€175.05").first()).toBeVisible();
  await maker.goto("/dashboard/reviews");
  await expect(maker.getByText("Heavier and softer")).toBeVisible();
});

test("a problem is reported, answered and settled with a refund", async () => {
  await buyer.goto("/account/orders");
  await buyer.getByRole("link", { name: /WU-|Oatmeal/ }).first().click();
  await buyer.getByRole("button", { name: "Report a problem" }).click();
  await buyer.getByLabel("Reason").selectOption({ index: 1 });
  await buyer.getByLabel("What happened?").fill("One cable has a hole.");
  await buyer.getByRole("dialog").getByRole("button", { name: "Send" }).click();
  await expect(buyer.getByText("One cable has a hole.")).toBeVisible();

  await admin.goto("/admin/disputes");
  await admin.getByRole("button", { name: "Decide" }).click();
  const decision = admin.getByRole("dialog");
  await decision.getByLabel("Refund to the buyer").fill("50");
  await decision.getByLabel("Explanation, sent to both sides").fill("Partial refund for the repair.");
  await decision.getByRole("button", { name: "Decide" }).click();
  await expect(admin.getByRole("heading", { name: "No open disputes" })).toBeVisible();
  await buyer.reload();
  await expect(buyer.getByText("Refunded: €50.00")).toBeVisible();
});

test("the buyer downloads their data and deletes the account", async () => {
  const data = await buyer.request.get("/api/account/export");
  expect(data.ok()).toBe(true);
  expect(await data.text()).toContain(BUYER.email);
  await buyer.goto("/account/privacy");
  await buyer.getByRole("button", { name: "Delete my account" }).click();
  const dialog = buyer.getByRole("dialog");
  await dialog.getByLabel("Your password").fill(BUYER.password);
  await dialog.getByRole("button", { name: "Delete my account" }).click();
  await expect(buyer).not.toHaveURL(/account/);
  await buyer.goto("/account");
  await expect(buyer).toHaveURL(/\/login/);
});
