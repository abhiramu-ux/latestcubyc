"use client";
import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { cx } from "@/components/ui";

type Choice = "system" | "light" | "dark";
const ORDER: Choice[] = ["system", "light", "dark"];
const LABEL: Record<Choice, string> = { system: "Match device", light: "Light", dark: "Dark" };
const ICON = { system: Monitor, light: Sun, dark: Moon };

function read(): Choice {
  try {
    const t = localStorage.getItem("theme");
    return t === "light" || t === "dark" ? t : "system";
  } catch {
    return "system";
  }
}

function apply(c: Choice) {
  try {
    if (c === "system") {
      localStorage.removeItem("theme");
      document.documentElement.removeAttribute("data-theme");
    } else {
      localStorage.setItem("theme", c);
      document.documentElement.setAttribute("data-theme", c);
    }
  } catch {
    /* storage blocked: the attribute still applies for this visit */
    if (c === "system") document.documentElement.removeAttribute("data-theme");
    else document.documentElement.setAttribute("data-theme", c);
  }
}

function useTheme() {
  const [choice, setChoice] = useState<Choice | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- read the saved choice once after hydration
  useEffect(() => setChoice(read()), []);
  return [choice, (c: Choice) => { apply(c); setChoice(c); }] as const;
}

/** Three-way switch: match device, light, dark. `tone="rail"` sits on the midnight rail. */
export function ThemeSwitch({ tone = "page", className }: { tone?: "page" | "rail"; className?: string }) {
  const [choice, set] = useTheme();
  const rail = tone === "rail";
  return (
    <div
      role="radiogroup"
      aria-label="Colour theme"
      className={cx("grid grid-cols-3 gap-0.5 rounded-[4px] border p-0.5", rail ? "border-rail-line" : "bg-sunken border-line", className)}
    >
      {ORDER.map((c) => {
        const Icon = ICON[c];
        const on = choice === c;
        return (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={LABEL[c]}
            title={LABEL[c]}
            onClick={() => set(c)}
            className={cx(
              "press grid h-8 place-items-center rounded-[3px]",
              on
                ? rail ? "bg-rail-2 text-rail-ink shadow-[inset_0_0_0_1px_var(--rail-line)]" : "bg-surface text-ink shadow-[inset_0_0_0_1px_var(--line-strong)]"
                : rail ? "text-rail-ink-2 hover:text-rail-ink" : "text-ink-3 hover:text-ink",
            )}
          >
            <Icon className="size-4" aria-hidden />
          </button>
        );
      })}
    </div>
  );
}

/** One button that steps through the three choices; for tight bars. */
export function ThemeButton({ className }: { className?: string }) {
  const [choice, set] = useTheme();
  const cur = choice ?? "system";
  const next = ORDER[(ORDER.indexOf(cur) + 1) % ORDER.length];
  const Icon = ICON[cur];
  return (
    <button
      type="button"
      onClick={() => set(next)}
      aria-label={`Theme: ${LABEL[cur]}. Switch to ${LABEL[next]}`}
      title={`Theme: ${LABEL[cur]}`}
      className={cx("press grid size-10 place-items-center rounded-[4px] text-ink-2 hover:bg-raised hover:text-ink", className)}
    >
      <Icon className="size-[18px]" aria-hidden />
    </button>
  );
}
