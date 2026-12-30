import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";
import { preview } from "vite";
import axe from "axe-core";

const avatarPath = fileURLToPath(new URL("../../public/images/image-avatar.jpg", import.meta.url));
let server, browser, url;

before(async () => {
  server = await preview({ preview: { host: "127.0.0.1", port: 0, strictPort: true } });
  url = `http://127.0.0.1:${server.httpServer.address().port}/conference-ticket-generator/`;
  browser = await chromium.launch();
});

after(async () => {
  await browser?.close();
  await server?.close();
});

async function open(t, width = 1440, options = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, ...options });
  t.after(() => context.close());
  // Tests must not depend on external font requests.
  await context.route("https://fonts.googleapis.com/**", route => route.abort());
  const page = await context.newPage();
  await page.goto(url);
  return page;
}

const fileInput = page => page.locator('input[type="file"]');
const focused = locator => locator.evaluate(el => el === document.activeElement);

async function fillDetails(page, { name = "Yehuda Hason", email = "yehuda@example.com", github = "yehudahason" } = {}) {
  await page.getByRole("textbox", { name: "Full Name" }).fill(name);
  await page.getByRole("textbox", { name: "Email Address" }).fill(email);
  await page.getByRole("textbox", { name: "GitHub Username" }).fill(github);
}

async function upload(page) {
  await fileInput(page).setInputFiles(avatarPath);
  await page.getByText("Change Image", { exact: true }).waitFor();
}

async function assertTicketImagesLoaded(page, width) {
  // React can mount the ticket before Chromium finishes loading its images.
  await page.locator(".ticket").waitFor();
  assert.equal(await page.locator(".ticket img").count(), 3, `Ticket images at ${width}px`);
  try {
    await page.waitForFunction(() => [...document.images].every(img => img.complete && img.naturalWidth > 0), undefined, { timeout: 5000 });
  } catch (error) {
    const unloaded = await page.evaluate(() => [...document.images]
      .filter(img => !img.complete || img.naturalWidth === 0)
      .map(img => ({
        src: img.src.startsWith("data:") ? "uploaded avatar" : img.src,
        complete: img.complete,
        naturalWidth: img.naturalWidth,
      })));
    assert.fail(`Ticket images failed to load at ${width}px: ${JSON.stringify(unloaded)} (${error.message})`);
  }
}

async function audit(page) {
  await page.addScriptTag({ content: axe.source });
  const violations = await page.evaluate(async () => (await window.axe.run({
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
  })).violations.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target) })));
  assert.deepEqual(violations, []);
}

test("empty submission announces errors and focuses the first required field", async t => {
  const page = await open(t);
  assert.equal(await fileInput(page).count(), 1);
  await page.getByRole("button", { name: "Generate My Ticket" }).click();
  assert.match(await page.locator(".form-alert").innerText(), /correct the highlighted fields/i);
  assert.equal(await focused(fileInput(page)), true);
  for (const field of ["avatar", "name", "email", "github"]) {
    assert.equal(await page.locator(`#${field}`).getAttribute("aria-invalid"), "true");
    assert.ok(await page.locator(`#${field}-error`).isVisible());
  }
});

