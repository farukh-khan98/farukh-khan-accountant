"use client";

import { useActionState } from "react";
import { subscribeNewsletter, type NewsletterState } from "@/app/actions/newsletter";
import type { InsightsPageData } from "@/types/insights";

const initial: NewsletterState = { status: "idle" };

/** Figma: blue card, "Subscribe Our Newsletter", a white pill with the email box and a blue Subscribe button inside it. */
export default function NewsletterBox({ copy }: { copy: InsightsPageData["detail"]["newsletter"] }) {
  const [state, action, pending] = useActionState(subscribeNewsletter, initial);
  const message = state.status === "success" ? copy.successMessage : state.status === "invalid" ? copy.invalidMessage : state.status === "error" ? copy.errorMessage : "";
  return (
    <form action={action} noValidate className="relative rounded-[20px] bg-white/70 p-1 shadow-[0_23px_26.3px_#0E3EB530]">
      <div className="rounded-2xl bg-[linear-gradient(180deg,#1256ff_0%,#0088ff_100%)] px-[26px] pt-[22px] pb-[24px] text-white">
        <p className="font-heading text-center text-[24px] leading-[30px] font-bold tracking-[-0.01em]">{copy.title}</p>
        {/* bots fill this hidden field, people never see it */}
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />
        <div className="mt-4 flex items-center rounded-full border-[3px] border-[#e1ebff] bg-white py-[2px] pr-[2px] pl-1">
          <input
            type="email"
            name="email"
            autoComplete="email"
            required
            aria-label={copy.placeholder}
            placeholder={copy.placeholder}
            className="h-[34px] min-w-0 flex-1 rounded-full bg-transparent px-3 text-[14px] text-ink-black outline-none placeholder:text-[#8a8a8a]"
          />
          <button
            type="submit"
            disabled={pending}
            className="h-[37px] shrink-0 rounded-full bg-[#1256ff] px-5 text-[17px] leading-6 font-medium text-white shadow-[0_8px_17.5px_#2F45D040] transition-opacity hover:opacity-90 disabled:opacity-70"
          >
            {pending ? copy.sendingLabel : copy.button}
          </button>
        </div>
        <p role="status" aria-live="polite" className="mt-2 min-h-5 text-center text-[14px] leading-5 text-white">
          {message}
        </p>
      </div>
    </form>
  );
}
