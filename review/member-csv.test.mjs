import { test } from "node:test";
import assert from "node:assert/strict";
import { loadTs } from "./load-ts.mjs";

const { parseMemberCsv, parseCsvRecords } = loadTs("../src/lib/member-csv.ts");
const { generateInviteCode } = loadTs("../src/lib/invite-code.ts");

test("quoted units with commas and escaped quotes stay in one field", () => {
  const text =
    '﻿email,role,unit\r\nA@Example.com,resident,"Block A, 4"\n"b@example.com",guard,"Gate ""North"""\n';
  assert.deepEqual(parseCsvRecords(text)[1], ["A@Example.com", "resident", "Block A, 4"]);
  const { rows, errors } = parseMemberCsv(text);
  assert.deepEqual(errors, []);
  assert.deepEqual(rows, [
    { email: "a@example.com", role: "resident", unit_label: "Block A, 4" },
    { email: "b@example.com", role: "guard", unit_label: 'Gate "North"' },
  ]);
});

test("unknown roles and missing emails are reported, not silently changed", () => {
  const { rows, errors } = parseMemberCsv(
    "email,role,unit\nx@example.com,manager,1\n,resident,2\n\ny@example.com,,3\n",
  );
  assert.deepEqual(rows, [{ email: "y@example.com", role: "resident", unit_label: "3" }]);
  assert.equal(errors.length, 2);
  assert.match(errors[0], /Line 2: role "manager"/);
  assert.match(errors[1], /Line 3: missing email/);
});

test("header without email column is rejected", () => {
  assert.deepEqual(parseMemberCsv("name,unit\nAda,1").rows, []);
  assert.match(parseMemberCsv("name,unit\nAda,1").errors[0], /email column/);
});

test("invite codes are random, readable and pass the database format", () => {
  const codes = new Set(Array.from({ length: 200 }, () => generateInviteCode("GRD")));
  assert.equal(codes.size, 200);
  for (const code of codes) assert.match(code, /^GRD-[A-HJKMNP-Z2-9]{4}-[A-HJKMNP-Z2-9]{4}$/);
});

test("notifications only follow in-app links", () => {
  const { safeNotificationLink } = loadTs("../src/lib/notification-link.ts");
  assert.equal(safeNotificationLink("/app/security"), "/app/security");
  for (const bad of [
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
    "",
    null,
  ]) {
    assert.equal(safeNotificationLink(bad), null);
  }
});
