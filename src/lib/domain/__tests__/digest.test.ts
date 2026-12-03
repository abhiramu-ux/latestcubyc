import { describe, expect, it } from "vitest";
import { buildDigest } from "../digest";

const tpl = { subject: "Your follow-ups for {date}", body: "Good morning {member_name},\n\nYou have {due_count} follow-ups today and {overdue_count} overdue." };
const items = [
  { contact: "Priya", company: "Rapido", stage: "Proposal sent", due: "2026-12-01" },
  { contact: "Arun", company: "Swiggy", stage: "Email sent", due: "2026-12-03" },
];

describe("buildDigest", () => {
  it("fills the counts and lists overdue before today", () => {
    const d = buildDigest(tpl, { name: "Samarth", items, today: "2026-12-03", appUrl: "https://cubyc.example" });
    expect(d!.subject).toBe("Your follow-ups for 3 Dec");
    expect(d!.text).toContain("You have 1 follow-ups today and 1 overdue.");
    expect(d!.text.indexOf("Priya")).toBeLessThan(d!.text.indexOf("Arun"));
    expect(d!.html).toContain("2 days late");
  });
  it("sends nothing when there is nothing due", () => {
    expect(buildDigest(tpl, { name: "Samarth", items: [], today: "2026-12-03", appUrl: "" })).toBeNull();
  });
  it("escapes names in the email", () => {
    const d = buildDigest(tpl, { name: "A", items: [{ ...items[1], company: "<b>X</b>" }], today: "2026-12-03", appUrl: "" });
    expect(d!.html).not.toContain("<b>X</b>");
  });
});
