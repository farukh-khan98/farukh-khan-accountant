import type { ServicePageData } from "@/types/services";

/** The six service pages (/services/<slug>). Wording is general: dates and limits change, so each page tells visitors to confirm their own case. */
const baseServices: Omit<ServicePageData, "labels">[] = [
  {
    "slug": "income-tax-return-filing",
    "contactService": "Income Tax Return (ITR) Filing",
    "name": "Income Tax",
    "number": "01",
    "seo": {
      "title": "Income Tax Return (ITR) Filing | Farukh Khan",
      "description": "ITR filing for salaried people, professionals and businesses: tax computation, AIS and 26AS checks, advance tax and notices. Talk to Farukh Khan.",
      "keywords": [
        "ITR filing",
        "income tax return filing",
        "income tax consultant",
        "tax computation",
        "advance tax",
        "AIS 26AS reconciliation",
        "income tax notice reply",
        "old vs new tax regime"
      ]
    },
    "hero": {
      "heading": {
        "lead": "Income Tax Returns,",
        "accent": "Filed Right First Time."
      },
      "description": "Clear tax computation, reconciled records and on-time ITR filing for individuals, professionals and businesses across India.",
      "chips": [
        "ITR Filing",
        "Tax Computation",
        "AIS & 26AS",
        "Advance Tax"
      ],
      "stats": [
        {
          "value": "8+",
          "label": "Years in accounting"
        },
        {
          "value": "Old & New",
          "label": "Regimes compared"
        },
        {
          "value": "On time",
          "label": "Every deadline"
        }
      ],
      "image": {
        "src": "/images/expertise/service-income-tax.jpg",
        "alt": "Stack of coins and a calculator with TAX dice, representing income tax planning",
        "width": 1000,
        "height": 754
      }
    },
    "overview": {
      "heading": {
        "lead": "Income Tax Filing",
        "accent": "Without The Stress."
      },
      "paragraphs": [
        "Filing an income tax return is more than entering numbers on the portal. Income has to be gathered from every source, matched with your Form 26AS and Annual Information Statement (AIS), and checked against the deductions you can legitimately claim.",
        "I prepare your return from your documents, compare the old and new tax regimes so you pay what is lawful and no more, and file before the due date. If a notice arrives later, the same records are ready to answer it."
      ],
      "whoForHeading": "Who this is for",
      "whoFor": [
        "Salaried employees with more than one income source",
        "Doctors, consultants and other professionals",
        "Shop owners, traders and small businesses",
        "People with capital gains, rent or interest income",
        "Anyone who received an income tax notice or mismatch alert"
      ]
    },
    "included": {
      "heading": {
        "lead": "What's Included In",
        "accent": "Income Tax Service."
      },
      "description": "Everything needed to file correctly and stay prepared for questions later.",
      "items": [
        {
          "title": "Return preparation & filing",
          "text": "The right ITR form for your income, prepared from your documents and filed on the income tax portal."
        },
        {
          "title": "Tax computation",
          "text": "A clear working of income, deductions and tax payable, with the old and new regimes compared."
        },
        {
          "title": "AIS & Form 26AS reconciliation",
          "text": "Your records matched with what the department already shows, so differences are fixed before filing."
        },
        {
          "title": "Advance tax planning",
          "text": "Estimates of advance tax and due dates, so interest and last-minute payments are avoided."
        },
        {
          "title": "Capital gains & other income",
          "text": "Gains on shares, mutual funds or property, rent and interest, reported in the right schedule."
        },
        {
          "title": "Notice support",
          "text": "Help understanding and replying to intimations and notices, using your filed records."
        }
      ]
    },
    "documents": {
      "heading": {
        "lead": "Documents To",
        "accent": "Keep Ready."
      },
      "description": "Send what you have; I will tell you if anything is missing.",
      "items": [
        "PAN and Aadhaar details",
        "Form 16 from each employer",
        "Form 26AS and AIS (I can download these with your login)",
        "Bank statements and interest certificates",
        "Investment proofs: PPF, ELSS, insurance, NPS, home loan",
        "Capital gains statements, rent receipts and other income details"
      ],
      "note": "Requirements differ by case, so this is a general list."
    },
    "toolSlugs": [
      "income-tax-calculator",
      "hra-salary-calculator",
      "capital-gains-calculator"
    ],
    "faq": [
      {
        "question": "What is the last date to file an income tax return?",
        "answer": "For most individuals who are not subject to audit, the due date is usually 31 July after the financial year ends. The government can extend dates, so I confirm the current date for your case. A belated or revised return may still be possible after the due date, with conditions and fees."
      },
      {
        "question": "Which tax regime should I choose, old or new?",
        "answer": "It depends on your income and the deductions you can claim, such as HRA, home loan interest, 80C and 80D. I compute your tax under both regimes and show you the difference before choosing."
      },
      {
        "question": "Do I need to file a return if my employer already deducted TDS?",
        "answer": "Often yes. TDS is only advance tax. You file to report income correctly, claim refunds and keep a record. If your income is above the basic exemption limit or you meet other conditions, filing is required."
      },
      {
        "question": "What if I received an income tax notice?",
        "answer": "Do not ignore it. Send me the notice and your return, and I will explain what it means, what the department is asking, and the reply and deadline."
      },
      {
        "question": "Can you file my return if I am not in your city?",
        "answer": "Yes. Income tax filing is online, so documents can be shared by email or WhatsApp, wherever you are in India. Meetings in person are possible for clients in Hisar."
      }
    ]
  },
  {
    "slug": "gst-registration-and-return-filing",
    "contactService": "GST Registration & Filing",
    "name": "GST",
    "number": "02",
    "seo": {
      "title": "GST Registration & Return Filing | Farukh Khan",
      "description": "GST registration, GSTR-1 and GSTR-3B filing, GSTR-2B and ITC reconciliation, e-invoice and e-way bill help. Accurate and on time.",
      "keywords": [
        "GST registration",
        "GST return filing",
        "GST consultant",
        "GSTR-1 GSTR-3B filing",
        "GSTR-2B reconciliation",
        "input tax credit",
        "e-invoice",
        "e-way bill",
        "GST filing"
      ]
    },
    "hero": {
      "heading": {
        "lead": "GST Registration &",
        "accent": "Returns, Always On Time."
      },
      "description": "From registration to monthly returns and input tax credit reconciliation, your GST stays accurate, matched and filed before every deadline.",
      "chips": [
        "GST Registration",
        "GSTR-1 & 3B",
        "ITC Match",
        "E-Invoice"
      ],
      "stats": [
        {
          "value": "GSTR-1 & 3B",
          "label": "Filed on schedule"
        },
        {
          "value": "2B match",
          "label": "ITC reconciled"
        },
        {
          "value": "Pan-India",
          "label": "Online service"
        }
      ],
      "image": {
        "src": "/images/home/service-gst.png",
        "alt": "GST registration and return filing",
        "width": 524,
        "height": 510
      }
    },
    "overview": {
      "heading": {
        "lead": "GST Compliance",
        "accent": "Made Simple."
      },
      "paragraphs": [
        "GST has many moving parts: registration, invoices, monthly or quarterly returns, input tax credit and notices. A small mismatch between your books and GSTR-2B can cost you credit or invite a notice.",
        "I handle registration, prepare your returns from your sales and purchase records, reconcile input tax credit with GSTR-2B, and keep you ahead of due dates so late fees and interest are avoided."
      ],
      "whoForHeading": "Who this is for",
      "whoFor": [
        "New businesses that need GST registration",
        "Traders, shops and manufacturers filing monthly or quarterly returns",
        "Service providers and freelancers who cross the registration limit",
        "Businesses with GSTR-2B and purchase register mismatches",
        "Sellers who need e-invoicing or e-way bills"
      ]
    },
    "included": {
      "heading": {
        "lead": "What's Included In",
        "accent": "GST Service."
      },
      "description": "Registration, returns and reconciliation under one roof.",
      "items": [
        {
          "title": "GST registration",
          "text": "Application support and documents for new registration, plus amendments when details change."
        },
        {
          "title": "GSTR-1 & GSTR-3B filing",
          "text": "Sales and tax returns prepared from your records and filed on time, monthly or under the quarterly scheme."
        },
        {
          "title": "GSTR-2B & ITC reconciliation",
          "text": "Purchase register matched with GSTR-2B so you claim only the credit you are entitled to."
        },
        {
          "title": "E-invoice & e-way bill",
          "text": "Help setting up and generating e-invoices and e-way bills where they apply to you."
        },
        {
          "title": "Annual return support",
          "text": "Year-end reconciliation and annual return preparation where required."
        },
        {
          "title": "Notice & mismatch handling",
          "text": "Understanding GST notices and preparing replies using your filed returns and books."
        }
      ]
    },
    "documents": {
      "heading": {
        "lead": "Documents To",
        "accent": "Keep Ready."
      },
      "description": "A typical starting set; the exact list depends on your business type.",
      "items": [
        "PAN and Aadhaar of the owner or partners",
        "Proof of business address and bank account details",
        "Sales invoices and purchase bills for the period",
        "Purchase register or Tally data",
        "Previous GST returns and registration certificate",
        "E-way bill or e-invoice details, if used"
      ],
      "note": "For new registration, the documents differ for proprietors, partnerships and companies."
    },
    "toolSlugs": [
      "gst-calculator",
      "gstr-2b-reconciliation",
      "gst-tds-interest-late-fee-calculator",
      "gstin-pan-validator"
    ],
    "faq": [
      {
        "question": "Who needs to register for GST?",
        "answer": "It depends on your turnover, what you supply (goods or services), and where you operate. Some businesses must register regardless of turnover, such as those making inter-state supplies of certain kinds. Send me your details and I will tell you whether registration is required."
      },
      {
        "question": "How long does GST registration take?",
        "answer": "If documents are in order, the application is usually processed in a few working days, but the department may ask for clarification, which can take longer."
      },
      {
        "question": "What is the difference between GSTR-1 and GSTR-3B?",
        "answer": "GSTR-1 reports your outward sales and is the source of your customers' credit. GSTR-3B is the summary return where you report tax liability, claim input tax credit and pay tax."
      },
      {
        "question": "What happens if I file GST returns late?",
        "answer": "There is a late fee per day and interest on unpaid tax. Our free GST late-fee and interest calculator gives an estimate, and I help clear pending returns."
      },
      {
        "question": "Can you help if my GSTR-2B does not match my purchase books?",
        "answer": "Yes. I reconcile the two, find missing or wrong invoices, and advise on follow-up with suppliers so your credit is protected."
      }
    ]
  },
  {
    "slug": "tds-return-filing",
    "contactService": "TDS Filing & Compliance",
    "name": "TDS",
    "number": "03",
    "seo": {
      "title": "TDS Return Filing & Compliance | Farukh Khan",
      "description": "TDS section and rate checks, on-time challan deposit, quarterly TDS returns and Form 16/16A for businesses across India. Avoid notices and interest.",
      "keywords": [
        "TDS return filing",
        "TDS consultant",
        "TDS compliance",
        "quarterly TDS return",
        "Form 16 Form 16A",
        "TDS rates",
        "TDS section finder",
        "TDS notice",
        "TDS filing"
      ]
    },
    "hero": {
      "heading": {
        "lead": "TDS Deducted Right,",
        "accent": "Filed On Schedule."
      },
      "description": "Correct sections and rates, timely challan deposits and clean quarterly returns for every payee, so notices and penalties stay away.",
      "chips": [
        "Section & Rate",
        "Challan Deposit",
        "Quarterly Returns",
        "Form 16/16A"
      ],
      "stats": [
        {
          "value": "Quarterly",
          "label": "Returns filed"
        },
        {
          "value": "Form 16/16A",
          "label": "Issued to payees"
        },
        {
          "value": "Notice-ready",
          "label": "Records kept"
        }
      ],
      "image": {
        "src": "/images/home/service-tds.png",
        "alt": "TDS return filing and compliance",
        "width": 524,
        "height": 510
      }
    },
    "overview": {
      "heading": {
        "lead": "TDS Compliance",
        "accent": "Without Surprises."
      },
      "paragraphs": [
        "If you pay rent, contractors, professionals or salaries above the limits, you may have to deduct TDS, deposit it on time and file quarterly returns. Mistakes in section, rate or PAN details lead to interest, late fees and notices.",
        "I check the correct section and rate for each payment, track your deposit dates, prepare and file the quarterly returns, and issue Form 16 and Form 16A so the credit reaches your payees."
      ],
      "whoForHeading": "Who this is for",
      "whoFor": [
        "Businesses paying contractors, rent or professional fees",
        "Employers deducting TDS on salaries",
        "Firms that received a TDS default or short-deduction notice",
        "Companies and partnerships with several vendors",
        "Owners who want a monthly TDS routine without errors"
      ]
    },
    "included": {
      "heading": {
        "lead": "What's Included In",
        "accent": "TDS Service."
      },
      "description": "A complete routine from deduction to certificate.",
      "items": [
        {
          "title": "Section & rate check",
          "text": "The right TDS section and rate for each type of payment, including threshold and PAN checks."
        },
        {
          "title": "Timely challan deposit",
          "text": "Due dates tracked and challans prepared so TDS is deposited before the deadline."
        },
        {
          "title": "Quarterly TDS returns",
          "text": "Forms such as 24Q, 26Q and 27Q prepared and filed, with corrections when needed."
        },
        {
          "title": "Form 16 & Form 16A",
          "text": "TDS certificates generated for employees and other payees."
        },
        {
          "title": "Default & notice support",
          "text": "Help with short-deduction or late-filing notices and filing correction statements."
        },
        {
          "title": "Vendor and payee records",
          "text": "PAN verification and payment records kept so deductions are always supported."
        }
      ]
    },
    "documents": {
      "heading": {
        "lead": "Documents To",
        "accent": "Keep Ready."
      },
      "description": "Details needed to prepare each quarter's return.",
      "items": [
        "TAN and TRACES login details",
        "Payment ledgers or Tally data for the quarter",
        "PAN of every vendor, contractor and employee",
        "Challan payment details",
        "Salary sheets, if you deduct TDS on salaries",
        "Previous quarter's returns and any notices"
      ],
      "note": "Rates and thresholds change, so I confirm them for each financial year."
    },
    "toolSlugs": [
      "tds-calculator",
      "tds-rate-finder",
      "gst-tds-interest-late-fee-calculator",
      "compliance-calendar"
    ],
    "faq": [
      {
        "question": "When is TDS due to be deposited?",
        "answer": "In general TDS deducted in a month is deposited by the 7th of the next month, with some different dates for March and for specific cases. I track the dates for you."
      },
      {
        "question": "How often are TDS returns filed?",
        "answer": "Quarterly. Each quarter has its own due date, and different forms apply to salary, non-salary and non-resident payments."
      },
      {
        "question": "What if I deducted TDS but did not deposit it?",
        "answer": "Interest applies and there can be penalties and prosecution risk if it continues. Get in touch quickly so the deposit and return can be corrected."
      },
      {
        "question": "How do I know which TDS section and rate apply?",
        "answer": "It depends on the type of payment, the payee and the amount. Our free TDS rate finder gives a first idea, and I confirm the exact section for your case."
      },
      {
        "question": "Do you issue Form 16 and Form 16A?",
        "answer": "Yes. After the return is processed, certificates are generated from TRACES and sent to you or directly to your payees."
      }
    ]
  },
  {
    "slug": "bookkeeping-services",
    "contactService": "Accounting & Bookkeeping",
    "name": "Bookkeeping",
    "number": "04",
    "seo": {
      "title": "Bookkeeping & Accounting Services | Farukh Khan",
      "description": "Daily voucher entries, bank reconciliation, month-end closing and P&L / balance sheet for businesses across India. Tally and Zoho Books. Accurate books you can trust.",
      "keywords": [
        "bookkeeping services",
        "accounting services",
        "accountant for tax and accounting",
        "Tally bookkeeping",
        "bank reconciliation",
        "month-end closing",
        "profit and loss balance sheet",
        "MIS reporting",
        "outsourced accounting"
      ]
    },
    "hero": {
      "heading": {
        "lead": "Books That Stay",
        "accent": "Accurate, Every Month."
      },
      "description": "Daily entries, bank reconciliation and month-end closing, so your accounts are always ready for tax, audit and decisions.",
      "chips": [
        "Daily Entries",
        "Bank Reconciliation",
        "Month-End Close",
        "P&L & Balance Sheet"
      ],
      "stats": [
        {
          "value": "Monthly",
          "label": "Books closed"
        },
        {
          "value": "Tally & Zoho",
          "label": "Software used"
        },
        {
          "value": "Reconciled",
          "label": "To the bank"
        }
      ],
      "image": {
        "src": "/images/home/service-bookkeeping.jpg",
        "alt": "Bookkeeping and bank reconciliation on a laptop spreadsheet",
        "width": 524,
        "height": 510
      }
    },
    "overview": {
      "heading": {
        "lead": "Bookkeeping You Can",
        "accent": "Rely On."
      },
      "paragraphs": [
        "Good books answer three questions at any time: how much did we earn, how much do we owe, and what is left. When entries are late or the bank does not reconcile, tax filing and decisions suffer.",
        "I record your transactions regularly, reconcile every bank account, close each month and prepare your profit and loss account and balance sheet, so you always know where the business stands."
      ],
      "whoForHeading": "Who this is for",
      "whoFor": [
        "Small and growing businesses without an in-house accountant",
        "Traders and shops with daily sales and purchase entries",
        "Professionals and firms that want clean books for tax and audit",
        "Owners whose books are behind and need catching up",
        "Businesses moving from Excel to Tally or Zoho Books"
      ]
    },
    "included": {
      "heading": {
        "lead": "What's Included In",
        "accent": "Bookkeeping Service."
      },
      "description": "A steady routine from the first voucher to the final report.",
      "items": [
        {
          "title": "Daily voucher entries",
          "text": "Sales, purchases, receipts and payments recorded in Tally, Zoho Books or your software."
        },
        {
          "title": "Bank reconciliation",
          "text": "Every bank and card account matched to your books, with differences explained."
        },
        {
          "title": "Month-end closing",
          "text": "Accruals, adjustments and checks completed so each month is closed and locked."
        },
        {
          "title": "Profit & loss and balance sheet",
          "text": "Clear financial statements you can read, share with the bank or use for tax."
        },
        {
          "title": "MIS reports",
          "text": "Simple monthly reports on sales, expenses, receivables and cash position."
        },
        {
          "title": "Clean-up of old books",
          "text": "Pending entries and errors in earlier months corrected so you start from a clean base."
        }
      ]
    },
    "documents": {
      "heading": {
        "lead": "Documents To",
        "accent": "Keep Ready."
      },
      "description": "What I need to keep your books current.",
      "items": [
        "Bank statements for all accounts",
        "Sales and purchase invoices or bills",
        "Expense bills and petty-cash details",
        "Existing Tally or Excel data",
        "Loan statements and asset purchase details",
        "Opening balances from the previous year"
      ],
      "note": "Tools such as our free bank-statement cleaner can speed up the first import."
    },
    "toolSlugs": [
      "bank-statement-cleaner",
      "excel-to-tally",
      "excel-toolkit",
      "invoice-generator"
    ],
    "faq": [
      {
        "question": "Which accounting software do you work in?",
        "answer": "I work in Tally and Zoho Books, and can also work from Excel records and move them into software."
      },
      {
        "question": "How often are my books updated?",
        "answer": "Depending on your volume, entries are made daily, weekly or monthly, with a monthly closing and reports."
      },
      {
        "question": "Can you catch up books that are several months behind?",
        "answer": "Yes. We start with a review of what is pending, clean up earlier entries and reconcile the bank, then move to a regular routine."
      },
      {
        "question": "Will I get financial statements?",
        "answer": "Yes. You receive a profit and loss account and balance sheet, and simple monthly reports if you want them."
      },
      {
        "question": "Is my financial data kept confidential?",
        "answer": "Yes. Your records are used only for your accounts and shared only with people you approve, such as your auditor or bank."
      }
    ]
  },
  {
    "slug": "accounts-payable-services",
    "contactService": "Accounting & Bookkeeping",
    "name": "Accounts Payable",
    "number": "05",
    "seo": {
      "title": "Accounts Payable Services | Farukh Khan",
      "description": "Vendor bill processing, payment runs, TDS on payments and vendor ledger reconciliation for businesses across India. Pay on time, keep suppliers happy.",
      "keywords": [
        "accounts payable services",
        "vendor bill processing",
        "vendor reconciliation",
        "payment runs",
        "TDS on vendor payments",
        "outsourced accounts payable",
        "accountant for tax and accounting",
        "creditors management"
      ]
    },
    "hero": {
      "heading": {
        "lead": "Pay Vendors Correctly,",
        "accent": "On Time, Every Time."
      },
      "description": "Bill processing, payment runs and TDS on payments handled neatly, with every vendor ledger agreeing with your books.",
      "chips": [
        "Bill Processing",
        "Payment Runs",
        "TDS on Payments",
        "Vendor Ledgers"
      ],
      "stats": [
        {
          "value": "Bills",
          "label": "Checked before payment"
        },
        {
          "value": "TDS",
          "label": "Handled on payments"
        },
        {
          "value": "Matched",
          "label": "Vendor ledgers"
        }
      ],
      "image": {
        "src": "/images/home/service-accounts-payable.jpg",
        "alt": "Accounts payable: vendor invoices and payment runs",
        "width": 524,
        "height": 510
      }
    },
    "overview": {
      "heading": {
        "lead": "Accounts Payable",
        "accent": "Under Control."
      },
      "paragraphs": [
        "Late or wrong payments strain supplier relationships, and missed TDS on a vendor payment becomes your liability. Without a routine, bills get lost and balances stop matching.",
        "I process vendor bills, check them against orders and tax rules, prepare payment runs, deduct TDS where required and reconcile each vendor ledger, so you always know what you owe and when."
      ],
      "whoForHeading": "Who this is for",
      "whoFor": [
        "Businesses with many vendors and monthly bills",
        "Owners tired of chasing invoices and payment dates",
        "Firms that pay contractors and professionals subject to TDS",
        "Companies that need vendor reconciliations for audit",
        "Teams without a dedicated accounts payable person"
      ]
    },
    "included": {
      "heading": {
        "lead": "What's Included In",
        "accent": "Accounts Payable Service."
      },
      "description": "A tidy cycle from invoice to payment.",
      "items": [
        {
          "title": "Vendor bill processing",
          "text": "Bills recorded, checked for GST and amounts, and approved before payment."
        },
        {
          "title": "Payment runs",
          "text": "Payment schedules prepared by due date, so you pay on time and manage cash flow."
        },
        {
          "title": "TDS on payments",
          "text": "TDS deducted at the correct rate on eligible payments, with deposit details noted."
        },
        {
          "title": "Vendor ledger reconciliation",
          "text": "Your ledgers compared with supplier statements, with differences followed up."
        },
        {
          "title": "Ageing reports",
          "text": "A clear view of what is due, overdue and coming up, by vendor."
        },
        {
          "title": "GST credit checks",
          "text": "Vendor invoices checked against GSTR-2B so input credit is claimed safely."
        }
      ]
    },
    "documents": {
      "heading": {
        "lead": "Documents To",
        "accent": "Keep Ready."
      },
      "description": "What I need to manage your payables.",
      "items": [
        "Vendor bills and purchase orders",
        "Vendor list with PAN and GSTIN",
        "Bank payment details and statements",
        "Agreed credit terms with suppliers",
        "Existing creditor ledger or Tally data",
        "Supplier statements for reconciliation"
      ],
      "note": "Credit terms and approval steps are set up with you at the start."
    },
    "toolSlugs": [
      "gstr-2b-reconciliation",
      "tds-calculator",
      "excel-to-tally",
      "gstin-pan-validator"
    ],
    "faq": [
      {
        "question": "Can you manage vendor payments on my behalf?",
        "answer": "I prepare the payment runs and records. The actual payments are released by you or your authorised person from your bank, so you keep control."
      },
      {
        "question": "How do you avoid duplicate or wrong payments?",
        "answer": "Each bill is checked against orders, GST details and previous entries before it is approved for payment."
      },
      {
        "question": "Do you handle TDS on vendor payments?",
        "answer": "Yes. I check whether TDS applies, deduct it at the right rate, and include it in your deposits and quarterly returns."
      },
      {
        "question": "What is vendor reconciliation?",
        "answer": "It means comparing your ledger for a supplier with the supplier's statement to find missing bills or payments, so both sides agree."
      },
      {
        "question": "Can this be combined with bookkeeping?",
        "answer": "Yes. Many clients use accounts payable as part of a full bookkeeping routine."
      }
    ]
  },
  {
    "slug": "accounts-receivable-services",
    "contactService": "Accounting & Bookkeeping",
    "name": "Accounts Receivable",
    "number": "06",
    "seo": {
      "title": "Accounts Receivable Services | Farukh Khan",
      "description": "Invoicing, collection follow-ups, ageing reports and customer reconciliation for businesses across India. Get paid faster and see who owes what.",
      "keywords": [
        "accounts receivable services",
        "invoicing services",
        "collection follow-up",
        "debtors ageing report",
        "customer reconciliation",
        "outsourced accounts receivable",
        "accountant for tax and accounting",
        "payment follow-up"
      ]
    },
    "hero": {
      "heading": {
        "lead": "Invoice Promptly,",
        "accent": "Collect Without Awkwardness."
      },
      "description": "Timely invoices, polite follow-ups and clear ageing reports, so you know who owes what and money arrives sooner.",
      "chips": [
        "Invoicing",
        "Follow-ups",
        "Ageing Reports",
        "Reconciliation"
      ],
      "stats": [
        {
          "value": "Invoices",
          "label": "Raised on time"
        },
        {
          "value": "Ageing",
          "label": "Reports every month"
        },
        {
          "value": "Polite",
          "label": "Collection follow-ups"
        }
      ],
      "image": {
        "src": "/images/home/service-accounts-receivable.jpg",
        "alt": "Accounts receivable: invoicing and collection follow-ups",
        "width": 524,
        "height": 510
      }
    },
    "overview": {
      "heading": {
        "lead": "Get Paid,",
        "accent": "Stay Organised."
      },
      "paragraphs": [
        "Money that is due but not collected is a loan you did not intend to give. Late invoices, no follow-up and unclear balances slow your cash flow.",
        "I prepare invoices, track receipts, follow up with customers politely and share ageing reports, so you see exactly who owes what and for how long, and can act early."
      ],
      "whoForHeading": "Who this is for",
      "whoFor": [
        "Businesses that sell on credit",
        "Service firms with recurring invoices",
        "Owners who dislike chasing payments",
        "Companies with disputed or unreconciled customer balances",
        "Teams that need receivable reports for lenders or audit"
      ]
    },
    "included": {
      "heading": {
        "lead": "What's Included In",
        "accent": "Accounts Receivable Service."
      },
      "description": "From invoice to cash, with a clear view throughout.",
      "items": [
        {
          "title": "Invoicing",
          "text": "GST-correct invoices prepared on time, including e-invoices where they apply."
        },
        {
          "title": "Collection follow-ups",
          "text": "Friendly reminders by call, email or message, with a record of each promise to pay."
        },
        {
          "title": "Receipt matching",
          "text": "Bank receipts matched to invoices so balances are always current."
        },
        {
          "title": "Ageing reports",
          "text": "Customer balances grouped by how long they have been due, shared every month."
        },
        {
          "title": "Customer reconciliation",
          "text": "Statements agreed with customers to settle differences before they grow."
        },
        {
          "title": "Credit-control suggestions",
          "text": "Practical advice on credit limits and terms based on how customers actually pay."
        }
      ]
    },
    "documents": {
      "heading": {
        "lead": "Documents To",
        "accent": "Keep Ready."
      },
      "description": "What I need to manage your receivables.",
      "items": [
        "Sales orders, agreements and rate lists",
        "Existing invoices and customer ledger",
        "Customer contact and GSTIN details",
        "Bank statements showing receipts",
        "Agreed credit terms with customers",
        "Details of disputed or overdue balances"
      ],
      "note": "How follow-ups are done is agreed with you, so your customer relationships are respected."
    },
    "toolSlugs": [
      "invoice-generator",
      "gst-calculator",
      "excel-toolkit",
      "bank-statement-cleaner"
    ],
    "faq": [
      {
        "question": "Will you contact my customers directly?",
        "answer": "Only in the way you approve. Many owners prefer reminders sent in their business name, with a polite tone and your agreement on the wording."
      },
      {
        "question": "What is an ageing report?",
        "answer": "It lists what each customer owes, grouped by how long the amount has been due, such as 0–30 days or 31–60 days, so overdue amounts stand out."
      },
      {
        "question": "Can you generate GST invoices for me?",
        "answer": "Yes. Invoices are prepared with the correct GST details, and our free invoice generator can help for simple cases."
      },
      {
        "question": "How do you handle customers who dispute an invoice?",
        "answer": "I reconcile the customer's statement with yours, find the cause of the difference and help resolve it with the right paperwork."
      },
      {
        "question": "Can this be part of monthly bookkeeping?",
        "answer": "Yes. It fits naturally alongside bookkeeping, with receivables reviewed at every month end."
      }
    ]
  }
];

/** Small fixed texts, written per service so each page can change them in Sanity. */
export const defaultServiceLabels = (name: string): ServicePageData["labels"] => ({
  breadcrumbServices: "Services",
  heroBadge: "Service · Across India",
  ctaLabel: "Get help with this",
  whatsappLabel: "Chat on WhatsApp",
  toolsHeading: "Free tools that help",
  toolsText: "Quick, no-login calculators from this site.",
  faqHeading: { lead: `${name} Questions,`, accent: "Answered." },
  faqDescription: `Common questions about ${name.toLowerCase()} services.`,
  faqLinkLabel: "Ask your own question",
  otherHeading: { lead: "Explore Other", accent: "Services." },
  learnMoreLabel: "Learn more",
});

export const servicePages: ServicePageData[] = baseServices.map((s) => ({ ...s, labels: defaultServiceLabels(s.name) }));

export const getServiceBySlug = (slug: string) => servicePages.find((s) => s.slug === slug);
