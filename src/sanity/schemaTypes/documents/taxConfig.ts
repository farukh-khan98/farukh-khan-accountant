import { defineArrayMember, defineField, defineType } from "sanity";

export const taxConfig = defineType({
  name: "taxConfig",
  title: "Tax rates & rules",
  type: "document",
  fields: [
    defineField({
      name: "meta",
      title: "Verification & source metadata",
      type: "object",
      fields: [
        defineField({ name: "validFrom", type: "string" }),
        defineField({ name: "validTo", type: "string" }),
        defineField({ name: "label", type: "string", description: "e.g. FY 2025-26 / FY 2026-27" }),
        defineField({ name: "source", title: "Official source URL", type: "url" }),
        defineField({ name: "sourceLabel", type: "string" }),
        defineField({ name: "lastChecked", type: "string" }),
        defineField({ name: "verified", title: "Verified by CA", type: "boolean", initialValue: false }),
      ],
    }),
    defineField({
      name: "gstRates",
      title: "GST rates",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "gstRate",
          fields: [
            defineField({ name: "rate", type: "number" }),
            defineField({ name: "label", type: "string" }),
            defineField({ name: "notes", type: "string" }),
            defineField({ name: "historical", title: "Old rate (kept for past invoices)", type: "boolean" }),
          ],
          preview: { select: { title: "label", subtitle: "notes" } },
        }),
      ],
    }),
    defineField({ name: "gstCessNotes", title: "GST cess notes", type: "text", rows: 2 }),
    defineField({
      name: "gstStates",
      title: "GST state codes",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "gstState",
          fields: [
            defineField({ name: "code", type: "string" }),
            defineField({ name: "name", type: "string" }),
          ],
          preview: { select: { title: "name", subtitle: "code" } },
        }),
      ],
    }),
    defineField({
      name: "tdsSections",
      title: "TDS sections",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "tdsSection",
          fields: [
            defineField({ name: "code", type: "string" }),
            defineField({ name: "oldSection", type: "string" }),
            defineField({ name: "newSection", type: "string" }),
            defineField({ name: "nature", type: "string" }),
            defineField({ name: "keywords", type: "array", of: [{ type: "string" }] }),
            defineField({
              name: "payeeRates",
              type: "object",
              fields: [
                defineField({ name: "individualHuf", type: "number" }),
                defineField({ name: "company", type: "number" }),
                defineField({ name: "noPan", type: "number" }),
              ],
            }),
            defineField({ name: "enforceMinNoPanRate", type: "boolean" }),
            defineField({
              name: "threshold",
              type: "object",
              fields: [
                defineField({ name: "amount", type: "number" }),
                defineField({
                  name: "basis",
                  type: "string",
                  options: { list: ["perPayment", "annualAggregate"] },
                }),
                defineField({ name: "singlePayment", title: "Single payment limit (194C)", type: "number" }),
              ],
            }),
            defineField({ name: "depositDue", type: "string" }),
            defineField({ name: "returnForm", type: "string" }),
            defineField({ name: "notes", type: "text", rows: 2 }),
          ],
          preview: { select: { title: "nature", subtitle: "code" } },
        }),
      ],
    }),
    defineField({
      name: "incomeTaxYears",
      title: "Income tax years (JSON config)",
      description: "Financial year slab tables, rebate rules, surcharge bands, and deduction limits.",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "incomeTaxYear",
          fields: [
            defineField({ name: "fy", type: "string" }),
            defineField({ name: "ay", type: "string" }),
            defineField({ name: "label", type: "string" }),
            defineField({ name: "validFrom", type: "string" }),
            defineField({ name: "source", type: "string" }),
            defineField({ name: "verified", type: "boolean" }),
            defineField({ name: "cessPercent", type: "number" }),
            defineField({ name: "surchargeCapNewRegime", type: "number" }),
            defineField({ name: "hraMetroPercent", type: "number" }),
            defineField({ name: "hraNonMetroPercent", type: "number" }),
            defineField({
              name: "surchargeBands",
              type: "array",
              of: [
                defineArrayMember({
                  type: "object",
                  name: "surchargeBand",
                  fields: [
                    defineField({ name: "above", type: "number" }),
                    defineField({ name: "upto", type: "number" }),
                    defineField({ name: "rate", type: "number" }),
                  ],
                }),
              ],
            }),
            defineField({
              name: "newRegime",
              type: "object",
              fields: [
                defineField({ name: "standardDeduction", type: "number" }),
                defineField({
                  name: "slabs",
                  type: "array",
                  of: [
                    defineArrayMember({
                      type: "object",
                      name: "newSlab",
                      fields: [
                        defineField({ name: "upto", type: "number" }),
                        defineField({ name: "rate", type: "number" }),
                      ],
                    }),
                  ],
                }),
                defineField({
                  name: "rebate",
                  type: "object",
                  fields: [
                    defineField({ name: "limit", type: "number" }),
                    defineField({ name: "maxAmount", type: "number" }),
                    defineField({ name: "marginalRelief", type: "boolean" }),
                  ],
                }),
                defineField({ name: "employerNpsPercent", title: "Employer NPS limit (% of Basic + DA)", type: "number" }),
                defineField({ name: "allowedDeductions", type: "array", of: [{ type: "string" }] }),
              ],
            }),
            defineField({
              name: "oldRegime",
              type: "object",
              fields: [
                defineField({ name: "standardDeduction", type: "number" }),
                defineField({
                  name: "ageBrackets",
                  type: "array",
                  of: [
                    defineArrayMember({
                      type: "object",
                      name: "ageBracket",
                      fields: [
                        defineField({ name: "id", type: "string" }),
                        defineField({ name: "label", type: "string" }),
                        defineField({
                          name: "slabs",
                          type: "array",
                          of: [
                            defineArrayMember({
                              type: "object",
                              name: "oldSlab",
                              fields: [
                                defineField({ name: "upto", type: "number" }),
                                defineField({ name: "rate", type: "number" }),
                              ],
                            }),
                          ],
                        }),
                      ],
                    }),
                  ],
                }),
                defineField({
                  name: "rebate",
                  type: "object",
                  fields: [
                    defineField({ name: "limit", type: "number" }),
                    defineField({ name: "maxAmount", type: "number" }),
                    defineField({ name: "marginalRelief", type: "boolean" }),
                  ],
                }),
                defineField({ name: "employerNpsPercent", title: "Employer NPS limit (% of Basic + DA)", type: "number" }),
                defineField({
                  name: "deductionLimits",
                  type: "object",
                  fields: [
                    defineField({ name: "sec80C", type: "number" }),
                    defineField({ name: "sec80D", type: "number" }),
                    defineField({ name: "sec80CCD1B", type: "number" }),
                    defineField({ name: "sec24b", type: "number" }),
                  ],
                }),
              ],
            }),
          ],
          preview: { select: { title: "label", subtitle: "ay" } },
        }),
      ],
    }),
    defineField({
      name: "interestFeeRules",
      title: "Interest & late fee rules",
      type: "object",
      fields: [
        defineField({
          name: "gstLateFee",
          type: "array",
          of: [
            defineArrayMember({
              type: "object",
              name: "gstLateFeeRule",
              fields: [
                defineField({ name: "returnType", type: "string" }),
                defineField({ name: "label", type: "string" }),
                defineField({ name: "nilPerDay", type: "number" }),
                defineField({ name: "nonNilPerDay", type: "number" }),
                defineField({ name: "nilMaxCap", type: "number" }),
                defineField({
                  name: "turnoverBands",
                  type: "array",
                  of: [
                    defineArrayMember({
                      type: "object",
                      name: "turnoverBand",
                      fields: [
                        defineField({ name: "id", type: "string" }),
                        defineField({ name: "label", type: "string" }),
                        defineField({ name: "maxCap", type: "number" }),
                      ],
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
        defineField({
          name: "gstInterest",
          type: "object",
          fields: [
            defineField({ name: "latePaymentRatePa", type: "number" }),
            defineField({ name: "wrongItcRatePa", type: "number" }),
            defineField({ name: "daysInYear", type: "number" }),
            defineField({ name: "dueDateCountsAsLate", type: "boolean" }),
          ],
        }),
        defineField({
          name: "tdsRules",
          type: "object",
          fields: [
            defineField({ name: "lateDeductionRatePerMonth", type: "number" }),
            defineField({ name: "lateDepositRatePerMonth", type: "number" }),
            defineField({ name: "partMonthCountsAsFull", type: "boolean" }),
            defineField({ name: "lateReturnFeePerDay234E", type: "number" }),
            defineField({ name: "capAtTdsAmount", type: "boolean" }),
          ],
        }),
      ],
    }),
    defineField({
      name: "depreciation",
      title: "Depreciation rates & useful lives",
      type: "object",
      fields: [
        defineField({
          name: "itBlocks",
          type: "array",
          of: [
            defineArrayMember({
              type: "object",
              name: "itBlock",
              fields: [
                defineField({ name: "id", type: "string" }),
                defineField({ name: "name", type: "string" }),
                defineField({ name: "rate", type: "number" }),
                defineField({ name: "halfRateIfPutToUseLessThan180Days", type: "boolean" }),
                defineField({ name: "notes", type: "string" }),
              ],
            }),
          ],
        }),
        defineField({
          name: "companiesActAssets",
          type: "array",
          of: [
            defineArrayMember({
              type: "object",
              name: "companiesActAsset",
              fields: [
                defineField({ name: "id", type: "string" }),
                defineField({ name: "name", type: "string" }),
                defineField({ name: "usefulLifeYears", type: "number" }),
              ],
            }),
          ],
        }),
        defineField({ name: "residualValuePercent", type: "number" }),
      ],
    }),
    defineField({ name: "disclaimer", type: "text", rows: 3 }),
  ],
  preview: { prepare: () => ({ title: "Tax rates & rules" }) },
});
