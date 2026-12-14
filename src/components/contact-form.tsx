"use client";
import { useState } from "react";
import { ANALYTICS, EMAILJS } from "@/lib/site";

/** Sends to the same EmailJS inbox as the old site's forms. */
export function ContactForm() {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (f.get("website")) return; // spam trap
    setState("sending");
    const name = String(f.get("name") ?? "").trim();
    try {
      const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_id: EMAILJS.service,
          template_id: EMAILJS.template,
          user_id: EMAILJS.publicKey,
          template_params: {
            name,
            title: `Website question — ${name}`,
            phone: f.get("phone"),
            email: f.get("email"),
            reply_to: f.get("email"),
            service: "Contact form",
            first_name: name.split(" ")[0],
            last_name: name.split(" ").slice(1).join(" "),
            message: f.get("message"),
          },
        }),
      });
      if (!res.ok) throw new Error();
      setState("sent");
      window.fbq?.("track", "Lead");
      window.gtag?.("event", "conversion", { send_to: ANALYTICS.leadConversion });
    } catch {
      setState("error");
    }
  }
  if (state === "sent")
    return <div className="card p-8 text-center"><p className="text-xl font-extrabold">Thanks — message sent.</p><p className="mt-2 text-muted">We usually reply the same day.</p></div>;
  const input = "w-full rounded-xl border border-line bg-white px-4 py-3 text-[16px] outline-none focus:border-ink";
  return (
    <form onSubmit={submit} className="card space-y-4 p-6 sm:p-8">
      <input name="website" className="hidden" tabIndex={-1} autoComplete="off" />
      <label className="block"><span className="mb-1.5 block text-[14px] font-semibold">Name</span><input required name="name" autoComplete="name" className={input} /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block"><span className="mb-1.5 block text-[14px] font-semibold">Phone</span><input required name="phone" type="tel" autoComplete="tel" className={input} /></label>
        <label className="block"><span className="mb-1.5 block text-[14px] font-semibold">Email</span><input required name="email" type="email" autoComplete="email" className={input} /></label>
      </div>
      <label className="block"><span className="mb-1.5 block text-[14px] font-semibold">How can we help?</span><textarea required name="message" rows={4} className={input} /></label>
      {state === "error" && <p className="text-[14px] font-medium text-red-700">That didn&apos;t send. Please call or text us instead.</p>}
      <button disabled={state === "sending"} className="btn-dark w-full disabled:opacity-60">{state === "sending" ? "Sending…" : "Send message"}</button>
    </form>
  );
}
