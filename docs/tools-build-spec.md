# Build spec: free accountant tools for farukhkhan site

Audience of this document: **Antigravity (an AI coding agent)** who will implement it in the existing repository.
Owner: Farukh Khan (accountant, Hisar, Haryana). Product: a `/tools` section of free, ad-free, no-login tools that Indian accountants, CAs, small businesses and their clients use daily, built to bring search traffic and leads to the main site.

Scope decided with the owner:
- **In scope**: tools T1 to T11, T13 and T14 (listed in section 6).
- **Out of scope**: T12 (client document uploads), user accounts / sign-in, email or WhatsApp reminders, ads or sponsor slots, any server-side storage of user data, embed widgets.
- **Lead capture**: only the existing contact form (a "Need help? Contact me" call to action).
- **All tools are free and anonymous.** Nothing a user types or uploads is sent to or stored on a server.

Read sections 1 to 5 fully before writing code. Then build in the order of section 8.

---

## 0. Rules you must not break

1. **This is Next.js 16 with breaking changes.** `AGENTS.md` in the repo root says to read the relevant guide under `node_modules/next/dist/docs/` before writing code. Do it. App Router, `cacheComponents: true`, `"use cache"` in data fetchers, typed route props (`PageProps`, `LayoutProps`). Do not rely on older Next.js memory.
2. **Never fabricate tax facts.** Every rate, slab, threshold, fee, interest rate, due date and section number lives in the `taxConfig` data (section 3.3), is marked `verified: false` until the owner's CA approves it, and is shown on screen with its "applies to FY / valid from" label. Where this document gives example values, they are **placeholders to be verified**, not facts.
3. **No secrets in code or chat.** `.env*` files are git-ignored and must stay that way.
4. **Security guard and CI** (section 1.4) must pass. Adding dependencies is restricted (section 5).
5. **Match the existing design exactly** (section 2). Do not introduce a new UI library, new fonts or a new colour palette.
6. **Do not commit or push** unless the owner tells you to. Leave work in the working tree.

---

## 1. Project context

### 1.1 Stack
- Next.js 16.4 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS 4 (CSS-first config in `src/app/globals.css`), npm.
- Sanity v6 for all content via `next-sanity` (`sanityFetch` and `<SanityLive />`, so published changes show without a redeploy). Studio is hosted only (not embedded in the site), at `https://farukh-khan-accountant.sanity.studio/`.
- Hosting: Cloudflare Workers (OpenNext). Source: GitHub `farukh-khan98/farukh-khan-accountant`, branch `main`.

### 1.2 Repository layout (relevant parts)
```
src/app/(site)/layout.tsx          shared chrome: Header, main, CtaBand, Footer, ScrollReveal
src/app/(site)/page.tsx            homepage
src/app/(site)/about/page.tsx      About page (pattern to copy for new pages)
src/app/layout.tsx                 root layout: fonts, metadata, MagneticButtons, SanityLive
src/app/globals.css                design tokens, utilities, motion rules
src/app/sitemap.ts, robots.ts      add every new page to the sitemap
src/components/common/             shared UI: Button, Container, SectionHeading, CmsImage, MediaImage, Icons, helper.ts ...
src/components/homepage/<section>  homepage sections
src/components/about/<section>     about sections + fonts.ts
src/data/home.ts, about.ts         default content (fallback when Sanity is empty)
src/types/                         TypeScript types per page
src/sanity/schemaTypes/            documents/, sections/, objects/
src/sanity/lib/                    fetch.ts, queries.ts, merge.ts, live.ts, imageLoader.ts
src/sanity/structure.ts            Studio sidebar and singleton documents
scripts/seed.ts, seed-about.ts     push default content and images to Sanity
```

