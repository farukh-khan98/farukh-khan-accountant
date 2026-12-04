import type { ContactPageData } from "@/types/contact";

/**
 * Default Contact-page content (the contact section that used to sit on every page, now its own page).
 * Used as the fallback when Sanity has no document yet.
 */
const decor = (src: string, width: number, height: number) => ({ src, alt: "", width, height });

export const contactData: ContactPageData = {
  seo: {
    title: "Contact Farukh Khan | Accountant in Hisar, Haryana",
    description:
      "Send a message to Farukh Khan for GST, income tax (ITR), TDS, bookkeeping or accounting help. Based in Hisar, Haryana; replies within one working day.",
  },
  contact: {
    bgImage: decor("/images/home/contact-bg.png", 1125, 566),
    heading: { lead: "Let's Talk", accent: "Numbers." },
    description: "For roles, collaborations or finance questions, send a message. I reply within one working day.",
    details: [
      { type: "email", label: "Email", value: "hello@farukhkhan.com", href: "mailto:hello@farukhkhan.com" },
      { type: "linkedin", label: "LinkedIn", value: "linkedin.com/in/farukhkhan", href: "https://linkedin.com/in/farukhkhan" },
      { type: "location", label: "Location", value: "Hisar, Haryana" },
    ],
    serviceOptions: [
      "Income Tax Return (ITR) Filing",
      "GST Registration & Filing",
      "Accounting & Bookkeeping",
      "TDS Filing & Compliance",
      "Tax Planning & Consultation",
      "Financial Statements & Reporting",
      "Business Registration & Compliance",
      "Everything",
      "Other Inquiry",
    ],
    form: {
      nameLabel: "Full Name",
      emailLabel: "Email",
      serviceLabel: "What Service Do You Need?",
      servicePlaceholder: "Select a Service",
      messageLabel: "Message",
      submitLabel: "Send Message",
      sendingLabel: "Sending…",
      successMessage: "Thanks! I'll reply within one working day.",
      errorMessage: "Something went wrong. Please try again.",
      invalidMessage: "Please fix the highlighted fields.",
      nameError: "Please enter your name.",
      emailError: "Please enter a valid email.",
      serviceError: "Please choose a service.",
      messageError: "Please write a short message.",
    },
  },
};
