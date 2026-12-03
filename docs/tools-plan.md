# Free tools for accountants and CAs: plan

Status: **plan only, nothing built yet.** Review each tool, mark keep / change / drop, then we implement in the order agreed at the end.

## 1. Why tools, and what Google Trends says

Checked on Google Trends (India, web search, past 12 months). Numbers are relative interest, 100 = the peak of the highest term.

| Search term | What the chart shows | Meaning for us |
|---|---|---|
| gst calculator | Steady all year, roughly 45 to 60 | Big, evergreen demand. Very competitive. |
| income tax calculator | Roughly 30 to 60, spikes to 100 around the Budget and ITR season | Biggest seasonal peak. Build early, before each season. |
| tds calculator | Steady, about 1/8 of "gst calculator" | Smaller but less competitive, and the audience is accountants. |
| gst due date | Low base (10 to 15) with sharp spikes near deadlines | Reminder tool drives repeat visits. |
| tds due date | Low base with a big spike mid-year | Same: calendar and reminders. |
| amount in words | Flat, about 10 to 15 all year | Evergreen, tiny pages, easy win. |

How to read this:
- Head terms ("GST calculator") are owned by large sites. We can still rank for specific versions ("GST calculator with HSN code", "reverse GST calculator", "TDS late fee calculator").
- Trends is relative, not absolute. Before we commit to a tool, check each keyword's volume in Google Search Console (after launch) and a keyword tool.
- Google Trends blocked automated checks several times (429), so the chart above came from two manual comparisons. Re-check term by term when we pick the final keyword list.

## 2. Shared foundation (build once, used by every tool)

1. **Hub page** `/tools`: grid of all tools by category (GST, Income tax, TDS, Documents, Excel and Tally), search box, "popular" and "new" badges. Linked from the header and the footer.
2. **Tool page template** (one component) with: title and H1, the tool, short "how it works", worked example, FAQ (with FAQPage markup), related tools, disclaimer, contact call-to-action, share and embed buttons.
3. **Sanity content**:
   - `toolsHub` document: hub heading, intro, order and visibility of tools.
   - `tool` documents (one per tool): title, slug, SEO title and description, intro, how-it-works, FAQs, related tools, call-to-action.
   - `taxConfig` singleton: tax slabs, GST rates, TDS rates and sections, interest and late-fee rates, due dates, with "valid from" dates. **Calculators read rates from here, so a law change is a Sanity edit, not a code change.** The Income-tax Act, 2025 applies from 1 April 2026 (new section numbers), so nothing tax-specific is hard-coded.
4. **Everything computes in the browser** for calculators and file tools: free to host, fast, and uploaded files never leave the user's device.
5. **SEO**: one URL per tool, JSON-LD (`SoftwareApplication` or `WebApplication`, `FAQPage`, `BreadcrumbList`), sitemap entries, internal links between related tools, canonical URLs.
6. **Share and embed**: copy-link, WhatsApp share of the result, and an `<iframe>` embed snippet at `/embed/<tool>` that credits and links back to us.
7. **Lead capture** (optional, per tool): "Get deadline reminders" (email or WhatsApp number) and "Ask a question" linking to the existing contact form. Needs a consent line and a privacy page.
8. **Privacy and trust**: "Your data stays in your browser" note on file tools, a disclaimer ("for guidance only, verify with a professional"), a "last updated" date and the rate year shown on every calculator.
9. **Analytics**: privacy-friendly page and event tracking (tool used, result copied, shared) so we can see which tools matter.
10. **Quality gate for every tool**: tests with worked examples, a CA review of the numbers against the official rule or portal, mobile layout check, Lighthouse 100 for accessibility, best practices and SEO, performance in line with the rest of the site.

## 3. Tool plans

Order inside each tier is the suggested build order. "Size" is a rough effort guess: S = about 1 day, M = 2 to 4 days, L = about a week or more.

### Tier 1: calculators and quick utilities (high search demand, low risk)

#### T1. GST calculator
- **Audience**: shopkeepers, accountants, freelancers.
- **Keywords**: gst calculator, gst calculation formula, reverse gst calculator, add gst to price, remove gst, gst calculator with hsn code.
- **Inputs**: amount, GST rate (0, 0.1, 0.25, 3, 5, 12, 18, 28 from config), mode (add GST / remove GST), intrastate or interstate, optional cess.
- **Outputs**: net amount, CGST + SGST or IGST split, total, copy and share, printable summary.
- **Logic**: add: `gst = amount x rate / 100`; remove: `base = amount x 100 / (100 + rate)`. Rounding to paise, with the rounding rule stated.
- **Extras**: HSN/SAC search (see T6) to pre-fill the rate; recent-calculations list stored locally.
- **Config**: rate list and cess in `taxConfig`.
- **Edge cases**: 0% and exempt items, composition scheme note, very large amounts, negative or empty input.
- **Size**: S.

