import { WHATSAPP_URL, withWhatsAppMessage } from "@/lib/whatsapp";

/** Floating WhatsApp chat button, fixed bottom-right on every page (Figma: 60px, 24px from the right, 16px from the bottom). */
export default function WhatsAppButton() {
  return (
    <a
      href={withWhatsAppMessage(WHATSAPP_URL)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className="fixed right-6 bottom-4 z-50 grid size-12 place-items-center rounded-full bg-[linear-gradient(180deg,#2DEB6B,#0BC447)] text-white shadow-[0px_9px_18.9px_0px_#03B83D54] transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0BC447] motion-reduce:transition-none lg:size-[60px]"
    >
      <svg viewBox="0 0 24 24" aria-hidden className="size-7 lg:size-9" fill="currentColor">
        <path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.9L2 22l5.25-1.38A9.9 9.9 0 1 0 12.04 2Zm0 18.1c-1.5 0-2.97-.4-4.25-1.17l-.3-.18-3.12.82.83-3.04-.2-.31a8.1 8.1 0 1 1 7.04 3.88Zm4.44-6.07c-.24-.12-1.44-.71-1.66-.79-.22-.08-.38-.12-.55.12-.16.24-.63.79-.77.95-.14.16-.28.18-.52.06-.24-.12-1.02-.38-1.94-1.2-.72-.64-1.2-1.43-1.34-1.67-.14-.24-.02-.37.1-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.55-1.32-.75-1.8-.2-.47-.4-.41-.55-.42h-.47c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.69 2.58 4.1 3.62.57.25 1.02.4 1.37.5.58.18 1.1.16 1.51.1.46-.07 1.44-.59 1.64-1.16.2-.57.2-1.06.14-1.16-.06-.1-.22-.16-.46-.28Z" />
      </svg>
    </a>
  );
}
