"use client";

import { useActionState } from "react";
import { submitContact, type ContactState } from "@/app/actions/contact";
import Button from "@/components/common/Button";
import { cn } from "@/components/common/helper";
import type { ContactFormCopy } from "@/types/home";
import ServiceSelect from "./ServiceSelect";

const initial: ContactState = { status: "idle" };

const field =
  "w-full rounded-2xl border border-[#e6e6e6] bg-white px-4 text-[16px] leading-6 text-ink-black outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20";

function Field({ label, error, children, htmlFor }: { label: string; error?: string; children: React.ReactNode; htmlFor: string }) {
  return (
    <div className="flex flex-col gap-2.5">
      <label htmlFor={htmlFor} className="text-[16px] leading-6 text-ink-black">
        {label}
      </label>
      {children}
      {error ? <p role="alert" className="-mt-1 text-sm text-[#f83434]">{error}</p> : null}
    </div>
  );
}

/** Figma form card: 627x610, r24, 28px padding, 10px gaps, 55px inputs, full-width pill submit. */
export default function ContactForm({ serviceOptions, copy }: { serviceOptions: string[]; copy: ContactFormCopy }) {
  const [state, action, pending] = useActionState(submitContact, initial);

  return (
    <form
      action={action}
      noValidate
      className="flex flex-col gap-[10px] rounded-3xl border border-[#e6e6e6] bg-white p-5 shadow-[0_24px_50px_-20px_rgb(15_23_42/0.18)] sm:p-7"
    >
      <Field label={copy.nameLabel} htmlFor="name" error={state.errors?.name ? copy.nameError : undefined}>
        <input id="name" name="name" autoComplete="name" className={cn(field, "h-[55px]")} />
      </Field>
      <Field label={copy.emailLabel} htmlFor="email" error={state.errors?.email ? copy.emailError : undefined}>
        <input id="email" name="email" type="email" autoComplete="email" className={cn(field, "h-[55px]")} />
      </Field>
      <Field label={copy.serviceLabel} htmlFor="service" error={state.errors?.service ? copy.serviceError : undefined}>
        <ServiceSelect id="service" name="service" options={serviceOptions} placeholder={copy.servicePlaceholder} invalid={Boolean(state.errors?.service)} />
      </Field>
      <Field label={copy.messageLabel} htmlFor="message" error={state.errors?.message ? copy.messageError : undefined}>
        <textarea id="message" name="message" rows={5} className={cn(field, "min-h-[163px] resize-none py-3")} />
      </Field>

      <Button type="submit" disabled={pending} className="mt-[22px] w-full" aria-live="polite">
        {pending ? copy.sendingLabel : copy.submitLabel}
      </Button>
      {state.status !== "idle" ? (
        <p role="status" className={cn("text-center text-[15px]", state.status === "success" ? "text-[#00864a]" : "text-[#f83434]")}>
          {state.status === "success" ? copy.successMessage : state.status === "invalid" ? copy.invalidMessage : copy.errorMessage}
        </p>
      ) : null}
    </form>
  );
}
