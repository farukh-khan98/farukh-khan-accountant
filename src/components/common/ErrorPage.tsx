import type { ReactNode } from "react";
import type { AccentHeading } from "@/types/common";
import Container from "./Container";
import SectionHeading from "./SectionHeading";

interface ErrorPageProps {
  /** Large pale number behind the heading ("404", "500"). */
  code: string;
  heading: AccentHeading;
  description: string;
  /** Buttons / links shown under the text. */
  actions: ReactNode;
}

/** Shared look for 404 and error screens: canvas background, big pale code, accent heading, pill buttons. */
export default function ErrorPage({ code, heading, description, actions }: ErrorPageProps) {
  return (
    <section className="relative flex min-h-[max(640px,100svh)] items-center overflow-clip bg-canvas pt-28 pb-16">
      {/* soft light blobs, like the hero */}
      <div aria-hidden className="pointer-events-none absolute -top-24 -left-24 size-[420px] rounded-full bg-[radial-gradient(closest-side,rgb(18_86_255/0.10),transparent)]" />
      <div aria-hidden className="pointer-events-none absolute -right-32 bottom-0 size-[520px] rounded-full bg-[radial-gradient(closest-side,rgb(0_136_255/0.10),transparent)]" />
      <Container className="relative">
        <div className="mx-auto flex max-w-[760px] flex-col items-center text-center">
          <p
            aria-hidden
            className="font-heading text-[clamp(7rem,24vw,15rem)] leading-[0.85] font-semibold tracking-tight text-brand/10 select-none"
          >
            {code}
          </p>
          <SectionHeading heading={heading} as="h1" className="-mt-[clamp(2.5rem,9vw,6rem)]" />
          <p className="text-lead mt-5 max-w-[560px]">{description}</p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">{actions}</div>
        </div>
      </Container>
    </section>
  );
}
