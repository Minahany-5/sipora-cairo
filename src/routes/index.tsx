import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Banknote, Gift, Ruler, Truck } from "lucide-react";

import { BundleCampaign } from "@/components/site/BundleCampaign";
import { ChristmasHero } from "@/components/site/Christmas";
import { WhatsAppIcon } from "@/components/site/icons";
import { ProductCard } from "@/components/site/ProductCard";
import { Button } from "@/components/ui/button";
import { formatEGP, whatsappLink } from "@/lib/format";
import { productsQuery } from "@/lib/queries";
import { useSettings } from "@/lib/settings-context";

const DESCRIPTION =
  "Owala FreeSip bottles in six colors and two sizes, 850 EGP. Order online in Cairo, Egypt and pay cash on delivery or by Instapay.";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(productsQuery),
  head: () => ({
    meta: [
      { title: "SIPORA — Find your own Owala | Owala FreeSip bottles in Cairo" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "SIPORA — Find your own Owala" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

// Where each floating drop sits in the hero, by position in the catalog.
const DROP_SPOTS = [
  "left-[4%] top-[8%] h-24 w-24 sm:h-36 sm:w-36",
  "right-[6%] top-[4%] h-20 w-20 sm:h-28 sm:w-28",
  "left-[26%] top-[38%] h-16 w-16 sm:h-24 sm:w-24",
  "right-[24%] top-[34%] h-28 w-28 sm:h-40 sm:w-40",
  "left-[8%] bottom-[4%] h-20 w-20 sm:h-28 sm:w-28",
  "right-[4%] bottom-[8%] h-16 w-16 sm:h-24 sm:w-24",
];

function Home() {
  const products = Route.useLoaderData();
  const settings = useSettings();

  const facts = [
    { icon: Ruler, tone: "bg-mint", title: "Two sizes", text: "Every color comes in 900 ml and 710 ml." },
    {
      icon: Banknote,
      tone: "bg-lime",
      title: "Pay your way",
      text: "Cash on delivery, or send the money by Instapay.",
    },
    {
      icon: Truck,
      tone: "bg-lavender",
      title: "Delivery in Cairo",
      text: `The delivery fee is ${formatEGP(settings.delivery_fee_egp)} per order.`,
    },
    ...(settings.loyalty_discount_percent > 0
      ? [
          {
            icon: Gift,
            tone: "bg-rose",
            title: "Your 3rd order",
            text: `Your 3rd order gets ${settings.loyalty_discount_percent}% off the bottles.`,
          },
        ]
      : []),
  ];

  return (
    <div>
      {/* Christmas */}
      <section className="mx-auto w-full max-w-6xl px-3 pt-4" dir="rtl">
        <button type="button" onClick={() => window.dispatchEvent(new Event("sipora-open-arcade"))}
          className="flex w-full items-center justify-between gap-3 rounded-2xl border-2 border-amber-400 bg-slate-950 px-5 py-4 text-white shadow-lg">
          <span className="text-right"><strong className="block text-lg">تحدي سبايدر: النفق</strong><span className="text-sm text-amber-200">اجمع العملات وحطّم الرقم القياسي!</span></span>
          <span className="shrink-0 rounded-xl bg-red-600 px-4 py-2 font-bold">العب الآن</span>
        </button>
      </section>
      <ChristmasHero />
      <BundleCampaign />
      <section className="px-3 pt-4">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2.5rem] bg-linear-to-br from-rose via-cream to-mint px-6 pb-12 pt-14 text-plum sm:px-12 sm:pb-20 sm:pt-20 dark:from-accent dark:via-card dark:to-secondary dark:text-cream">
          <div className="relative z-10 max-w-xl animate-rise">
            <p className="inline-flex rounded-full bg-cream/60 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-plum backdrop-blur-sm">
              Cairo, Egypt · Owala FreeSip
            </p>
            <h1 className="mt-6 text-[3.4rem] font-semibold leading-[0.95] sm:text-8xl">
              Find your <em className="font-normal text-salmon">own</em> Owala.
            </h1>
            <p className="mt-6 max-w-md text-lg opacity-80">
              Six colors. Two sizes. One that feels like you.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to="/discover">
                  Discover the colors <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <a href={whatsappLink(settings.whatsapp_number)} target="_blank" rel="noreferrer">
                  <WhatsAppIcon /> WhatsApp us
                </a>
              </Button>
            </div>
          </div>
          <div className="relative mt-10 h-64 sm:absolute sm:inset-y-0 sm:right-0 sm:mt-0 sm:h-auto sm:w-[46%]">
            {products.slice(0, DROP_SPOTS.length).map((product, index) => (
              <Link
                key={product.id}
                to="/product/$slug"
                params={{ slug: product.slug }}
                aria-label={product.name}
                title={product.name}
                className={`drop absolute block animate-float rounded-full! ${DROP_SPOTS[index] ?? ""} ${index % 2 === 1 ? "animate-float-slow" : ""}`}
                style={{
                  ["--drop-color" as string]: product.tile_color,
                  ["--tilt" as string]: `${(index % 3) * 4 - 4}deg`,
                  animationDelay: `${index * -1.3}s`,
                }}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pt-16">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-semibold sm:text-4xl">The colors</h2>
            <p className="mt-2 text-muted-foreground">Tap a color to choose your size.</p>
          </div>
          <Link
            to="/discover"
            className="hidden shrink-0 items-center gap-1 text-sm font-semibold underline-offset-4 hover:underline sm:inline-flex"
          >
            See all <ArrowRight className="size-4" />
          </Link>
        </div>
        {products.length === 0 ? (
          <p className="mt-8 rounded-3xl border bg-card p-8 text-center text-muted-foreground">
            No bottles are listed right now. Please check back soon.
          </p>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3">
            {products.map((product, index) => (
              <ProductCard key={product.id} product={product} priority={index < 2} />
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto max-w-6xl px-5 pt-16">
        <h2 className="text-3xl font-semibold sm:text-4xl">Good to know</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {facts.map((fact) => (
            <div key={fact.title} className="rounded-3xl border bg-card p-6">
              <span className={`${fact.tone} inline-flex h-12 w-12 items-center justify-center rounded-full text-plum`}>
                <fact.icon className="size-5" />
              </span>
              <h3 className="mt-4 text-xl font-semibold">{fact.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{fact.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="px-3 pt-16">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-5 rounded-[2.5rem] bg-primary px-6 py-10 text-primary-foreground sm:flex-row sm:items-center sm:justify-between sm:px-12">
          <div>
            <h2 className="text-3xl font-semibold">Not sure which one?</h2>
            <p className="mt-2 opacity-80">Send us a message and we will help you pick.</p>
          </div>
          <Button asChild size="lg" variant="salmon">
            <Link to="/contact">Contact SIPORA</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
