import type { AboutPageData } from "@/types/about";

/**
 * Default About-page content (mirrors the Figma copy).
 * Used as the fallback when Sanity is not configured / has no document yet,
 * and as the seed source for `npm run seed:about`.
 */
const decor = (src: string, width: number, height: number) => ({ src, alt: "", width, height });

export const aboutData: AboutPageData = {
  seo: {
    title: "About Farukh Khan — Accountant & Finance Lead in Hisar",
    description:
      "Meet Farukh Khan, an accounting professional in Hisar, Haryana. 8+ years of bookkeeping, GST, income tax and TDS compliance, explained with clarity and handled with care.",
  },

  hero: {
    texture: decor("/images/about/hero-texture.jpg", 1600, 926),
    rays: decor("/images/home/hero-bg.png", 1126, 567),
    heading: { lead: "A Clearer Perspective", accent: "on Finance." },
    description:
      "I'm Farukh Khan, an accounting professional helping individuals and businesses simplify accounting, taxation, and compliance with clarity and confidence. Is this conversation helpful so far?",
    cta: { label: "Get In Touch", href: "#contact" },
    portrait: { src: "/images/about/portrait.png", alt: "Farukh Khan, accountant in Hisar, Haryana, smiling with arms crossed", width: 1100, height: 1467 },
    arrow: decor("/images/about/arrow-hero.svg", 58, 17),
    experience: { label: "Experience", value: "8+ Years", text: "In accounting & compliance" },
    current: { label: "Currently", title: "Head of Finance", text: "Innovaft · Software company · since 2021" },
  },

  ticker: {
    items: ["Income Tax e-filing", "Zoho Books", "GST Portal", "MS Excel (Advanced)"],
    star: decor("/images/about/star.svg", 48, 48),
  },

  story: {
    heading: { lead: "More Than Numbers. It's About", accent: "Understanding Your Business." },
    quote:
      "I believe accounting should do more than keep your records in order. It should help you understand where your business stands and what comes next.",
    body:
      "My approach combines attention to detail, practical financial knowledge, and clear communication to make everyday accounting easier. From maintaining accurate books to managing tax responsibilities, I focus on delivering solutions that make a real difference.",
    whyLabel: "the why",
    howLabel: "the how",
    whyArrow: decor("/images/about/arrow-why.svg", 46, 22),
    howArrow: decor("/images/about/arrow-how.svg", 46, 22),
    signature: "Farukh Khan",
    role: "Accounting professional · Hisar, Haryana",
    photo: { src: "/images/about/story.jpg", alt: "Farukh Khan reviewing accounts on his laptop at the office", width: 900, height: 1350 },
  },

  learning: {
    heading: { lead: "Learning, Growing, And\nGetting", accent: "Every Detail Right." },
    description:
      "My hands-on experience in finance, taxation, and accounting has shaped my practical approach to solving financial challenges.",
    cards: [
      {
        title: "Building The Foundation",
        text: "Developing a strong understanding of accounting principles, bookkeeping, and financial documentation.",
        image: { src: "/images/about/learn-1.jpg", alt: "Accountant reviewing financial documents beside a laptop", width: 800, height: 450 },
        imagePosition: "top",
      },
      {
        title: "Turning Knowledge Into Experience",
        text: "Applying accounting knowledge to practical work involving taxation, reconciliation, and compliance.",
        image: { src: "/images/about/learn-2.jpg", alt: "Professional in a suit with a digital approval checkmark above his hand", width: 800, height: 534 },
        imagePosition: "bottom",
      },
      {
        title: "Focused On What Matters",
        text: "Helping businesses maintain financial accuracy, meet deadlines, and work with greater confidence.",
        image: { src: "/images/about/learn-3.jpg", alt: "Colleague planning goals on a whiteboard", width: 800, height: 533 },
        imagePosition: "top",
      },
    ],
  },

  expertise: {
    image: { src: "/images/about/expertise.jpg", alt: "Hands reviewing financial charts and reports on a desk with a phone", width: 1100, height: 1650 },
    heading: { lead: "The Right Expertise For", accent: "Every Financial Detail." },
    description:
      "I bring together essential accounting services and a detail-oriented approach to help keep your finances organized and compliant.",
    items: [
      { number: "01", title: "Accounting & Bookkeeping", text: "Keeping financial records accurate, organized, and up to date." },
      { number: "02", title: "GST & Taxation", text: "Supporting GST returns, income tax filings, and tax-related requirements." },
      { number: "03", title: "TDS & Compliance", text: "Managing deductions, filings, and important compliance deadlines." },
      { number: "04", title: "Financial Reporting", text: "Turning financial records into clear, understandable reports." },
    ],
  },

  process: {
    rays: decor("/images/home/hero-bg.png", 1126, 567),
    heading: { lead: "Simple Processes. Thoughtful\nSolutions.", accent: "Reliable Results." },
    description:
      "Good financial management begins with understanding your needs. I follow a straightforward approach that keeps everything clear, organized, and on track.",
    triangle: decor("/images/about/triangle.svg", 534, 428),
    steps: [
      {
        number: "01",
        title: "Understand Your Needs",
        text: "Start by understanding your financial requirements, priorities, and challenges.",
        icon: decor("/images/about/icon-needs.svg", 60, 61),
      },
      {
        number: "02",
        title: "Organize & Simplify",
        text: "Bring structure to your records, processes, and compliance responsibilities.",
        icon: decor("/images/about/icon-organize.svg", 62, 61),
      },
      {
        number: "03",
        title: "Deliver With Accuracy",
        text: "Focus on careful execution, clear reporting, and timely completion.",
        icon: decor("/images/about/icon-deliver.svg", 60, 61),
      },
    ],
  },

  trust: {
    heading: { lead: "Built On Trust.", accent: "Guided By Precision." },
    description:
      "I believe lasting professional relationships are built through consistent work, honest communication, and genuine attention to every detail.",
    values: [
      { title: "Precision", text: "Getting the details right, every time." },
      { title: "Integrity", text: "Honest, transparent financial support." },
      { title: "Reliability", text: "Consistent work and respect for deadlines." },
      { title: "Clarity", text: "Making complex financial matters easier to understand." },
    ],
    learn: {
      logo: { src: "/images/about/innovaft-logo.png", alt: "Innovaft: learn skills that build your future", width: 560, height: 162 },
      eyebrow: "Want to learn Coding & Digital Skills?",
      heading: { lead: "Ready to Learn,", accent: "Earn & Grow?" },
      text:
        "Whether you're a student or a working professional, build practical skills in coding, design, AI automation and more at Innovaft. Book a free demo, meet our mentors and find the right course for your career.",
      cta: { label: "Book Your Free Demo", href: "https://learn.innovaft.com" },
      link: { label: "learn.innovaft.com", href: "https://learn.innovaft.com" },
    },
  },

  faq: {
    heading: { lead: "Questions People", accent: "Ask Me." },
    badge: {
      avatar: { src: "/images/about/faq-avatar.png", alt: "Farukh Khan", width: 160, height: 213 },
      text: "Still curious?",
      linkLabel: "Just ask.",
      href: "#contact",
    },
    items: [
      {
        question: "Do you work only with businesses in Haryana?",
        answer: "No. Most of my work is done online, so I work with individuals and businesses across India.",
      },
      {
        question: "Can you handle my GST and Income Tax together?",
        answer:
          "Yes. I look after GST registration and returns along with income tax filing, so your records, invoices and returns always match.",
      },
      {
        question: "I received a tax notice. Can you help?",
        answer:
          "Yes. Send me the notice and the related documents. I will explain what it means, prepare the reply and help you meet the deadline.",
      },
      {
        question: "Do you offer monthly bookkeeping?",
        answer:
          "Yes. I maintain your books every month: entries, reconciliations and a clear report, so you always know where your business stands.",
      },
    ],
  },
};