#### T2. TDS calculator and section finder
- **Audience**: accountants, small businesses paying vendors, rent, professional fees.
- **Keywords**: tds calculator, tds rates chart, tds on rent / professional fees / contractor, which tds section applies.
- **Part A: calculator**: pick payment type (the list comes from config), amount, payee type (individual, company, no PAN), threshold check, rate, TDS amount, net payable.
- **Part B: section finder**: choose what you are paying for and get the section, rate, threshold, due date of deposit and return form.
- **Config**: payment types, section numbers (old and new Act mapping), rates, thresholds, higher rate without PAN, effective-from date.
- **Edge cases**: aggregate threshold during the year, lower-deduction certificate (note only), non-resident payments (out of scope in v1, say so).
- **Size**: M (mostly the config table and review).

#### T3. Income tax calculator (old vs new regime)
- **Audience**: salaried people, accountants advising clients.
- **Keywords**: income tax calculator, new vs old regime calculator, tax on salary, tax calculator AY.
- **Inputs**: financial year, age bracket, salary and other income, deductions (80C, 80D, HRA, home loan interest, NPS, standard deduction), regime.
- **Outputs**: tax under both regimes side by side, rebate, surcharge, cess, "which is better" with the saving, simple breakdown by slab, downloadable summary.
- **Config**: slabs, rebate limits, surcharge bands, standard deduction, per FY, all with "valid for".
- **Season plan**: publish well before the Budget and ITR months; update config in February and again on the last day of March.
- **Edge cases**: marginal relief near rebate and surcharge limits, senior and super-senior slabs, capital gains and special-rate income (v2).
- **Size**: M to L (accuracy and review matter most here).

#### T4. Compliance due-date calendar and reminders
- **Audience**: accountants and business owners.
- **Keywords**: gst due date, tds due date, itr due date, advance tax due date, compliance calendar 2026.
- **Features**: month and list views; filter by GST, TDS, Income tax, ROC, PF/ESI; mark done; download `.ics` to add to any calendar; optional email or WhatsApp reminder sign-up (lead capture).
- **Data**: list of dates in Sanity (`complianceDate`: name, form, rule/period, due date, extension notes, category, applicable-to). Extensions are updated by editing one entry.
- **SEO bonus**: one page per month or per return ("GSTR-3B due date for April") for the deadline spikes.
- **Reminders (v2)**: needs a scheduled job and an email or WhatsApp provider; plan separately and keep v1 calendar and `.ics` only.
- **Size**: M (v1), M to L (reminders).

#### T5. Amount in words (Indian numbering)
- **Keywords**: amount in words, number to words, rupees in words, amount in words for cheque.
- **Inputs**: amount (up to crore and beyond), currency (rupees and paise), case style (Title / UPPER / sentence), "Only" suffix option.
- **Outputs**: words, copy button, Indian format with commas.
- **Edge cases**: zero, paise only, very large numbers, decimals beyond two places (round with a note).
- **Size**: S.

#### T6. Validators and lookups: GSTIN, PAN, IFSC, HSN/SAC
- **Keywords**: gstin validator, pan format check, ifsc code finder, hsn code finder, gst state code list.
- **GSTIN**: format and checksum, state code, embedded PAN, entity type. (Does not confirm that the GSTIN is active; says so and links to the official portal.)
- **PAN**: format, holder-type letter. Same honesty note.
- **IFSC**: bank, branch and address from a bundled open dataset; updating it is a manual data task.
- **HSN/SAC**: searchable table with rate (config) and description.
- **Edge cases**: lowercase, spaces, O/0 and I/1 confusion.
- **Size**: S each; IFSC and HSN need a data source decision.

#### T7. Interest and late-fee calculators (GST, TDS, advance tax)
- **Keywords**: gst late fee calculator, gst interest calculator, tds late fee, section 234 interest calculator, itc reversal interest.
- **Calculators**: GST late fee for GSTR-1/3B (by turnover and nil/non-nil), GST interest on late payment, TDS interest (late deduction and late deposit) and late fee on returns, advance tax interest (234B/234C style).
- **Inputs**: due date, actual date, amount, return type, nil or not. Output: days late, fee, interest, total.
- **Config**: fee per day, caps, interest rates, with valid-from dates.
- **Size**: M.

### Tier 2: tools that save accountants real working time

#### T8. GSTR-2B vs purchase-register reconciliation
- **Why it stands out**: matching books against GSTR-2B is one of the most repeated, most disliked monthly jobs.
- **Flow**: upload GSTR-2B (portal Excel or JSON) and purchase register (Excel/CSV) → map columns → match by GSTIN + invoice number + amount within tolerance, with fuzzy invoice-number matching → results in tabs: matched, mismatched (with the difference), only in books, only in 2B → download as Excel.
- **Privacy**: all in the browser; large files processed in a web worker so the page stays responsive.
- **Details to decide**: tolerance rules (rounding, date), handling of credit notes and amendments, ITC eligibility flags from 2B, how to show partial matches.
- **Risks**: messy real-world files; needs sample files from real clients (anonymised) to test properly.
- **Size**: L.

