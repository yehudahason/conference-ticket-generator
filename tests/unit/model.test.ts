import { test } from "vitest";
import assert from "node:assert/strict";
import {
  MAX_AVATAR_BYTES,
  createTicketNumber,
  normalizeRegistration,
  validateAvatarFile,
  validateField,
  validateRegistration,
} from "../../src/features/ticket/model.ts";

const details = { name: "Yehuda Hason", email: "yehuda@example.com", github: "@yehudahason" };

test("all required fields, including the avatar, have explicit errors", () => {
  const errors = validateRegistration({ name: "", email: "", github: "" }, "Choose an avatar.");
  assert.deepEqual(Object.keys(errors), ["avatar", "name", "email", "github"]);
  assert.equal(errors.avatar, "Choose an avatar.");
  assert.deepEqual(validateRegistration(details), {});
});

test("validation uses the current form values, not a previously valid value", () => {
  assert.deepEqual(validateRegistration(details), {});
  assert.ok(validateRegistration({ ...details, name: " " }).name);
  assert.ok(validateRegistration({ ...details, email: "not-an-email" }).email);
  assert.ok(validateRegistration({ ...details, github: " " }).github);
});

test("email validation accepts trimmed values and rejects malformed addresses", () => {
  for (const email of ["person@example.com", " user+tag@domain.co.il "]) {
    assert.equal(validateField("email", email), undefined);
  }
  for (const email of ["", "person", "a@b", "@example.com", "a b@example.com", "a@@example.com"]) {
    assert.ok(validateField("email", email), email);
  }
});

test("GitHub usernames accept optional @ and reject invalid characters, hyphens and lengths", () => {
  for (const username of ["user", "@user", "@a-b", "x".repeat(39)]) {
    assert.equal(validateField("github", username), undefined);
  }
  for (const username of ["@@user", "user name", "a--b", "-ab", "ab-", "_user", "x".repeat(40)]) {
    assert.ok(validateField("github", username), username);
  }
});

test("input is trimmed and GitHub usernames receive exactly one @ prefix", () => {
  const values = { name: "  Ada  ", email: " a@example.com ", github: " ada " };
  assert.deepEqual(normalizeRegistration(values), {
    name: "Ada", email: "a@example.com", github: "@ada",
  });
  assert.equal(normalizeRegistration({ ...values, github: "@ada" }).github, "@ada");
});

test("avatar validation checks MIME type, empty data and the 500 KB limit", () => {
  for (const type of ["image/jpeg", "image/png"]) {
    assert.equal(validateAvatarFile({ type, size: MAX_AVATAR_BYTES }), undefined);
    assert.ok(validateAvatarFile({ type, size: MAX_AVATAR_BYTES + 1 }));
    assert.ok(validateAvatarFile({ type, size: 0 }));
  }
  assert.match(validateAvatarFile({ type: "image/svg+xml", size: 20 }), /JPG or PNG/);
});

test("ticket numbers always use exactly five digits", () => {
  assert.equal(createTicketNumber(() => 0), "#00000");
  assert.equal(createTicketNumber(() => 0.00123), "#00123");
  assert.equal(createTicketNumber(() => 0.99999999), "#99999");
});
