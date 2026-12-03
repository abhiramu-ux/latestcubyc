import { describe, expect, it } from "vitest";
import { findHeaderRow, guessMapping, parseCell, planImport, type ImportRecord } from "../plan";

describe("parseCell", () => {
  it("reads an Excel serial date", () => expect(parseCell(46337, "date")).toBe("2026-11-11"));
  it("reads an empty money cell as 0", () => expect(parseCell("", "money")).toBe(0));
  it("reads money with rupee sign and commas", () => expect(parseCell("₹ 5,00,000", "money")).toBe(500000));
  it("reads a phone stored in scientific notation", () => expect(parseCell("7.042719992E9", "phone")).toBe("7042719992"));
  it("trims text and turns blanks into null", () => {
    expect(parseCell("  Rapido ", "text")).toBe("Rapido");
    expect(parseCell("   ", "text")).toBeNull();
  });
});

describe("guessMapping", () => {
  it("maps the usual research-sheet headers", () => {
    expect(guessMapping(["COMPANY NAME", "Name", "LinkedIn URL", "Job Title", "Email ID", "Phone Number"])).toEqual({
      "COMPANY NAME": "company", Name: "person", "LinkedIn URL": "linkedin", "Job Title": "title", "Email ID": "email", "Phone Number": "phone",
    });
  });
  it("leaves unknown columns unmapped", () => {
    expect(guessMapping(["Sl No", "Company"])).toEqual({ "Sl No": null, Company: "company" });
  });
});

describe("findHeaderRow", () => {
  it("skips title rows above the real headers", () => {
    const grid = [["CUBYC 2027 research"], [], ["Sl", "Company Name", "Contact Person", "Phone"], ["1", "Rapido", "A", "9845012345"]];
    expect(findHeaderRow(grid)).toBe(2);
  });
});

const rec = (r: Partial<ImportRecord>): ImportRecord => ({ company: "Rapido", ...r });

describe("planImport", () => {
  const names = new Map([["m1", "Samarth"], ["m2", "Abhiram"]]);

  it("puts a brand new company and person under New", () => {
    const p = planImport([rec({ person: "Priya", phone: "98450 12345" })], { companies: [], contacts: [] }, { claimTo: null, names });
    expect(p.fresh).toHaveLength(1);
    expect(p.newCompanies).toEqual(["Rapido"]);
  });

  it("flags a person held by someone else as a conflict when claiming to another member", () => {
    const p = planImport(
      [rec({ person: "Priya", phone: "+91 98450 12345" })],
      { companies: [{ id: "c1", name: "Rapido", category: null, source: null }], contacts: [{ id: "p1", name: "Priya", company: "Rapido", phone: "9845012345", claimed_by: "m1" }] },
      { claimTo: "m2", names },
    );
    expect(p.conflict).toHaveLength(1);
    expect(p.conflict[0].reason).toBe("claimed by Samarth");
  });

  it("lists a person already on the site as a duplicate when no claim clashes", () => {
    const p = planImport(
      [rec({ person: "Priya", email: "PRIYA@rapido.in" })],
      { companies: [{ id: "c1", name: "Rapido", category: null, source: null }], contacts: [{ id: "p1", name: "Priya", company: "Rapido", email: "priya@rapido.in", claimed_by: null }] },
      { claimTo: null, names },
    );
    expect(p.duplicate).toHaveLength(1);
    expect(p.duplicate[0].match).toBe("Priya · Rapido");
  });

  it("fills an existing company's empty category but leaves a filled one alone", () => {
    const p = planImport(
      [rec({ company: "Rapido Pvt Ltd", category: "Mobility" }), rec({ company: "Swiggy", category: "Food" })],
      { companies: [{ id: "c1", name: "Rapido", category: null, source: null }, { id: "c2", name: "Swiggy", category: "Food delivery", source: null }], contacts: [] },
      { claimTo: null, names },
    );
    expect(p.fills).toEqual([{ id: "c1", patch: { category: "Mobility" } }]);
  });

  it("counts the same phone twice in one file once", () => {
    const p = planImport([rec({ person: "Priya", phone: "9845012345" }), rec({ person: "Priya K", phone: "09845012345" })], { companies: [], contacts: [] }, { claimTo: null, names });
    expect(p.fresh).toHaveLength(1);
    expect(p.duplicate[0].match).toBe("earlier row in this file");
  });

  it("skips rows with no company", () => {
    const p = planImport([rec({ company: " " })], { companies: [], contacts: [] }, { claimTo: null, names });
    expect(p.skipped).toBe(1);
  });
});
