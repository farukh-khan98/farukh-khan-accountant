import type { ContactPageData } from "@/types/contact";

/**
 * Default Contact-page content (the contact section that used to sit on every page, now its own page).
 * Used as the fallback when Sanity has no document yet.
 */
const decor = (src: string, width: number, height: number) => ({ src, alt: "", width, height });

export const contactData: ContactPageData = {
  thankYou: {
    heading: { lead: "Thanks for", accent: "Submitting" },
    description:
      "Your inquiry has been submitted. We’ll review the details and contact you at the email address you provided to discuss the next steps.",
    buttonLabel: "Back To Homepage",
  },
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
      { type: "email", label: "Email", value: "farukh.innovaft@gmail.com", href: "mailto:farukh.innovaft@gmail.com" },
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
      phoneLabel: "Phone Number",
      serviceLabel: "What Service Do You Need?",
      servicePlaceholder: "Select a Service",
      messageLabel: "Message",
      submitLabel: "Send Message",
      sendingLabel: "Sending…",
      successMessage: "Thanks! I'll reply within one working day.",
      errorMessage: "Something went wrong. Please try again.",
      invalidMessage: "Please fix the highlighted fields.",
      namePlaceholder: "Your full name",
      emailPlaceholder: "you@example.com",
      phonePlaceholder: "+91 98765 43210",
      messagePlaceholder: "Tell me a little about what you need help with.",
      nameError: "Please enter your name.",
      emailError: "Please enter a valid email.",
      phoneError: "Please enter a valid phone number.",
      serviceError: "Please choose a service.",
      messageError: "Please write a short message.",
    },
    help: {
      heading: { lead: "We’re Here", accent: "To Help!" },
      cards: [
        { image: decor("/images/contact/help-email.png", 340, 268), label: "Email", value: "farukh.innovaft@gmail.com", href: "mailto:farukh.innovaft@gmail.com" },
        {
          image: decor("/images/contact/help-whatsapp.png", 348, 260),
          label: "WhatsApp",
          value: "If you have any questions regarding our Product, Connect on WhatsApp Chat.",
          href: "https://wa.me/917876408306",
        },
        { image: decor("/images/contact/help-location.png", 222, 256), label: "Location", value: "Hisar, Haryana" },
        { image: decor("/images/contact/help-phone.png", 192, 192), label: "Phone Number", value: "+91 78764 08306", href: "tel:+917876408306" },
      ],
    },
  },
};
