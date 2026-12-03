"use client";
import { useState } from "react";
import { Download, FileSpreadsheet, Image as ImageIcon } from "lucide-react";
import { Button, Notice } from "@/components/ui";
import { CopyButton } from "@/components/CopyButton";
import { credMessage, downloadAllCards, downloadCard, downloadSheet, type Cred } from "./credentials";

/**
 * Sign-in details to hand out, as a login card image per person (for WhatsApp) or one spreadsheet.
 * Passwords can't be read back later, so this is the only time they're shown.
 */
export function CredList({ list }: { list: Cred[] }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const run = (key: string, fn: () => Promise<void>) => async () => {
    setErr(null);
    setBusy(key);
    try {
      await fn();
    } catch {
      setErr("Couldn't make that file. Try again, or copy the details instead.");
    } finally {
      setBusy(null);
    }
  };
  const many = list.length > 1;

  return (
    <div className="flex flex-col gap-3">
      <Notice tone="warn">Passwords are shown only now. Download the cards or the spreadsheet before you close this.</Notice>
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" disabled={!!busy} onClick={run("all", () => (many ? downloadAllCards(list) : downloadCard(list[0])))}>
          <ImageIcon className="size-4" aria-hidden />
          {busy === "all" ? "Making cards…" : many ? `Download ${list.length} login cards` : "Download login card"}
        </Button>
        <Button disabled={!!busy} onClick={run("sheet", () => downloadSheet(list))}>
          <FileSpreadsheet className="size-4" aria-hidden />
          {busy === "sheet" ? "Making spreadsheet…" : "Download spreadsheet"}
        </Button>
      </div>
      {err ? <Notice tone="bad">{err}</Notice> : null}
      <ul className="divide-y divide-line rounded-md border border-line">
        {list.map((c) => (
          <li key={c.email} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{c.fullName}</p>
              <p className="truncate text-[12.5px] text-ink-3">{c.email}</p>
              <p className="num mt-0.5 text-[13px] text-ink">{c.password}</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <CopyButton text={c.password} label="Copy password" />
              <CopyButton text={credMessage(c)} label="Copy message" />
              <button
                type="button"
                disabled={!!busy}
                onClick={run(c.email, () => downloadCard(c))}
                className="press inline-flex h-8 items-center gap-1.5 rounded-md border border-line-strong px-2.5 text-[12.5px] hover:bg-raised disabled:opacity-60"
                aria-label={`Download login card for ${c.fullName}`}
              >
                <Download className="size-3.5" aria-hidden />
                Card
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
