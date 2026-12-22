import { createFileRoute, Link } from "@tanstack/react-router";

import { PageShell } from "@/components/site/PageShell";
import { Prose } from "@/components/site/Prose";
import { formatEGP } from "@/lib/format";
import { STORE_EMAIL } from "@/lib/queries";
import { useSettings } from "@/lib/settings-context";

const DESCRIPTION =
  "How ordering from SIPORA works: prices in EGP, the delivery fee, cash on delivery and Instapay payments, order status and the 3rd-order discount.";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms — SIPORA" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Terms — SIPORA" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Terms,
});

function Terms() {
  const settings = useSettings();
  return (
    <PageShell title="Terms" intro="How buying from SIPORA works.">
      <Prose>
        <h2>About the store</h2>
        <p>
          SIPORA is an independent online store in Cairo, Egypt that sells Owala FreeSip bottles. SIPORA is not an
          official Owala store.
        </p>

        <h2>Prices</h2>
        <p>
          Prices are in Egyptian pounds (EGP) and are shown on each bottle. The price that applies to your order is the
          one shown at checkout when you place it.
        </p>

        <h2>Delivery fee</h2>
        <p>A delivery fee of {formatEGP(settings.delivery_fee_egp)} is added to each order and shown before you confirm.</p>

        <h2>Ordering</h2>
        <p>
          You need an account to place an order. At checkout you give your name, phone number, address and a pin on the
          map. Please make sure they are correct so the delivery can reach you.
        </p>

        <h2>Paying</h2>
        <ul>
          <li>Cash on delivery: you pay in cash when the order arrives.</li>
          <li>
            Instapay: you send the order total to {settings.instapay_number}, then enter the transfer reference or
            upload a screenshot at checkout. The payment waits for the store owner's approval, and you can see whether
            it was approved or rejected in your account.
          </li>
        </ul>

        <h2>Order status</h2>
        <p>
          Each order has a status that you can see in your account: new, confirmed, shipped, delivered or cancelled.
        </p>

        {settings.loyalty_discount_percent > 0 && (
          <>
            <h2>3rd-order discount</h2>
            <p>
              Your 3rd order gets {settings.loyalty_discount_percent}% off the bottles in that order. The discount does
              not apply to the delivery fee. Orders count when they are placed while signed in to the same account, and
              cancelled orders do not count.
            </p>
          </>
        )}

        <h2>Questions about an order</h2>
        <p>
          If something is wrong with an order, or you want to change or cancel it, contact the store owner directly at{" "}
          <a href={`mailto:${STORE_EMAIL}`}>{STORE_EMAIL}</a>, on WhatsApp at {settings.whatsapp_number}, or through
          the <Link to="/contact">contact page</Link>.
        </p>
      </Prose>
    </PageShell>
  );
}
