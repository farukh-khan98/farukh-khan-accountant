"use client";

import { useMemo, useState } from "react";
import RadioCards from "@/components/tools/fields/RadioCards";
import ResultCard from "@/components/tools/result/ResultCard";
import { amountToWords, formatIndianBigIntRupees, parseAmountToPaiseBigInt, type WordCaseStyle } from "@/lib/tools/words";

export default function AmountInWordsTool() {
  const [rawAmount, setRawAmount] = useState("12345678.90");
  const [caseStyle, setCaseStyle] = useState<WordCaseStyle>("title");
  const [largeUnits, setLargeUnits] = useState<"crore" | "arab">("crore");
  const [includeOnly, setIncludeOnly] = useState(true);
  const [majorPlural, setMajorPlural] = useState("Rupees");
  const [majorSingular, setMajorSingular] = useState("Rupee");
  const [minorPlural, setMinorPlural] = useState("Paise");

  const amount = useMemo(() => parseAmountToPaiseBigInt(rawAmount), [rawAmount]);
  const negative = rawAmount.trim().startsWith("-");
  const parsed = negative ? null : amount;
  const words = useMemo(() => {
    if (!parsed) return "";
    return amountToWords(parsed.paise, {
      caseStyle,
      includeOnly,
      largeUnits,
      majorSingular: majorSingular.trim() || "Rupee",
      majorPlural: majorPlural.trim() || "Rupees",
      minorSingular: /^(paise)?$/i.test(minorPlural.trim()) ? "Paisa" : minorPlural.trim(),
      minorPlural: minorPlural.trim() || "Paise",
    });
  }, [parsed, caseStyle, includeOnly, largeUnits, majorSingular, majorPlural, minorPlural]);

  const invalid = rawAmount.trim() !== "" && !parsed;
  const formattedNumeric = parsed ? formatIndianBigIntRupees(parsed.paise) : "";

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,55fr)_minmax(0,45fr)] lg:gap-8">
      <div className="rounded-3xl border border-[#e6e6e6] bg-white p-5 shadow-[0_24px_50px_-20px_rgb(15_23_42/0.14)] sm:p-7">
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label htmlFor="amount-words-input" className="text-[16px] leading-6 font-medium text-ink-black">
              Amount (up to 15 digits & 2 decimals)
            </label>
            <div className="relative">
              <span aria-hidden className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[16px] font-medium text-muted">
                ₹
              </span>
              <input
                id="amount-words-input"
                type="text"
                inputMode="decimal"
                value={rawAmount}
                onChange={(e) => setRawAmount(e.target.value)}
                placeholder="e.g. 12345678.90"
                aria-invalid={invalid || undefined}
                className="h-[55px] w-full rounded-2xl border border-[#e6e6e6] bg-white pr-4 pl-9 text-[16px] leading-6 text-ink-black outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
              />
            </div>
            {invalid ? (
              <p role="alert" className="text-sm text-[#f83434]">
                {negative ? "Enter an amount without a minus sign." : "Enter a valid numeric amount (up to 15 integer digits)."}
              </p>
            ) : parsed?.wasRounded ? (
              <p className="text-xs text-[#b45309]">More than 2 decimals entered — rounded half-up to nearest paisa.</p>
            ) : null}
          </div>

          <RadioCards
            label="Letter Case"
            value={caseStyle}
            onChange={setCaseStyle}
            columns={3}
            options={[
              { value: "title", label: "Title Case" },
              { value: "upper", label: "UPPERCASE" },
              { value: "sentence", label: "Sentence case" },
            ]}
          />

          <RadioCards
            label="Amounts of 100 Crore and More"
            value={largeUnits}
            onChange={setLargeUnits}
            options={[
              { value: "crore", label: "One Hundred Crore", sublabel: "Usual on cheques and invoices" },
              { value: "arab", label: "One Arab", sublabel: "Uses Arab, Kharab and Neel" },
            ]}
          />

          <label htmlFor="include-only" className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-[#e6e6e6] px-4 py-3">
            <span>
              <span className="block text-[15px] font-medium text-ink-black">Append &ldquo;Only&rdquo; suffix</span>
              <span className="block text-xs text-muted">Standard for cheques and tax invoices</span>
            </span>
            <input
              id="include-only"
              type="checkbox"
              checked={includeOnly}
              onChange={(e) => setIncludeOnly(e.target.checked)}
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="major-singular" className="text-sm font-medium text-ink-black">
                Major (Singular)
              </label>
              <input
                id="major-singular"
                type="text"
                value={majorSingular}
                onChange={(e) => setMajorSingular(e.target.value)}
                className="h-11 rounded-xl border border-[#e6e6e6] px-3 text-sm text-ink-black outline-none focus:border-brand"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="major-plural" className="text-sm font-medium text-ink-black">
                Major (Plural)
              </label>
              <input
                id="major-plural"
                type="text"
                value={majorPlural}
                onChange={(e) => setMajorPlural(e.target.value)}
                className="h-11 rounded-xl border border-[#e6e6e6] px-3 text-sm text-ink-black outline-none focus:border-brand"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="minor-unit" className="text-sm font-medium text-ink-black">
                Minor Unit
              </label>
              <input
                id="minor-unit"
                type="text"
                value={minorPlural}
                onChange={(e) => setMinorPlural(e.target.value)}
                className="h-11 rounded-xl border border-[#e6e6e6] px-3 text-sm text-ink-black outline-none focus:border-brand"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="lg:sticky lg:top-24">
        <ResultCard
          title="Amount In Words"
          primaryValue={words || "—"}
          primarySubtext={formattedNumeric ? `Indian grouping: ${formattedNumeric}` : undefined}
          badges={[{ label: "Indian Numbering", tone: "brand" }]}
          rows={
            parsed
              ? [
                  { label: "Indian Format", value: formattedNumeric },
                  { label: "Case Style", value: caseStyle === "upper" ? "UPPERCASE" : caseStyle === "sentence" ? "Sentence" : "Title" },
                ]
              : []
          }
          copyText={words}
          whatsappText={words ? `${formattedNumeric} = ${words}` : ""}
          isEmpty={!parsed}
          emptyMessage="Type an amount on the left to convert it to words."
        />
      </div>
    </div>
  );
}
