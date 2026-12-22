import { createFileRoute, Link } from "@tanstack/react-router";

import { Card, PageShell } from "@/components/site/PageShell";
import { Button } from "@/components/ui/button";
import { formatEGP } from "@/lib/format";
import { useSettings } from "@/lib/settings-context";

const DESCRIPTION =
  "SIPORA is an independent online store in Cairo, Egypt that sells Owala FreeSip bottles. See how ordering works.";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About SIPORA — an independent store in Cairo" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "About SIPORA — an independent store in Cairo" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: About,
});

function About() {
  const settings = useSettings();
  const steps = [
    { tone: "bg-rose", title: "Pick your color", text: "Browse the colors and choose 900 ml or 710 ml." },
    { tone: "bg-lime", title: "Tell us where", text: "Enter your name, phone and address, and drop a pin on the map." },
    {
      tone: "bg-mint",
      title: "Choose how to pay",
      text: "Pay cash on delivery, or send the money by Instapay and give us the transfer reference or a screenshot.",
    },
    { tone: "bg-lavender", title: "Follow your order", text: "See each order and its status in your account." },
  ];

  return (
    <PageShell
      title="About SIPORA"
      intro="SIPORA is an online store in Cairo, Egypt. We sell Owala FreeSip bottles so you can find your own Owala."
    >
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <h2 className="text-2xl font-semibold">What we sell</h2>
          <p className="mt-3 text-muted-foreground">
            Owala FreeSip bottles in a handful of colors, each in two sizes: 900 ml and 710 ml. Prices are shown in
            Egyptian pounds on every bottle.
          </p>
          <h2 className="mt-7 text-2xl font-semibold">An independent store</h2>
          <p className="mt-3 text-muted-foreground">
            SIPORA is an independent store, not an official Owala store. We are online only, so there is no shop to
            visit. You can always reach us by WhatsApp or email.
          </p>
          <Button asChild className="mt-6">
            <Link to="/contact">Contact us</Link>
          </Button>
        </Card>
        <Card>
          <h2 className="text-2xl font-semibold">How ordering works</h2>
          <ol className="mt-5 space-y-5">
            {steps.map((step, index) => (
              <li key={step.title} className="flex gap-4">
                <span
                  className={`${step.tone} flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-lg font-semibold text-plum`}
                >
                  {index + 1}
                </span>
                <div>
                  <h3 className="font-sans text-base font-semibold tracking-normal">{step.title}</h3>
                  <p className="text-sm text-muted-foreground">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-6 rounded-2xl bg-muted p-4 text-sm text-muted-foreground">
            The delivery fee is {formatEGP(settings.delivery_fee_egp)} per order.
            {settings.loyalty_discount_percent > 0 &&
              ` Your 3rd order gets ${settings.loyalty_discount_percent}% off the bottles.`}
          </p>
        </Card>
      </div>
      <div className="mt-8">
        <Button asChild size="lg" variant="salmon">
          <Link to="/discover">Discover the colors</Link>
        </Button>
      </div>
    </PageShell>
  );
}
