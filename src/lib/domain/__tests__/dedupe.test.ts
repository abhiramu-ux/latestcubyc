import { describe, expect, it } from "vitest";
import {
  findDuplicates,
  normalizeCompany,
  normalizeEmail,
  normalizeLinkedIn,
  normalizePhone,
} from "../dedupe";

describe("normalizePhone", () => {
  it("reduces Indian formats to the same 10 digits", () => {
    for (const p of ["+91 98831 79066", "9883179066", "098831-79066", "91-9883179066"]) {
      expect(normalizePhone(p)).toBe("9883179066");
    }
  });
  it("recovers numbers Excel stored as floats", () => {
    expect(normalizePhone(7042719992)).toBe("7042719992");
    expect(normalizePhone("7.042719992E9")).toBe("7042719992");
  });
  it("rejects things that are not phone numbers", () => {
    expect(normalizePhone("22")).toBeNull();
    expect(normalizePhone("")).toBeNull();
    expect(normalizePhone(null)).toBeNull();
  });
});

describe("normalizeCompany", () => {
  it("ignores case and trailing spaces", () => {
    expect(normalizeCompany("OutNorm Capital ")).toBe(normalizeCompany("outnorm capital"));
  });
  it("drops a trailing bracketed tag", () => {
    expect(normalizeCompany("Axis Bank (IIMB)")).toBe("axis bank");
  });
  it("drops legal and generic suffixes", () => {
    expect(normalizeCompany("Bombay Shaving Co.")).toBe(normalizeCompany("Bombay Shaving Company"));
    expect(normalizeCompany("Sample Foods Pvt Ltd")).toBe("sample foods");
    expect(normalizeCompany("Samsung India")).toBe("samsung");
  });
  it("keeps a name that is only a suffix word", () => {
    expect(normalizeCompany("India")).toBe("india");
  });
});

describe("email and LinkedIn", () => {
  it("lower-cases and trims email", () => {
    expect(normalizeEmail(" KAVITA.S@razorpay.in ")).toBe("kavita.s@razorpay.in");
    expect(normalizeEmail("not an email")).toBeNull();
  });
  it("reduces LinkedIn URLs to the profile slug", () => {
    expect(normalizeLinkedIn("linkedin.com/in/jainsukesh")).toBe(
      normalizeLinkedIn("https://www.linkedin.com/in/JainSukesh/"),
    );
    expect(normalizeLinkedIn("http://linkedin.com/in/parneetkaur06/")).toBe("in/parneetkaur06");
    expect(normalizeLinkedIn("")).toBeNull();
  });
});

describe("findDuplicates", () => {
  const existing = {
    companies: [{ id: "c1", name: "Bombay Shaving Company" }],
    contacts: [
      { id: "p1", name: "Rishi Kapoor", phone: "90096 55118", email: "rishi.kapoor@beardo.in", linkedin: null },
    ],
  };
  it("matches a company by normalised name", () => {
    expect(findDuplicates({ kind: "company", name: "bombay shaving co" }, existing)).toEqual([
      { kind: "company", id: "c1", by: "name" },
    ]);
  });
  it("matches a contact by phone even when the name differs", () => {
    expect(
      findDuplicates({ kind: "contact", name: "R. Kapoor", phone: "+91 9009655118" }, existing),
    ).toEqual([{ kind: "contact", id: "p1", by: "phone" }]);
  });
  it("returns nothing for a new contact", () => {
    expect(findDuplicates({ kind: "contact", name: "New Person", email: "x@y.com" }, existing)).toEqual([]);
  });
});
