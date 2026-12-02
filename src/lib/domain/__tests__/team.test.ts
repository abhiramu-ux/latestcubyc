import { describe, expect, it } from "vitest";
import { assertCanRemove, newMemberSchema } from "../team";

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