test("keyboard alone can choose an avatar, fill the form, generate a ticket and restart", async t => {
  const page = await open(t);
  await page.keyboard.press("Tab");
  assert.equal(await focused(fileInput(page)), true);
  const chooser = page.waitForEvent("filechooser");
  await page.keyboard.press("Space");
  await (await chooser).setFiles(avatarPath);
  await page.getByText("Change Image", { exact: true }).waitFor();
  assert.equal(await fileInput(page).count(), 1);
  assert.match(await page.getByRole("status").textContent(), /Avatar selected/);
  assert.equal(await focused(fileInput(page)), true);
  await page.keyboard.press("Tab");
  assert.equal(await focused(page.getByRole("button", { name: "Remove Image" })), true);
  for (const [label, value] of [["Full Name", "Ada Lovelace"], ["Email Address", "ada@example.com"], ["GitHub Username", "ada"]]) {
    await page.keyboard.press("Tab");
    assert.equal(await focused(page.getByRole("textbox", { name: label })), true);
    await page.keyboard.type(value);
  }
  await page.keyboard.press("Tab");
  assert.equal(await focused(page.getByRole("button", { name: "Generate My Ticket" })), true);
  await page.keyboard.press("Enter");
  const heading = page.getByRole("heading", { level: 1 });
  assert.match(await heading.innerText(), /Congrats, Ada Lovelace!/);
  assert.equal(await focused(heading), true);
  assert.match(await page.locator(".ticket-number").textContent(), /#\d{5}$/);
  assert.match(await page.locator(".ticket-github").textContent(), /@ada/);
  await assertTicketImagesLoaded(page, 1440);
  assert.match(await page.locator(".intro p").innerText(), /No email is sent/);
  await page.keyboard.press("Tab");
  assert.equal(await focused(page.getByRole("button", { name: "Generate another ticket" })), true);
  await page.keyboard.press("Enter");
  assert.equal(await focused(heading), true);
  assert.equal(await page.getByRole("textbox", { name: "Full Name" }).inputValue(), "");
});

test("image change and removal maintain one input, focus and announced status", async t => {
  const page = await open(t);
  await upload(page);
  const chooser = page.waitForEvent("filechooser");
  await page.getByText("Change Image", { exact: true }).click();
  const original = await readFile(avatarPath);
  await (await chooser).setFiles({ name: "replacement.jpg", mimeType: "image/jpeg", buffer: original });
  await page.getByText("Change Image", { exact: true }).waitFor();
  await page.waitForFunction(() => document.querySelector('[role="status"]')?.textContent.includes("Avatar selected: replacement.jpg."));
  await page.getByRole("button", { name: "Remove Image" }).click();
  assert.equal(await focused(fileInput(page)), true);
  assert.equal(await fileInput(page).inputValue(), "");
  assert.match(await page.getByRole("status").textContent(), /Avatar removed/);
  assert.equal(await page.locator(".avatar-preview").count(), 0);
});

test("incorrect file type, oversized file and corrupt image are rejected and announced", async t => {
  const page = await open(t);
  for (const [file, expected] of [
    [{ name: "wrong.txt", mimeType: "text/plain", buffer: Buffer.from("test") }, /Choose a JPG or PNG/],
    [{ name: "big.png", mimeType: "image/png", buffer: Buffer.alloc(512001) }, /File too large/],
    [{ name: "corrupt.jpg", mimeType: "image/jpeg", buffer: Buffer.from("invalid image data") }, /could not be opened/],
  ]) {
    await fileInput(page).setInputFiles(file);
    await page.locator("#avatar-error").waitFor();
    await page.waitForFunction(expected => document.querySelector("#avatar-error")?.textContent.includes(expected), expected.source);
    assert.match(await page.locator("#avatar-error").innerText(), expected);
    assert.match(await page.locator(".avatar-field [role=alert]").textContent(), expected);
    assert.equal(await fileInput(page).getAttribute("aria-invalid"), "true");
  }
  await upload(page);
  assert.equal(await fileInput(page).getAttribute("aria-invalid"), "false");
});

test("dragging and dropping a valid image synchronizes the same native file input", async t => {
  const page = await open(t);
  const bytes = Array.from(await readFile(avatarPath));
  await page.locator(".upload-area").evaluate((target, data) => {
    const transfer = new DataTransfer();
    transfer.items.add(new File([new Uint8Array(data)], "dropped.jpg", { type: "image/jpeg" }));
    target.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: transfer }));
  }, bytes);
  await page.getByText("Change Image", { exact: true }).waitFor();
  assert.match(await fileInput(page).inputValue(), /dropped\.jpg$/);
  await fillDetails(page);
  await page.getByRole("button", { name: "Generate My Ticket" }).click();
  assert.equal(await page.locator(".ticket").count(), 1);
});

test("a previously valid field becoming invalid is blocked, then correction succeeds", async t => {
  const page = await open(t);
  await upload(page);
  await fillDetails(page);
  const email = page.getByRole("textbox", { name: "Email Address" });
  await email.fill("bad-email");
  await page.getByRole("button", { name: "Generate My Ticket" }).click();
  assert.equal(await focused(email), true);
  assert.match(await page.locator("#email-error").innerText(), /valid email/);
  assert.equal(await page.locator(".ticket").count(), 0);
  await email.fill("new@example.com");
  assert.equal(await email.getAttribute("aria-invalid"), "false");
  await page.getByRole("button", { name: "Generate My Ticket" }).click();
  assert.match(await page.locator(".intro p").innerText(), /new@example.com/);
});

test("responsive form and ticket stay within the viewport even with long attendee data", async t => {
  for (const width of [320, 375, 768, 1440]) {
    const page = await open(t, width);
    const noOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    assert.equal(await noOverflow(), true, `Form at ${width}px`);
    await upload(page);
    await fillDetails(page, { name: "A".repeat(100), github: "g".repeat(39) });
    await page.getByRole("button", { name: "Generate My Ticket" }).click();
    await assertTicketImagesLoaded(page, width);
    assert.equal(await noOverflow(), true, `Ticket at ${width}px`);
    const ticket = await page.locator(".ticket").boundingBox();
    const details = await page.locator(".ticket-attendee-details").boundingBox();
    assert.ok(details.x + details.width <= ticket.x + ticket.width * 0.81 + 1);
    assert.ok(details.y + details.height <= ticket.y + ticket.height + 1);
  }
});

test("WCAG A/AA automated checks pass for initial, invalid, selected and generated states", async t => {
  const page = await open(t, 375);
  await audit(page);
  await page.getByRole("button", { name: "Generate My Ticket" }).click();
  await audit(page);
  await upload(page);
  await fillDetails(page);
  await audit(page);
  await page.getByRole("button", { name: "Generate My Ticket" }).click();
  await audit(page);
});

test("forced colors preserves upload focus and readable ticket heading", async t => {
  const page = await open(t, 375, { forcedColors: "active" });
  await page.keyboard.press("Tab");
  assert.equal(await focused(fileInput(page)), true);
  assert.equal(await page.locator("#avatar-action").evaluate(el => getComputedStyle(el).outlineStyle), "solid");
  await upload(page);
  await fillDetails(page);
  await page.getByRole("button", { name: "Generate My Ticket" }).click();
  assert.notEqual(await page.locator(".gradient-text").evaluate(el => getComputedStyle(el).webkitTextFillColor), "rgba(0, 0, 0, 0)");
});
