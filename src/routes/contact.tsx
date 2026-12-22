import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, Mail } from "lucide-react";
import { useState, type FormEvent } from "react";
import { z } from "zod";

import { WhatsAppIcon } from "@/components/site/icons";
import { Card, PageShell } from "@/components/site/PageShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { whatsappLink } from "@/lib/format";
import { STORE_EMAIL } from "@/lib/queries";
import { useSettings } from "@/lib/settings-context";

const DESCRIPTION =
  "Contact SIPORA in Cairo by WhatsApp, email or a short message form. SIPORA is an online store with no physical shop.";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact SIPORA — WhatsApp, email or message" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Contact SIPORA — WhatsApp, email or message" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Contact,
});

const messageSchema = z.object({
  name: z.string().trim().min(1, "Please enter your name.").max(100, "That name is too long."),
  contact: z
    .string()
    .trim()
    .min(3, "Please enter your phone number or email so we can reply.")
    .max(200, "That is too long."),
  message: z.string().trim().min(1, "Please write your message.").max(2000, "Please keep it under 2000 characters."),
});

function Contact() {
  const settings = useSettings();
  const [form, setForm] = useState({ name: "", contact: "", message: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof typeof form, string>>>({});

  const send = useMutation({
    mutationFn: async (values: z.infer<typeof messageSchema>) => {
      const { error } = await supabase.from("contact_messages").insert(values);
      if (error) throw new Error("Your message was not sent. Please try again, or use WhatsApp.");
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = messageSchema.safeParse(form);
    if (!parsed.success) {
      const next: typeof errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if ((key === "name" || key === "contact" || key === "message") && !next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    send.mutate(parsed.data);
  };

  return (
    <PageShell
      title="Contact"
      intro="Questions about a color, a size or an order? Message us. SIPORA is online only, so there is no shop to visit."
    >
      <div className="grid gap-6 md:grid-cols-[1fr_1.3fr] md:items-start">
        <div className="space-y-4">
          <Card>
            <h2 className="text-2xl font-semibold">WhatsApp</h2>
            <p className="mt-2 text-sm text-muted-foreground">The quickest way to reach us.</p>
            <Button asChild size="lg" variant="aqua" className="mt-5 w-full">
              <a href={whatsappLink(settings.whatsapp_number)} target="_blank" rel="noreferrer">
                <WhatsAppIcon /> Chat on WhatsApp
              </a>
            </Button>
            <p className="mt-3 text-center text-sm text-muted-foreground">{settings.whatsapp_number}</p>
          </Card>
          <Card>
            <h2 className="text-2xl font-semibold">Email</h2>
            <a
              href={`mailto:${STORE_EMAIL}`}
              className="mt-3 inline-flex items-center gap-2 break-all font-medium underline-offset-4 hover:underline"
            >
              <Mail className="size-4 shrink-0" /> {STORE_EMAIL}
            </a>
          </Card>
        </div>

        <Card>
          <h2 className="text-2xl font-semibold">Send a message</h2>
          {send.isSuccess ? (
            <div role="status" className="mt-6 flex flex-col items-center gap-3 py-8 text-center">
              <CheckCircle2 className="size-12 animate-pop text-aqua" />
              <p className="font-display text-2xl">Message sent</p>
              <p className="text-sm text-muted-foreground">Thank you. We will reply using the contact you gave us.</p>
              <Button
                type="button"
                variant="outline"
                className="mt-2"
                onClick={() => {
                  setForm({ name: "", contact: "", message: "" });
                  send.reset();
                }}
              >
                Send another message
              </Button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="mt-5 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="contact-name">Your name</Label>
                <Input
                  id="contact-name"
                  autoComplete="name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  aria-invalid={!!errors.name}
                />
                {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="contact-contact">Phone number or email</Label>
                <Input
                  id="contact-contact"
                  value={form.contact}
                  onChange={(e) => setForm({ ...form, contact: e.target.value })}
                  aria-invalid={!!errors.contact}
                />
                {errors.contact && <p className="text-sm text-destructive">{errors.contact}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="contact-message">Message</Label>
                <Textarea
                  id="contact-message"
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  aria-invalid={!!errors.message}
                />
                {errors.message && <p className="text-sm text-destructive">{errors.message}</p>}
              </div>
              {send.isError && (
                <p role="alert" className="text-sm text-destructive">
                  {send.error.message}
                </p>
              )}
              <Button type="submit" size="lg" className="w-full" disabled={send.isPending}>
                {send.isPending ? "Sending…" : "Send message"}
              </Button>
            </form>
          )}
        </Card>
      </div>
    </PageShell>
  );
}
