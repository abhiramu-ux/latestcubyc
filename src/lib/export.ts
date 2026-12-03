/** Spreadsheet export: column lists, row mappers, CSV and Excel writers. Money stays a plain number. */
export type Cell = string | number | boolean | null | undefined;

export const COMPANY_COLUMNS = [
  "Company", "Category", "Deal type", "Tier", "Stage", "Lead", "Source",
  "Quoted cash (₹)", "Quoted in-kind (₹)", "Total quoted (₹)",
  "Agreed cash (₹)", "Agreed in-kind (₹)", "Total agreed (₹)",
  "Decline reason", "Try again next year", "Notes", "Last updated",
];

type CompanyLike = {
  name: string; category: string | null; deal_type: string | null; tier: string | null; stage: string; lead_id: string | null;
  source: string | null; quoted_cash: number; quoted_inkind: number; agreed_cash: number; agreed_inkind: number;
  decline_reason: string | null; retry_next_year: boolean; notes: string | null; updated_at: string;
};

export function companyRow(c: CompanyLike, names: Map<string, string>): Cell[] {
  return [
    c.name, c.category, c.deal_type, c.tier, c.stage, c.lead_id ? names.get(c.lead_id) ?? "" : "", c.source,
    c.quoted_cash, c.quoted_inkind, c.quoted_cash + c.quoted_inkind,
    c.agreed_cash, c.agreed_inkind, c.agreed_cash + c.agreed_inkind,
    c.decline_reason, c.retry_next_year ? "Yes" : "", c.notes, c.updated_at.slice(0, 10),
  ];
}

export const CONTACT_COLUMNS = ["Name", "Company", "Designation", "Level", "Phone", "Email", "LinkedIn", "Held by", "Next follow-up", "Last activity"];
export const CALL_COLUMNS = ["Date", "Team member", "Company", "Person", "How", "Outcome", "Stage after", "Follow up on", "Notes"];
export const REPORT_COLUMNS = ["Date", "Team member", "Emails sent", "Follow-ups sent", "Replies", "Meetings", "In discussion cash (₹)", "In discussion in-kind (₹)", "Highlights"];
export const ATTENDANCE_COLUMNS = ["Date", "Team member", "Started at (IST)"];

function cell(v: Cell): string {
  if (v === null || v === undefined) return "";
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s) && typeof v === "string") s = "'" + s; // no formula injection in Sheets/Excel
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(columns: string[], rows: Cell[][]): string {
  return [columns.map(cell).join(","), ...rows.map((r) => r.map(cell).join(","))].join("\r\n");
}

export async function toXlsx(sheet: string, columns: string[], rows: Cell[][]): Promise<ArrayBuffer> {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(sheet.slice(0, 31));
  ws.addRow(columns).font = { bold: true };
  for (const r of rows) ws.addRow(r.map((v) => (v === undefined ? null : v)));
  ws.views = [{ state: "frozen", ySplit: 1 }];
  columns.forEach((c, i) => {
    const col = ws.getColumn(i + 1);
    col.width = Math.min(40, Math.max(10, c.length + 2));
    if (c.includes("(₹)")) col.numFmt = "#,##,##0";
  });
  return (await wb.xlsx.writeBuffer()) as ArrayBuffer;
}
