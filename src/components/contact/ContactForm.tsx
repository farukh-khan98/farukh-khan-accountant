"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { submitContact, type ContactState } from "@/app/actions/contact";
import Button from "@/components/common/Button";
import { cn } from "@/components/common/helper";
import Toast from "@/components/common/Toast";
import type { ContactFormCopy } from "@/types/home";
import { LIMITS, phoneText, validateContact, type ContactErrors } from "@/lib/contactValidation";
import ServiceSelect from "./ServiceSelect";

const initial: ContactState = { status: "idle" };

const field =
  "w-full rounded-[20px] border border-[#e6e6e6] bg-white px-4 text-[16px] leading-6 text-ink-black outline-none transition placeholder:text-[#8a8d96] focus:border-brand focus:ring-2 focus:ring-brand/20";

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
  const [closed, setClosed] = useState<number | undefined>();
  const [values, setValues] = useState({ name: "", email: "", phone: "", service: "", message: "" });
  const [local, setLocal] = useState<ContactErrors>({});
  // Service pages link here with ?service=<option>; pick it once on arrival (read in the browser so the page stays prerendered).
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("service");
    if (wanted && serviceOptions.includes(wanted)) queueMicrotask(() => setValues((o) => (o.service ? o : { ...o, service: wanted })));
  }, [serviceOptions]);
  const [localStamp, setLocalStamp] = useState<number | undefined>();
  const set = (k: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const v = k === "phone" ? phoneText(e.target.value) : e.target.value;
    setValues((o) => ({ ...o, [k]: v }));
    setLocal((o) => (o[k] ? { ...o, [k]: undefined } : o)); // clear a field's error as soon as it is edited
  };
  // errors found in the browser come first; otherwise the server's answer
  const hasLocal = Object.values(local).some(Boolean);
  const errors: ContactErrors = hasLocal ? local : state.errors ?? {};
  const check = (k: keyof typeof values) => () => setLocal((o) => ({ ...o, [k]: validateContact(values)[k] }));
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    const found = validateContact(values);
    if (Object.keys(found).length) {
      e.preventDefault();
      setLocal(found);
      setLocalStamp(Date.now());
    }
  };
  // a successful send opens the thank you page; the ref stops it opening again when someone comes back to the form
  const router = useRouter();
  const thanked = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (state.status !== "success" || state.stamp === thanked.current) return;
    thanked.current = state.stamp;
    router.push("/contact/thank-you");
  }, [state, router]);
  // a successful send clears the form
  const [doneStamp, setDoneStamp] = useState<number | undefined>();
  if (state.status === "success" && state.stamp !== doneStamp) {
    setDoneStamp(state.stamp);
    setValues({ name: "", email: "", phone: "", service: "", message: "" });
    setLocal({});
  }
  // each submit returns a new stamp: a problem shows as a toast that hides itself after 3s
  const browserToast = localStamp !== undefined && localStamp !== closed && hasLocal;
  const toast = browserToast ? ({ status: "invalid", stamp: localStamp } as ContactState) : state.status !== "idle" && state.status !== "success" && state.stamp !== closed ? state : null;

  return (
    <form
      action={action}
      onSubmit={onSubmit}
      noValidate
      className="relative flex flex-col gap-[10px] rounded-[28px] border border-[#eceff5] bg-white p-5 shadow-[0_28px_60px_-24px_rgb(15_23_42/0.22)] sm:p-8"
    >
      {/* bots fill this hidden field, people never see it */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />
      <Field label={copy.nameLabel} htmlFor="name" error={errors.name ? copy.nameError : undefined}>
        <input id="name" name="name" required autoComplete="name" value={values.name} onChange={set("name")} onBlur={check("name")} maxLength={LIMITS.nameMax} aria-invalid={Boolean(errors.name)} placeholder={copy.namePlaceholder} className={cn(field, "h-[55px]")} />
      </Field>
      <div className="grid gap-[10px] sm:grid-cols-2 sm:gap-x-[26px]">
        <Field label={copy.emailLabel} htmlFor="email" error={errors.email ? copy.emailError : undefined}>
          <input id="email" name="email" type="email" required autoComplete="email" value={values.email} onChange={set("email")} onBlur={check("email")} maxLength={LIMITS.emailMax} aria-invalid={Boolean(errors.email)} placeholder={copy.emailPlaceholder} className={cn(field, "h-[55px]")} />
        </Field>
        <Field label={copy.phoneLabel} htmlFor="phone" error={errors.phone ? copy.phoneError : undefined}>
          <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" value={values.phone} onChange={set("phone")} onBlur={check("phone")} maxLength={LIMITS.phoneTextMax} aria-invalid={Boolean(errors.phone)} placeholder={copy.phonePlaceholder} className={cn(field, "h-[55px]")} />
        </Field>
      </div>
      <Field label={copy.serviceLabel} htmlFor="service" error={errors.service ? copy.serviceError : undefined}>
        <ServiceSelect id="service" name="service" options={serviceOptions} placeholder={copy.servicePlaceholder} invalid={Boolean(errors.service)} value={values.service} onChange={(v) => { setValues((o) => ({ ...o, service: v })); setLocal((o) => (o.service ? { ...o, service: undefined } : o)); }} />
      </Field>
      <Field label={copy.messageLabel} htmlFor="message" error={errors.message ? copy.messageError : undefined}>
        <textarea id="message" name="message" required rows={4} value={values.message} onChange={set("message")} onBlur={check("message")} maxLength={LIMITS.messageMax} aria-invalid={Boolean(errors.message)} placeholder={copy.messagePlaceholder} className={cn(field, "min-h-[128px] resize-none py-4")} />
      </Field>

      <Button type="submit" disabled={pending} className="mt-[27px] w-full" aria-live="polite">
        {pending ? copy.sendingLabel : copy.submitLabel}
      </Button>
      {toast ? (
        <Toast
          key={toast.stamp}
          message={toast.status === "invalid" ? copy.invalidMessage : copy.errorMessage}
          tone="error"
          onClose={() => setClosed(toast.stamp)}
        />
      ) : null}
    </form>
  );
}