### 1.3 Existing conventions to copy
- A page = `src/app/(site)/<route>/page.tsx` with `generateMetadata` (title `{ absolute: ... }`, description, canonical, openGraph and twitter fully repeated because page-level values replace the layout's) and JSON-LD via `<JsonLd data={...} />` (`src/components/common/JsonLd.tsx`, helpers in `src/lib/seo.ts`).
- Content pattern: **TypeScript defaults in `src/data/*.ts`** + **Sanity schema** + **GROQ query in `queries.ts`** + **fetch function in `fetch.ts`** using `mergeDefaults(defaults, sanityDoc)`, so the page works even if Sanity is empty. Seed script uploads images and creates the document.
- Images always go through `CmsImage` or `MediaImage` (Sanity CDN loader, aspect-ratio frames, alt text rules: decorative images have empty alt).
- Headings use `SectionHeading` (bold lead + italic accent, word-by-word reveal). Scroll animation: add `{...reveal("up", delayMs)}` from `components/common/helper.ts` to elements (variants: up, left, right, card, image, rise, fade). Respect reduced motion (already handled).
- Every pill button uses `components/common/Button.tsx` (variants `primary`, `flat`, `white`, `outline`; `arrow` prop). It already has the magnetic spotlight hover.
- Use `cn()` from `components/common/helper.ts` for class joining.

### 1.4 Commands and gates (all must pass before you say "done")
```
npm run lint
npm run typecheck          # runs next typegen + tsc --noEmit
npm run check:ci           # workflow hygiene, dependency hygiene, install scripts, unchecked errors
npm audit --audit-level=high
node scripts/guard.mjs .   # malware guard; must print "clean"
npm run build              # production build must succeed
```
Notes: the guard runs automatically before `dev`, `build` and `start`. The user's npm has `ignore-scripts=true`; do not add packages that need install scripts. After each build run `node scripts/clean-next-trace.mjs` (the scripts already do this). Lighthouse (mobile and desktop, production build) must stay at **100 for accessibility, best practices and SEO** on each tool page and **desktop performance at 95 or more**; mobile performance should not be worse than the homepage (about 85 to 90 locally).

### 1.5 Tax-law caveat
The Income-tax Act, 2025 applies from 1 April 2026 and renumbers sections. The UI must show the section reference as stored in config (and, where useful, "old section / new section") and must never hard-code a section number or rate in a component.

---

## 2. Design system (match the site)

### 2.1 Tokens (from `src/app/globals.css`)
| Purpose | Value |
|---|---|
| Brand blue | `--color-brand` `#1256ff` (class `bg-brand`, `text-brand`) |
| Light blue | `--color-brand-sky` `#0088ff`; for text on white use `--color-brand-sky-text` `#006fdb` (contrast) |
| Navy | `--color-navy` `#153689` |
| Ink (text) | `--color-ink` `#1a1a1a`, `--color-ink-black` `#010101` |
| Body text | `--color-body` = `rgb(17 17 17 / 0.8)` |
| Page grey | `--color-canvas` `#f5f5f5` |
| Muted | `--color-muted` `#52565c` |
| Hairline border | `#e6e6e6` (cards), `#eceef2` (lists) |
| Page gutter | `--page-x` (20px mobile, fluid 32 to 100px from md) |
| Section gap | `--section-gap` (about 120px at 1440) |
| Heading font | Britti Sans (`font-heading`, weights 400/600) |
| Body font | Inter Tight (`font-body`, default) |

### 2.2 Type scale utilities
`text-h1` (68px at 1440), `text-h2` (54), `text-h3` (26), `text-h4` (20), `text-lead` (18/27), `text-lead-lg` (20/30). Italic accent inside headings: `<span className="accent">`. Body text 16px/24px.

### 2.3 Shapes and surfaces
- White card: `rounded-2xl border border-[#e6e6e6] bg-white p-5 sm:p-6 shadow-[0_18px_16.1px_rgb(0_0_0/0.03)]`.
- Soft card on grey: `rounded-2xl bg-[#e8ebf3]/60 p-[18px]`.
- Form card: `rounded-3xl border border-[#e6e6e6] bg-white p-5 shadow-[0_24px_50px_-20px_rgb(15_23_42/0.18)] sm:p-7`.
- Inputs (copy from `ContactForm.tsx`): `w-full rounded-2xl border border-[#e6e6e6] bg-white px-4 text-[16px] leading-6 text-ink-black outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20`, height `h-[55px]`; label `text-[16px] leading-6 text-ink-black` with `gap-2.5`; error text `text-sm text-[#f83434]` with `role="alert"`; success `text-[#00864a]`.
- Dropdown: reuse `ServiceSelect` pattern (custom listbox) for any select; native `<select>` is acceptable only if styled to match.
- Page section: `<section className="relative mt-[var(--section-gap)]"> <Container> ... </Container></section>`; grey sections use `bg-canvas` with the rays image only if it adds value.
- Buttons: `Button` component only. Primary actions `variant="primary"`; secondary `white` or `flat`.
- Icons: add new ones to `src/components/common/Icons.tsx` in the existing style (24px viewBox, `currentColor`, `aria-hidden`).

### 2.4 Layout of a tool page (desktop 1440 reference)
1. Header (existing, floats over the top; reserve about 104px top padding as the hero does).
2. **Tool hero** (grey `bg-canvas`, `pt-[104px]`): breadcrumb (Home / Free tools / Tool name), `h1` (use `SectionHeading as="h1" size="h1"` but with the smaller `text-h2` scale for long names, see below), one-line lead, trust chips ("Free", "No sign-up", "Runs in your browser").
3. **Tool card** (the calculator): two columns on lg (inputs left about 55 percent, live result right about 45 percent, result card sticky on lg); single column below lg with the result under the inputs.
4. "How it works" and formula explanation (short, with a worked example).
5. FAQ accordion (reuse `FaqList` from `src/components/about/faq/FaqList.tsx`, move or generalise it into `components/common` if needed).
6. Related tools (3 cards).
7. Disclaimer strip and "Need help? Contact me" call to action (uses `Button` and links to `/#contact`).
8. Existing blue `CtaBand` and Footer come from the layout; do not duplicate.

Result cards: show the key number large (Britti, `text-brand`), a labelled breakdown list, and buttons "Copy result", "Share on WhatsApp" (`https://wa.me/?text=...`), "Print / Save as PDF" (print stylesheet).

### 2.5 Motion and polish
Use existing `reveal()` on cards and the FAQ. Number changes in result cards animate with a short count transition (CSS only or a tiny `requestAnimationFrame` tween; respect `prefers-reduced-motion`). No new animation libraries.

### 2.6 Responsive and accessibility rules
- 375px phones must work with no horizontal scroll (tables scroll inside a wrapper with `overflow-x-auto` and a visible focus ring; never the whole page).
- Every input has a visible label; errors are announced (`role="alert"` or `aria-live="polite"` on result regions); keyboard-only operation works; focus rings visible; touch targets at least 44px.
- Colour contrast 4.5:1 (use `text-brand-sky-text`, not `text-brand-sky`, for blue text on white).
- Currency inputs use `inputMode="decimal"`, show the Indian grouping (`12,34,567.89`) as the user types, and parse safely.

---

## 3. Architecture

### 3.1 Routes
```
/tools                          hub (all tools, grouped)
/tools/gst-calculator
/tools/tds-calculator
/tools/income-tax-calculator
/tools/compliance-calendar
/tools/amount-in-words
/tools/gstin-pan-validator
/tools/gst-tds-interest-late-fee-calculator
/tools/gstr-2b-reconciliation
/tools/excel-to-tally
/tools/bank-statement-cleaner
/tools/excel-toolkit            (sub-tools below it, see T11)
/tools/invoice-generator
/tools/depreciation-calculator
```
All under `src/app/(site)/tools/...`. A dynamic `[slug]` route is **not** required; use explicit folders so each tool has its own code-split bundle. Heavy tools (reconciliation, Tally, bank cleaner, Excel toolkit) must be dynamically imported (`next/dynamic` with `ssr: false` only for the interactive island; the page shell, text and FAQ stay server-rendered for SEO).

### 3.2 Folder structure for new code
```
src/components/tools/
  shell/ToolHero.tsx, ToolPage.tsx, ToolFaq.tsx, RelatedTools.tsx, ToolDisclaimer.tsx, ToolCta.tsx
  fields/MoneyField.tsx, NumberField.tsx, SelectField.tsx, DateField.tsx, RadioCards.tsx, FileDropzone.tsx
  result/ResultCard.tsx, BreakdownList.tsx, CopyButton.tsx, ShareWhatsApp.tsx, PrintButton.tsx
  hub/ToolsHub.tsx, ToolCard.tsx
  <tool-name>/...                    UI of each tool (client components)
src/lib/tools/
  money.ts          Indian number formatting, rounding, parsing
  words.ts          amount to words
  gst.ts            GST maths
  tds.ts            TDS maths and section lookup
  incomeTax.ts      slab/regime engine
  interest.ts       late fee and interest
  gstin.ts, pan.ts, ifsc.ts
  dates.ts          due-date rule engine, ICS builder
  recon/            matching engine (runs in a Web Worker)
  tally.ts          Tally XML builder
  bank.ts           statement cleaning
  excel.ts          Excel helpers
  depreciation.ts
  invoice.ts
src/types/tools.ts  types
src/data/tools.ts   default tool definitions + default taxConfig (all marked verified:false)
```
Rule: **all calculation code is pure functions in `src/lib/tools/*` with unit tests**, no React, no DOM. UI components only call them.

### 3.3 Sanity content model
Add schemas following the existing singleton pattern (`src/sanity/structure.ts`, `schemaTypes/index.ts`):

1. `toolsHub` (singleton): `seo{title, description}`, `heading`, `intro`, `groups[]` (`title`, `description`, `toolSlugs[]`), `trustChips[]`.
2. `tool` (document, one per tool, slug = route segment): `title`, `slug`, `shortDescription` (for cards), `icon` (key from a fixed list), `seo{title, description}`, `heading`(accent heading), `lead`, `howItWorks` (portable text or array of paragraphs), `workedExample` (text), `faqs[]` (`question`, `answer`), `related[]` (references to other tools), `ctaText`, `ctaLabel`, `updatedAt`, `status` (live / hidden).
3. `taxConfig` (singleton) **the single source of tax numbers**, arrays of entries each with `validFrom`, optional `validTo`, `label` (e.g. "FY 2025-26"), `source` (URL or note), `verified` (boolean), and:
   - `gstRates[]`: rate %, label, notes; `cessNotes`.
   - `gstStates[]`: code, name.
   - `incomeTaxYears[]`: `fy`, `ay`, `regimes{ new{ slabs[], rebate{limit, amount}, standardDeduction, allowedDeductions[] }, old{ slabs[] by age bracket, rebate, standardDeduction, deductionLimits{80C, 80D..., HRA rules, 24b} } }`, `surchargeBands[]`, `cessPercent`.
   - `tdsSections[]`: `code`, `oldSection`, `newSection`, `nature` (payment type shown to the user), `payeeRates{individualHuf, company, noPan}`, `threshold{amount, basis: perPayment|annualAggregate}`, `depositDue`, `returnForm`, `notes`.
   - `interestFeeRules[]`: GST (late fee per day by return and turnover band, caps, interest % p.a. for late payment and ITC mis-claim), TDS (interest % per month for late deduction and late deposit, section 234E late fee per day with cap), advance tax interest rules.
   - `depreciation{ itBlocks[] (name, rate), companiesActAssets[] (name, usefulLifeYears), residualValuePercent }`.
   - `hsnSac[]` (code, description, rate reference) **optional, only if the owner supplies a dataset**.
   - `bankIfsc` is **not** stored in Sanity (too large); see T6.
4. `complianceDate` (document): `title`, `form`, `category` (GST/TDS/ITR/ROC/PF-ESI/Other), `appliesTo`, `dueDate`, `period` (e.g. "April 2026"), `extendedTo` (optional), `notes`, `source`.

For each schema also provide: GROQ in `queries.ts`, fetch functions in `fetch.ts` using `"use cache"` + `sanityFetch` + `mergeDefaults`, TypeScript types in `src/types/tools.ts`, defaults in `src/data/tools.ts`, a Studio structure entry, and a `scripts/seed-tools.ts` (pattern of `seed-about.ts`) with an npm script `seed:tools`. Seed **only** `toolsHub`, `tool` documents, and a **placeholder** `taxConfig` clearly flagged `verified: false`. The owner's CA will correct the numbers in Studio.

Every calculator page shows, under the result: "Based on rates for **{label}** ({validFrom}). Last checked: {date}. {verified ? '' : 'Rates pending verification.'}" and a link to the official source from `source`. Unverified config must display a visible amber note so nobody mistakes placeholders for approved values.

### 3.4 SEO per tool page
- `generateMetadata`: title `{Tool} (Free, Updated {year}) | Farukh Khan`, unique description, canonical `/tools/<slug>`, full `openGraph` and `twitter` (copy from `about/page.tsx`).
- JSON-LD graph: `WebApplication` (`applicationCategory: "FinanceApplication"`, `operatingSystem: "Any"`, `offers: {price: 0}`), `FAQPage` from the FAQ list, `BreadcrumbList`.
- Add all tool URLs and `/tools` to `src/app/sitemap.ts`.
- One `h1`; headings in order; descriptive link text; internal links to related tools and the contact page.
- Content under each tool (how it works, formula, worked example, FAQ) is real, unique text (aim 400 to 700 words per tool), authored in the Sanity `tool` document with sensible defaults in `src/data/tools.ts`.
- Add "Free tools" to the header navigation (Sanity `siteSettings.nav`; the default list is in `src/data/home.ts`) and a link in the footer area if one exists.
- Image `og` fallback is generated by `src/app/opengraph-image.tsx`; add a tool-specific variant only if cheap.

### 3.5 Privacy and data handling
- Calculators and file tools run **entirely in the browser**. Do not send inputs or files to any API, analytics event, log, or error report.
- Remember the last inputs only in `localStorage` and only after the user clicks "Save my inputs"; always provide "Clear saved data".
- Show a short "Your data stays in your browser" note on file tools.
- Analytics: if the owner enables analytics later, send only counts (tool name, "result copied") and never field values.

### 3.6 Performance rules
- Initial JS for a tool page: only the shell plus that tool. Parse and process big files in a **Web Worker** (`new Worker(new URL("./worker.ts", import.meta.url))`).
- Dynamic-import heavy libraries only when the user picks a file.
- No layout shift: reserve result-card space; skeleton for deferred islands.
- Do not use `useEffect` to fetch data for static content.

---

## 4. Shared components (build first)

| Component | Behaviour |
|---|---|
| `ToolPage` | Wrapper that renders hero, children (the tool), how-it-works, FAQ, related tools, disclaimer, CTA, JSON-LD. Props: the `tool` Sanity document. |
| `ToolHero` | Breadcrumb, h1, lead, trust chips; grey background like the About hero (use the same rays image via CMS or none). |
| `MoneyField` | Text input with Indian grouping as you type, `inputMode="decimal"`, max 2 decimals, optional min/max, exposes a clean number to the parent. |
| `NumberField`, `DateField`, `SelectField`, `RadioCards` | Styled like `ContactForm` fields; `RadioCards` for regime or mode switches (pill segmented control, brand border when selected). |
| `ResultCard` | Large primary number, breakdown rows, status chips, copy/share/print actions, `aria-live="polite"`. |
| `FileDropzone` | Drag-drop and click, accepts `.xlsx/.xls/.csv/.json`, size limit shown (default 25 MB), reads via `File` API only. |
| `DataTable` | Sortable, sticky header, horizontal scroll wrapper, row virtualisation if more than 500 rows (hand-written or a tiny dependency that passes the audit). |
| `FaqList` | Generalise the About one; renders `FAQPage` JSON-LD separately. |
| `RelatedTools`, `ToolCard`, `ToolsHub` | Card grid with icon, title, one-line description, "Free" chip; `reveal("card", i*120)`. |
| `ToolDisclaimer` | Standard text (owner to approve): guidance only, not professional advice; verify with a qualified professional. |
| `lib/tools/money.ts` | `roundHalfUp(n, 2)`, `formatINR(n, {symbol})` using `Intl.NumberFormat("en-IN")`, `parseMoney(str)`. **Never use floating arithmetic directly for money**: work in integer paise (multiply by 100, round once) or use a small decimal helper, and test it. |

---

## 5. Dependencies policy

Allowed approach: prefer **zero dependencies**; write small pure functions. If a library is truly needed:
- It must come from the npm registry, be pinned (no `*` or `latest`), have no install scripts, and pass `npm audit --audit-level=high` and `npm run check:ci`.
- **Do not use the npm package `xlsx` (SheetJS)**: the npm release is outdated and has unpatched high-severity advisories. Use `exceljs` (Excel read/write) or `read-excel-file` / `write-excel-file`, and `papaparse` for CSV, after checking they pass the audit. If none passes, tell the owner instead of lowering the audit gate.
- PDF output: start with **print CSS + `window.print()`** ("Save as PDF"). Add `jspdf` only if the audit passes and print is insufficient (invoice generator).
- Unit tests: add `vitest` as a dev dependency and an `npm run test` script. Keep it out of the production bundle.
- Ask before adding any other package.

---

## 6. Tool specifications

Conventions used below: **Inputs / Outputs / Logic / Config / Edge cases / Tests / Done when**. "Config" means values from `taxConfig`. Example numbers are for tests of the maths only.

### T1. GST calculator: `/tools/gst-calculator`
- **Keywords**: gst calculator, gst calculation formula, reverse gst calculator, add gst, remove gst, gst calculator with hsn code.
- **Inputs**: amount (MoneyField); mode `Add GST` / `Remove GST (amount includes GST)`; rate from `gstRates` (chips: 0, 0.25, 3, 5, 12, 18, 28 plus custom); supply type `Within state (CGST+SGST)` / `Other state (IGST)`; optional cess % (number).
- **Outputs**: taxable value, GST total, CGST and SGST halves (or IGST), cess, final amount; all rounded to paise; "Copy", "WhatsApp", "Print".
- **Logic** (work in paise): add: `gst = round(amount * rate / 100)`; total = amount + gst. Remove: `base = round(amount * 100 / (100 + rate))`; `gst = amount - base`. CGST = SGST = `gst / 2` (if odd paise, put the extra paisa on CGST and note "split rounded"). Cess = `round(base * cess / 100)`.
- **Extras**: multi-line mode ("add another item") that totals several items; HSN/SAC picker only if `hsnSac` data exists.
- **Edge cases**: 0 rate; empty input shows an empty result, not NaN; very large amounts (up to 15 digits); negative numbers rejected with an inline error.
- **Tests**: add 1000 @ 18 gives GST 180, total 1180, CGST 90, SGST 90. Remove 1180 @ 18 gives base 1000, GST 180. Add 999.99 @ 5 gives 50.00 (check rounding). Remove 100 @ 3 gives base 97.09, GST 2.91.
- **Done when**: all tests pass, mobile layout works, results update live, copy and WhatsApp work, FAQ and JSON-LD present.

### T2. TDS calculator and section finder: `/tools/tds-calculator`
- **Keywords**: tds calculator, tds rate chart, tds on rent, tds on professional fees, tds on contractor, which tds section applies.
- **Tab A, Calculator**: select payment nature (from `tdsSections[].nature`, searchable), payee type (Individual/HUF, Company/Firm/Other, No PAN), payment amount, "Already paid to this payee this year" (for threshold). Output: applicable section (old and new reference), rate used, whether the threshold is crossed, TDS amount, net payable, deposit due-date rule, return form.
- **Tab B, Section finder**: search box over `nature` and keywords; list of matches with section, rate, threshold, due date.
- **Logic**: `aggregate = alreadyPaid + amount`; if threshold basis is `annualAggregate`, TDS applies on the whole amount once `aggregate > threshold` (and the earlier amounts are shown as "deduct catch-up on the crossing payment" with an explanatory note); if `perPayment`, compare the amount alone. No PAN: use `max(noPan rate, 20%)` **only if config says so**; otherwise use the stored `noPan` rate. Never hard-code.
- **Config**: `tdsSections`. Seed a small placeholder set (rent, professional fees, contractor, commission, interest other than securities, salary note) with `verified:false`.
- **Edge cases**: rates that depend on a sub-type (e.g. technical services vs professional); "lower deduction certificate" shown as a note only; non-resident payments out of scope with a visible message.
- **Tests**: amount below threshold gives zero TDS; amount above threshold on a single payment gives `amount * rate`; crossing payment with prior payments gives rate on the whole aggregate for catch-up rule.
- **Done when**: both tabs work, unverified config shows the amber note, due dates and form names come from config.

### T3. Income tax calculator: `/tools/income-tax-calculator`
- **Keywords**: income tax calculator, new vs old regime calculator, tax calculator for salary, income tax slab calculator.
- **Inputs**: financial year (from `incomeTaxYears`); age bracket (below 60, 60 to 80, 80 and above, when the old regime needs it); gross salary; other income; allowed deductions (80C, 80D, NPS, home-loan interest, HRA exemption inputs: basic, HRA received, rent paid, metro/non-metro; standard deduction auto from config).
- **Outputs**: tax payable under both regimes **side by side**, with a "Better for you: X, saves Y" banner; breakdown (income after deductions, slab-wise tax table, rebate, surcharge with marginal relief, cess, total); effective tax rate; downloadable/printable summary.
- **Logic**: all rules from config: taxable income by regime, slab tax by band, rebate if income is within the limit (including marginal relief near the limit if config defines it), surcharge by band with marginal relief, cess on (tax + surcharge). HRA exemption = minimum of (HRA received, rent paid minus 10 percent of basic, 50 or 40 percent of basic by metro rule from config).
- **Edge cases**: income exactly at slab edges and rebate limit; surcharge boundaries; negative taxable income becomes zero; senior slabs.
- **Tests**: **the owner's CA must supply golden test cases** (input and expected tax for both regimes, at least 10 per FY, including edges). Implement them as unit tests. Do not invent expected values.
- **Done when**: golden tests pass, FY selector works, side-by-side layout is clear on mobile (stacked cards).

### T4. Compliance due-date calendar: `/tools/compliance-calendar`
- **Keywords**: gst due date, tds due date, itr due date, advance tax due date, compliance calendar.
- **Data**: `complianceDate` documents (static entries for the year) **plus** a rule engine in `lib/tools/dates.ts` that generates the recurring monthly/quarterly dates from rules (e.g. return X due on day N of next month) so the owner only edits exceptions and extensions. All values come from config/Sanity.
- **UI**: month view (grid) and list view toggle; category filter chips (GST, TDS, Income tax, ROC, PF/ESI); "applies to" filter; each item opens a small detail card (form, period, due date, extension note, source link); month and year navigation; "Download .ics" for the visible month or the whole filtered list (RFC 5545 file built in the browser, all-day events, with a reminder alarm 2 days before); "Mark done" stored only in localStorage.
- **Per-period landing sections** (static, indexable): sections or sub-routes like `/tools/compliance-calendar/gstr-3b-due-date` are optional; at minimum render the next 3 months of dates as server HTML so Google can index them.
- **Edge cases**: dates falling on holidays/Sundays are shown as published (do not shift automatically); extensions override the original date and show both.
- **Tests**: ICS output validates (CRLF line endings, escaped commas, `UID`, `DTSTAMP`); rule engine produces the expected dates for a sample month.

### T5. Amount in words: `/tools/amount-in-words`
- **Keywords**: amount in words, number to words, rupees in words, amount in words for cheque.
- **Inputs**: amount (up to 15 digits and 2 decimals), case style (Title Case / UPPER / sentence), suffix "Only" on/off, currency naming (Rupees and Paise default).
- **Logic** (Indian system): crore, lakh, thousand, hundred, with paise as "and N Paise". Pure function `amountToWords(paise: bigint | string, opts)`; handle input as a string to avoid float errors.
- **Tests**: 0 gives "Zero Rupees Only"; 1 gives "One Rupee Only"; 100.50 gives "One Hundred Rupees and Fifty Paise Only"; 12345678.90 gives "One Crore Twenty Three Lakh Forty Five Thousand Six Hundred Seventy Eight Rupees and Ninety Paise Only"; 100000 gives "One Lakh Rupees Only"; 0.05 gives "Five Paise Only".
- **Extras**: copy, and a small "Number to words in Hindi" toggle is optional (only if the owner asks).
- **Done when**: tests pass, live update, accessible copy confirmation.

### T6. Validators and lookups: `/tools/gstin-pan-validator`
- **Keywords**: gstin validator, gst number check, pan format check, ifsc code finder, gst state code list, hsn code.
- **GSTIN**: 15 characters; regex `^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$`; state code must exist in `gstStates`; characters 3 to 12 must be a structurally valid PAN; checksum (last char) by the standard algorithm: alphabet `0-9A-Z` mapped to values 0..35; for the first 14 characters multiply each value by 1 or 2 alternating (position 1 gets 1, position 2 gets 2, ...); for each product `p` add `floor(p / 36) + (p mod 36)` to a running sum; check value = `(36 - (sum mod 36)) mod 36`; it must equal the 15th character's value. Show: valid/invalid, state name, embedded PAN, entity type (from PAN 4th letter), 13th character (registration number of the entity in that state), and the reason when invalid. **Test with the sample 27AAPFU0939F1ZV (widely used in documentation; confirm by running the algorithm and cross-checking against an authoritative sample) plus deliberately broken variants.**
- **PAN**: regex `^[A-Z]{5}[0-9]{4}[A-Z]$`; 4th letter type: P individual, C company, H HUF, F firm/LLP, A AOP, T trust, B BOI, L local authority, J artificial juridical person, G government; 5th letter is the first letter of surname or entity name (explain, do not enforce).
- **IFSC**: format `^[A-Z]{4}0[A-Z0-9]{6}$`; bank-name lookup from the first four letters using a small bundled map; **branch lookup needs an open dataset**: ask the owner before bundling any large file (it must be loaded lazily and not inflate the initial bundle).
- **HSN/SAC search**: only if the owner provides a dataset; otherwise omit this block and keep the three validators.
- **State code table** (seed into `gstStates`; owner verifies): 01 Jammu and Kashmir, 02 Himachal Pradesh, 03 Punjab, 04 Chandigarh, 05 Uttarakhand, 06 Haryana, 07 Delhi, 08 Rajasthan, 09 Uttar Pradesh, 10 Bihar, 11 Sikkim, 12 Arunachal Pradesh, 13 Nagaland, 14 Manipur, 15 Mizoram, 16 Tripura, 17 Meghalaya, 18 Assam, 19 West Bengal, 20 Jharkhand, 21 Odisha, 22 Chhattisgarh, 23 Madhya Pradesh, 24 Gujarat, 26 Dadra and Nagar Haveli and Daman and Diu, 27 Maharashtra, 29 Karnataka, 30 Goa, 31 Lakshadweep, 32 Kerala, 33 Tamil Nadu, 34 Puducherry, 35 Andaman and Nicobar Islands, 36 Telangana, 37 Andhra Pradesh, 38 Ladakh, 97 Other territory, 99 Centre jurisdiction.
- **Important honesty note on the page**: format and checksum checks do **not** prove that a GSTIN or PAN is active or belongs to the person; link to the official GST portal's "Search Taxpayer" for that.
- **Edge cases**: lowercase input is upper-cased; spaces and hyphens are stripped; confusable characters (O and 0, I and 1) get a hint.

### T7. Interest and late-fee calculators: `/tools/gst-tds-interest-late-fee-calculator`
- **Keywords**: gst late fee calculator, gst interest calculator, tds late fee, interest on late tds payment, section 234 interest calculator.
- **Tabs**: (a) GST late fee for GSTR-1 and GSTR-3B (inputs: return type, due date, filing date, nil or non-nil, turnover band if config uses it); (b) GST interest on late payment and on ITC wrongly claimed (inputs: tax amount, due date, paid date, rule); (c) TDS interest and late filing fee (late deduction, late deposit, and the fee per day on late TDS returns with cap = TDS amount, rules from config); (d) advance tax interest (optional, only if the owner provides the rule set; otherwise omit).
- **Logic**: days = calendar days between due date and actual date (state the convention: the due date itself is not late, the next day is day 1; configurable). Late fee = days x fee per day, capped by the rule's cap. Interest = principal x rate/100 x days/365 (GST, per annum) or x months (TDS, per month or part of a month: implement "part of a month counts as a full month" only if config says so). All parameters from `interestFeeRules`.
- **Edge cases**: filing on the due date gives zero; negative days (early) gives zero; due-date extensions: the user may override the due date field.
- **Tests**: golden cases supplied by the owner's CA per rule; plus pure-function tests for day counting across month and year boundaries and leap years.

### T8. GSTR-2B vs purchase register reconciliation: `/tools/gstr-2b-reconciliation`
- **Purpose**: match the user's purchase register with GSTR-2B and list differences, entirely in the browser.
- **Flow**: (1) upload GSTR-2B (portal Excel `.xlsx` and, if easy, the JSON); (2) upload purchase register (`.xlsx` or `.csv`); (3) column mapping screen with auto-detect and manual override (GSTIN, supplier name, invoice number, invoice date, taxable value, IGST, CGST, SGST, cess, total); remember mappings in localStorage on request; (4) set tolerances (amount tolerance default 1 rupee, optional percentage, date window); (5) run; (6) results with summary cards and four tabs; (7) download an Excel report.
- **Matching engine** (pure code in `lib/tools/recon/`, run in a Web Worker):
  1. Normalise: upper-case GSTIN, trim, strip spaces; invoice numbers: upper-case, remove spaces, slashes, hyphens and leading zeros for a "loose key"; keep the original for display.
  2. Pass 1 exact: same supplier GSTIN + exact invoice number + amounts within tolerance.
  3. Pass 2 loose: same GSTIN + loose invoice key (for example "INV/001" and "INV-1") + amounts within tolerance.
  4. Pass 3 fuzzy: same GSTIN + invoice number similarity at or above a threshold (Levenshtein ratio, default 0.85) + the same date window + amounts within tolerance; flagged "probable match, please review".
  5. Pass 4 value mismatch: GSTIN and invoice key match but tax amounts differ beyond tolerance: "mismatch" with the per-component difference.
  6. Leftovers: "In books, not in 2B" and "In 2B, not in books".
  Each pair is matched at most once (greedy on best score after sorting by confidence). Credit notes and debit notes are handled as signed amounts. Show ITC available per 2B flags if present (do not infer eligibility).
- **Outputs**: summary (counts and rupee totals per class), four tables (Matched, Mismatched, Only in books, Only in 2B) with sort, filter and search; a manual "force match" action for the user; export to a multi-sheet `.xlsx` (Summary + the four tabs).
- **Performance**: handle 50,000 rows per file; parse and match in a worker; show progress; never block the main thread more than 50 ms.
- **Privacy**: no upload; show the note; "Clear data" button wipes memory.
- **Edge cases**: duplicate invoice numbers per supplier; invoices split across months; blank GSTIN rows (B2C) ignored with a count; merged cells and header rows in portal files; different date formats (DD-MM-YYYY, DD/MM/YYYY, Excel serial numbers).
- **Tests**: build fixture files (small, synthetic) covering exact, loose, fuzzy, mismatch and leftover cases; assert counts. Ask the owner for anonymised real samples for a final check.
- **Done when**: fixtures pass, a 50k-row synthetic file completes in a reasonable time on a mid laptop, report downloads and opens in Excel.

### T9. Excel to Tally import: `/tools/excel-to-tally`
- **Purpose**: convert a voucher spreadsheet to a Tally-importable XML file.
- **Flow**: download the sample template (provide `.xlsx` generated in the browser) → upload filled sheet → map columns → validation report (unbalanced vouchers, missing ledger names, bad dates, negative amounts, duplicate voucher numbers) → preview → download `.xml`.
- **Voucher types**: Sales, Purchase, Receipt, Payment, Journal, Contra. Support multi-line vouchers (several rows share one voucher number) and GST ledgers (CGST/SGST/IGST lines as ordinary ledger entries).
- **XML**: Tally `ENVELOPE` with `HEADER` (`TALLYREQUEST` Import Data), `BODY` > `IMPORTDATA` > `REQUESTDESC` (`REPORTNAME` Vouchers, `STATICVARIABLES` with `SVCURRENTCOMPANY` from user input) and `REQUESTDATA` > `TALLYMESSAGE` > `VOUCHER` with `VCHTYPE`, `DATE` (YYYYMMDD), `VOUCHERNUMBER`, `NARRATION`, and `ALLLEDGERENTRIES.LIST` entries (`LEDGERNAME`, `ISDEEMEDPOSITIVE`, `AMOUNT` with the Tally sign rule: debit negative, credit positive for `ISDEEMEDPOSITIVE=Yes` lines). Escape XML special characters. Provide an option to also output ledger master creation for ledgers not in a user-supplied list.
- **Risk**: Tally behaviour varies by version. State clearly that the output should be imported into a **test company first**. Ask the owner for a Tally Prime copy or sample XML export to verify the structure before release; until then label the tool "Beta".
- **Tests**: XML is well-formed (parse it in tests), balanced vouchers sum to zero, special characters are escaped, date format correct.

### T10. Bank statement cleaner: `/tools/bank-statement-cleaner`
- **v1 scope**: CSV and Excel statements only (no PDF in v1).
- **Flow**: upload → auto-detect header row and columns (date, narration, debit, credit or amount with Dr/Cr, balance, reference) → detect date format → clean (trim, collapse spaces, remove bank noise like repeated reference blocks via configurable regex list, standard UPI/NEFT/IMPS/RTGS tags extracted into columns: mode, counterparty, reference) → category rules table the user can edit (keyword → ledger/category; saved on request in localStorage) → preview with uncategorised highlighted → export `.xlsx` / `.csv` with columns ready for books or for the Tally tool (T9).
- **Checks**: running balance recomputation flags rows where `previous balance + credit - debit` does not equal the stated balance; totals row; duplicate transaction detector.
- **Edge cases**: debit and credit in one signed column, brackets for negatives, thousand separators in the Indian style, multi-line narrations split across rows, statements with several accounts.
- **Tests**: fixtures for 3 common layouts (separate Dr/Cr columns, signed amount, Dr/Cr flag) and UPI narration parsing.

### T11. Excel toolkit: `/tools/excel-toolkit`
A hub page plus separate small pages (each its own URL and SEO text), all local and file-based:
1. `/tools/excel-toolkit/merge-excel-files` merge many workbooks/CSVs into one (stack rows, optional "source file" column).
2. `/tools/excel-toolkit/split-excel-by-column` split one sheet into files or sheets by a column's values, download as a zip (use a small, audited zip library or build the zip with the standard `CompressionStream` API only if browser support is acceptable; ask first).
3. `/tools/excel-toolkit/remove-duplicates` by chosen columns, keep first/last, report removed rows.
4. `/tools/excel-toolkit/fix-dates-and-numbers` convert text dates and text numbers to real ones, handle Indian formats.
5. `/tools/excel-toolkit/trim-and-clean-text` trim spaces, standardise case, remove non-printing characters.
- Shared: `FileDropzone`, a sheet and column picker, preview of the first 100 rows, a "what changed" summary, download buttons.
- **Tests**: pure functions for each transformation with small arrays.

### T13. Invoice generator: `/tools/invoice-generator`
- **Inputs**: seller details (name, address, GSTIN, PAN, bank details, logo upload kept local), buyer details (name, address, GSTIN, state), invoice number and date, place of supply, line items (description, HSN/SAC, quantity, unit, rate, discount %, GST rate), shipping or other charges, round-off toggle, notes and terms.
- **Logic**: per-line taxable value, tax split CGST+SGST or IGST by comparing seller state and place of supply (state code from GSTIN), totals, round-off to nearest rupee when enabled, **amount in words using T5 logic**.
- **Output**: live A4 preview that looks professional and on-brand (blue accent); "Print / Save as PDF" via print CSS (`@media print`, A4, page margins, no page chrome); optional `.xlsx` export. Template save and restore in localStorage on request.
- **Compliance notes on the page**: this tool does not generate e-invoices (IRN/QR); it is a plain invoice maker.
- **Tests**: tax split rules, round-off, totals, amount in words integration, same-state vs other-state.

### T14. Depreciation calculator: `/tools/depreciation-calculator`
- **Two methods in tabs**:
  - **Income Tax (block of assets, WDV)**: inputs: block (from `depreciation.itBlocks`), opening WDV, additions (with date to apply the half-rate rule if the config says so), deletions/sale proceeds, rate from config. Output: depreciation, closing WDV, and a multi-year schedule (user picks the number of years).
  - **Companies Act**: inputs: asset class (useful life from config), cost, residual value %, purchase date, method (SLM or WDV), pro-rata by days or months (state which). Output: yearly schedule, accumulated depreciation, net book value.
- **Outputs**: table with totals, copy, `.xlsx` export, print.
- **Tests**: SLM schedule sums to cost minus residual; WDV never goes negative; half-year rule applied once; golden cases from the owner's CA.

### Hub: `/tools`
- Hero ("Free tools for accountants and business owners"), trust chips, tool grid grouped (GST, Income tax and TDS, Excel and Tally, Documents), search box (client-side filter), "New" chips from `tool.updatedAt`, `reveal` animations, FAQ about the tools, contact call to action.
- Cards come from `tool` documents (title, short description, icon, slug), ordered by `toolsHub.groups`.

---

## 7. Content and copy
- Sentence-case headings except the site's existing Title Case section headings; short, plain English, India-specific examples (rupees, GST, TDS).
- Each tool has: one-paragraph lead, "How it works" (4 to 6 steps), the formula in words, one worked example with numbers, 6 to 8 FAQs, and a disclaimer.
- Seed all text into `src/data/tools.ts` and Sanity so the owner can edit it. Anything legal or tax-specific must be traceable to a source link in config or marked for CA review.

---

## 8. Build order and delivery

Work in small, reviewable steps. After each numbered step run the gates in section 1.4 and keep the working tree clean of stray files.

1. Foundation: types, `taxConfig` and tool schemas, fetchers, defaults, seed script, `ToolPage`, field components, `ResultCard`, hub page, sitemap, header link. Verify with one trivial tool.
2. T5 Amount in words, T1 GST calculator, T6 Validators (GSTIN and PAN).
3. T2 TDS, T3 Income tax (needs the CA golden tests), T7 Interest and late fee.
4. T4 Compliance calendar with ICS.
5. T14 Depreciation, T13 Invoice generator.
6. T11 Excel toolkit (shared Excel helpers), T10 Bank cleaner.
7. T8 GSTR-2B reconciliation, T9 Excel to Tally (Beta label until verified).
8. Final pass: Lighthouse on every tool page, accessibility pass with keyboard and screen reader checks, copy proofreading, Studio walkthrough (owner can edit every text and number).

Each step ends with: lint, typecheck, check:ci, audit, guard, build, unit tests, a short report of what was done, what is pending, and any question for the owner.

### Definition of done for a tool
- Pure logic with unit tests (including the golden cases supplied by the CA where marked).
- Matches the site's design (section 2) at 375, 768, 1024 and 1440 widths; no horizontal page scroll.
- Content editable in Sanity; defaults in code; seeds work; the page works with an empty Sanity dataset.
- SEO complete (metadata, JSON-LD, sitemap, internal links); Lighthouse targets met.
- Accessible (keyboard, labels, live regions, contrast).
- No user data leaves the browser; no secrets added; no console errors or hydration warnings in dev and production.
- Disclaimer and "rates checked" labels visible on calculators.

---

## 9. Things the owner must provide (ask, do not guess)
1. A CA to verify `taxConfig` and supply **golden test cases** for T3, T7 and T14, and approve the disclaimer text.
2. Anonymised sample files for T8 (GSTR-2B and purchase register) and a Tally Prime sample or test company for T9.
3. Decision on the IFSC branch dataset and an HSN/SAC dataset (T6), if wanted.
4. Final tool names and which tools go live first.
5. Confirmation of the WhatsApp number or message text used in the "Share on WhatsApp" button (default is a plain share link with no number).
6. Who updates `taxConfig` and `complianceDate` each season.

## 10. Explicitly out of scope (do not build)
Accounts and sign-in, saving data on a server, client document upload links (T12), email or WhatsApp reminders, ads and sponsor slots, embeddable widgets, e-invoicing/IRN, GST return filing, any scraping of government portals, any storing or logging of user inputs.
