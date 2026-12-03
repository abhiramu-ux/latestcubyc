import { describe, expect, it } from "vitest";
import { assertCanRemove, newMemberSchema, parseBulk, suggestPassword } from "../team";

const people = [
  { id: "a1", role: "admin" as const, active: true },
  { id: "a2", role: "admin" as const, active: false },
  { id: "m1", role: "member" as const, active: true },
];

describe("assertCanRemove", () => {
  it("refuses to remove the last active admin", () => {
    expect(() => assertCanRemove(people, "a1")).toThrow("At least one admin must remain");
  });
  it("allows removing a member", () => {
    expect(() => assertCanRemove(people, "m1")).not.toThrow();
  });
  it("allows removing an admin when another active admin exists", () => {
    expect(() => assertCanRemove([...people, { id: "a3", role: "admin", active: true }], "a1")).not.toThrow();
  });
});

describe("newMemberSchema", () => {
  const ok = { fullName: "Keshav R", email: "Keshav@Christ.in ", phone: "", role: "member", roleGroup: "Caller", password: "fest2027ok" };
  it("accepts a valid person and normalises the email", () => {
    const r = newMemberSchema.parse(ok);
    expect(r.email).toBe("keshav@christ.in");
  });
  it("rejects a short password", () => {
    expect(newMemberSchema.safeParse({ ...ok, password: "short" }).success).toBe(false);
  });
  it("rejects an unknown role", () => {
    expect(newMemberSchema.safeParse({ ...ok, role: "owner" }).success).toBe(false);
  });
});

describe("suggestPassword", () => {
  it("is long enough and follows the readable pattern", () => {
    const pw = suggestPassword();
    expect(pw).toMatch(/^cubyc-\d{4}-[a-z]+-[a-z2-9]{4}$/);
    expect(newMemberSchema.shape.password.safeParse(pw).success).toBe(true);
  });
  it("does not repeat across many draws", () => {
    const set = new Set(Array.from({ length: 500 }, () => suggestPassword()));
    expect(set.size).toBe(500);
  });
});

describe("parseBulk", () => {
  it("reads comma and tab separated rows, skipping a header", () => {
    const r = parseBulk("Name,Email,Phone\nKeshav R, Keshav@Christ.in, 98450 12345\nAnu M\tanu@christ.in\n");
    expect(r.errors).toEqual([]);
    expect(r.rows).toEqual([
      { fullName: "Keshav R", email: "keshav@christ.in", phone: "98450 12345" },
      { fullName: "Anu M", email: "anu@christ.in", phone: "" },
    ]);
  });
  it("reports lines without an email, without a name, and duplicates", () => {
    const r = parseBulk("Keshav R, keshav@christ.in\njust a name\n, nobody@christ.in\nKeshav again, KESHAV@christ.in");
    expect(r.rows).toHaveLength(1);
    expect(r.errors).toEqual(["Line 2: no email found", "Line 3: no name before the email", "Line 4: keshav@christ.in is listed twice"]);
  });
});