#### T9. Excel → Tally import file generator
- **Flow**: upload Excel of vouchers (sales, purchase, payment, receipt, journal) → map columns to ledger, amount, date, narration, GST → validate (missing ledgers, unbalanced vouchers) → download Tally-importable XML.
- **Needs**: a clear template Excel to download, a ledger master mapping, support for multiple Tally versions (test with Tally Prime).
- **Risks**: Tally XML details; test against a real Tally copy before release.
- **Size**: L.

#### T10. Bank statement cleaner
- **Flow**: upload bank statement (CSV/Excel first; PDF later) → detect columns and date formats → clean narration → categorise with editable rules (rent, salary, vendor names) → export to Excel/CSV ready for books or Tally.
- **v1 scope**: CSV and Excel only. PDF text extraction is a separate, harder phase (every bank formats differently).
- **Size**: M (v1), L (PDF).

#### T11. Excel clean-up kit
Small, separate pages that each rank on their own:
- merge many Excel/CSV files, split by column value,
- remove duplicates,
- fix dates and convert text to numbers,
- Indian number format and amount-in-words column,
- trim spaces and standardise names.
- All local, no upload. **Size**: S each, M for the kit.

#### T12. Client document collection link
- **Flow**: accountant creates a request ("GST documents for March") with a checklist → shares a link → client uploads files against each checklist item from their phone → accountant sees status and downloads a zip → auto-reminder for missing items.
- **Needs**: accounts and sign-in, file storage, access control, expiry of links, privacy and data-retention policy. This is a product, not a page.
- **Risks**: handling client financial documents has legal and security weight; plan only after Tier 1 shows traction.
- **Size**: L to XL.

#### T13. Invoice and receipt generator
- **Flow**: business details, client details, line items with HSN and GST, discounts, round-off, notes and bank details → live preview → PDF download; save template locally.
- **Compliance notes**: e-invoicing is not generated here (say so); numbering and GST fields per rules.
- **Size**: M.

#### T14. Depreciation calculator
- **Two methods**: Income Tax (WDV by block, with rates from config and half-year rule) and Companies Act (SLM/WDV by useful life and residual value).
- **Output**: yearly schedule table, export to Excel.
- **Size**: M.

## 4. Suggested release order

| Release | Contents | Goal |
|---|---|---|
| 0 | Shared foundation (hub, template, config schema, SEO, analytics) | One-time base |
| 1 | T1 GST calculator, T5 Amount in words, T6 validators (GSTIN, PAN) | Fast first traffic, low risk |
| 2 | T2 TDS, T3 Income tax calculator (before the next Budget / ITR season), T7 interest and late-fee | Bigger demand and accountant audience |
| 3 | T4 Due-date calendar with `.ics` | Repeat visits and lead capture |
| 4 | T8 GSTR-2B reconciliation | Flagship tool that sets the site apart |
| 5 | T9 Tally import, T10 bank cleaner, T11 Excel kit, T13 invoices, T14 depreciation | Daily time-savers |
| 6 | T12 Client document collection, reminders (email/WhatsApp) | Product features; need accounts and storage |

## 5. How we will measure it
- Search Console: impressions and clicks per tool page; position for the target keyword.
- Events: tool used, result copied/shared, call-to-action clicked, reminder sign-ups.
- Business: contact-form submissions that came from a tool page.
- Review monthly: promote tools that work, rework or drop ones that don't.

## 6. Risks and rules
- **Accuracy**: a wrong tax number damages trust more than having no tool. Every calculator is checked by a CA against official sources before release, shows its rate year, and links to the official source where it helps.
- **Law changes**: rates and due dates live in Sanity with valid-from dates. Someone owns updating them (you, or a named friend CA).
- **Disclaimer** on every tool; no claim of professional advice.
- **Data**: calculators store nothing. File tools process in the browser. Anything that stores client data (T12, reminders) needs a privacy policy, consent, retention rules and a security review first.
- **Competition**: large tax sites rank for the head terms. We win with specific, fast, ad-free tools, useful extras (reconciliation, Tally) and local/regional trust.
- **Maintenance**: every tool adds upkeep. Better ten good tools than thirty neglected ones.

## 7. Decisions needed from you
1. Which tools to keep, drop or add? Mark each T1 to T14.
2. Who will review the tax logic (a CA friend?) and who updates the Sanity rate tables each season?
3. Do you want accounts (save clients and history) in the first year, or keep everything free and anonymous?
4. Which lead capture do you want: email, WhatsApp, or only the contact form?
5. Keep tool pages ad-free, or do you plan sponsorship or paid plans later? (Changes how we design the pages.)
6. Should friends' companies be able to embed the calculators on their own sites (embed option), and should it carry a "Powered by Farukh Khan" link?
7. Which release should come first if your audience is mostly accountants (suggest T2, T4, T8) versus the general public (suggest T1, T3, T5)?
