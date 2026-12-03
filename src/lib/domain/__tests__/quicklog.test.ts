import { describe, expect, it } from "vitest";
import { planQuickLog } from "../quicklog";

const none = { companies: [], contacts: [] };

describe("planQuickLog", () => {
  it("creates both company and person when neither is on the site", () => {
    const p = planQuickLog({ companyName: "Rapido", personName: "Abhimanyu", phone: "98450 12345" }, none);
    expect(p).toEqual({ ok: true, company: { create: "Rapido" }, contact: { create: { name: "Abhimanyu", phone: "98450 12345", email: null } }, reused: [] });
  });

  it("reuses a company whose normalised name already exists", () => {
    const p = planQuickLog({ companyName: "Rapido Pvt Ltd", personName: "Abhimanyu" }, { companies: [{ id: "c1", name: "Rapido" }], contacts: [] });
    expect(p.ok && p.company).toEqual({ id: "c1" });
    expect(p.ok && p.reused).toEqual(["company"]);
  });

  it("reuses a person already on the site by phone, and logs against their company", () => {
    const p = planQuickLog(
      { companyName: "Rapido", personName: "Abhi", phone: "+91 98450 12345" },
      { companies: [], contacts: [{ id: "p9", name: "Abhimanyu", company_id: "c7" }] },
    );
    expect(p.ok && p.contact).toEqual({ id: "p9" });
    expect(p.ok && p.company).toEqual({ id: "c7" });
    expect(p.ok && p.reused).toEqual(["contact"]);
  });

  it("uses ids picked from suggestions as they are", () => {
    const p = planQuickLog({ companyId: "c1", companyName: "Rapido", contactId: "p1", personName: "Abhimanyu" }, none);
    expect(p).toEqual({ ok: true, company: { id: "c1" }, contact: { id: "p1" }, reused: [] });
  });

  it("asks for a company name", () => {
    expect(planQuickLog({ companyName: "  ", personName: "Abhimanyu" }, none)).toEqual({ ok: false, field: "company", error: "Type the company you called." });
  });

  it("asks for the person you spoke to", () => {
    expect(planQuickLog({ companyName: "Rapido", personName: " " }, none)).toEqual({ ok: false, field: "person", error: "Type who you spoke to (or Reception)." });
  });
});
