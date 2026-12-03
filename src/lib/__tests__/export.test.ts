import { describe, expect, it } from "vitest";
import { COMPANY_COLUMNS, companyRow, toCsv } from "../export";

const names = new Map([["m1", "Samarth"]]);
const company = {
  name: "Rapido", category: "Mobility", deal_type: "Sponsorship", tier: "Title", stage: "Proposal sent", lead_id: "m1",
  source: "Cold call", quoted_cash: 500000, quoted_inkind: 100000, agreed_cash: 0, agreed_inkind: 0,
  decline_reason: null, retry_next_year: false, notes: "Wants, \"stage\" branding", updated_at: "2026-12-02T10:00:00Z",
};

describe("companies export", () => {
  it("keeps money as plain numbers so Sheets can add it up", () => {
    const row = companyRow(company, names);
    expect(row[COMPANY_COLUMNS.indexOf("Total quoted (₹)")]).toBe(600000);
    expect(row[COMPANY_COLUMNS.indexOf("Lead")]).toBe("Samarth");
  });
  it("starts the CSV with the header row", () => {
    const csv = toCsv(COMPANY_COLUMNS, [companyRow(company, names)]);
    expect(csv.split("\r\n")[0]).toBe(COMPANY_COLUMNS.join(","));
  });
  it("quotes cells with commas and doubles inner quotes", () => {
    expect(toCsv(["a"], [['Wants, "stage" branding']])).toBe('a\r\n"Wants, ""stage"" branding"');
  });
  it("stops a cell starting with = from running as a formula", () => {
    expect(toCsv(["a"], [["=HYPERLINK(1)"]])).toBe("a\r\n'=HYPERLINK(1)");
  });
});
