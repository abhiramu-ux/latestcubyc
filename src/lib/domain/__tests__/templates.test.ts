import { describe, expect, it } from "vitest";
import { fillTemplate, firstName } from "../templates";

describe("fillTemplate", () => {
  it("fills the names it knows", () => {
    expect(fillTemplate("Hi {contact_first_name}, from {member_name}", { contact_first_name: "Priya", member_name: "Abhiram" })).toBe("Hi Priya, from Abhiram");
  });
  it("leaves an unknown or empty placeholder visible so it gets noticed", () => {
    expect(fillTemplate("For {company} ({unknown})", { company: "" })).toBe("For {company} ({unknown})");
  });
  it("fills the same placeholder every time it appears", () => {
    expect(fillTemplate("{company} and {company}", { company: "Rapido" })).toBe("Rapido and Rapido");
  });
});

describe("firstName", () => {
  it("drops titles", () => {
    expect(firstName("Mr. Rahul Sharma")).toBe("Rahul");
    expect(firstName("Dr Anita K")).toBe("Anita");
  });
});
