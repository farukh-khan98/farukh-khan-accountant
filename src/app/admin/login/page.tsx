import { redirect } from "next/navigation";
import LoginForm from "@/components/admin/LoginForm";
import { isAdminSession } from "@/server/admin/session";

export const dynamic = "force-dynamic";

const MESSAGES: Record<string, string> = {
  out: "You have been signed out.",
  expired: "Your session ended. Please sign in again.",
};

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  if (await isAdminSession()) redirect("/admin");
  const { msg } = await searchParams;
  const notice = msg ? MESSAGES[msg] : undefined;
  return (
    <main className="fk-admin relative flex min-h-screen items-center justify-center overflow-x-clip px-5">
      <div aria-hidden className="pointer-events-none absolute -top-40 -left-40 size-[34rem] rounded-full bg-[radial-gradient(closest-side,rgb(18_86_255/0.18),transparent)]" />
      <div aria-hidden className="pointer-events-none absolute -right-48 -bottom-40 size-[38rem] rounded-full bg-[radial-gradient(closest-side,rgb(0_136_255/0.14),transparent)]" />
      <div className="relative w-full max-w-md rounded-[2rem] bg-white p-8 shadow-[0_20px_60px_rgb(18_86_255/0.15)] sm:p-10">
        {/* eslint-disable-next-line @next/next/no-img-element -- local SVG logo */}
        <img src="/images/logos/logo.svg" alt="Farukh Khan" className="h-10 w-auto" />
        <h1 className="mt-8 font-heading text-4xl leading-tight font-semibold text-ink-black">
          Video <em className="font-medium text-brand">studio.</em>
        </h1>
        <p className="mt-2 text-muted">Sign in to upload, schedule and post your videos.</p>
        {notice && (
          <p role="status" className="mt-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {notice}
          </p>
        )}
        <LoginForm />
      </div>
    </main>
  );
}
