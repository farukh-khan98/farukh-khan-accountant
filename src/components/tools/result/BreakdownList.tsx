import { cn } from "@/components/common/helper";

export interface BreakdownRow {
  label: string;
  value: string;
  hint?: string;
  emphasize?: boolean;
  tone?: "default" | "brand" | "success" | "warning" | "danger";
}

const TONE_CLASS: Record<NonNullable<BreakdownRow["tone"]>, string> = {
  default: "text-ink-black",
  brand: "text-brand",
  success: "text-[#00703d]",
  warning: "text-[#b45309]",
  danger: "text-[#f83434]",
};

export default function BreakdownList({ rows, className }: { rows: BreakdownRow[]; className?: string }) {
  return (
    <dl className={cn("divide-y divide-[#eceef2]", className)}>
      {rows.map((row) => (
        <div key={row.label} className="flex items-baseline justify-between gap-4 py-3 first:pt-0 last:pb-0">
          <dt className={cn("text-[15px] leading-5", row.emphasize ? "font-semibold text-ink-black" : "text-body")}>
            <div>{row.label}</div>
            {row.hint ? <div className="mt-0.5 text-xs text-muted">{row.hint}</div> : null}
          </dt>
          <dd
            className={cn(
              "max-w-[65%] shrink-0 text-right font-heading tabular-nums",
              row.emphasize ? "text-[17px] font-semibold" : "text-[15px] font-medium",
              TONE_CLASS[row.tone ?? "default"],
            )}
          >
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
