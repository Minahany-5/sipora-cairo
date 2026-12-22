import { createFileRoute, Link } from "@tanstack/react-router";

import { PageShell } from "@/components/site/PageShell";
import { Prose } from "@/components/site/Prose";
import { STORE_EMAIL } from "@/lib/queries";
import { useSettings } from "@/lib/settings-context";

const DESCRIPTION =
  "What information the SIPORA store collects when you order (name, email, phone, address, map pin, orders, Instapay proof) and how to contact the owner.";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy — SIPORA" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Privacy — SIPORA" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Privacy,
});

function Privacy() {
  const settings = useSettings();
  return (
    <PageShell title="Privacy" intro="A plain description of the information this store collects and why.">
      <Prose>
        <h2>What we collect</h2>
        <ul>
          <li>Your name and email address, when you create an account.</li>
          <li>Your phone number and delivery address, when you check out or save them in your account.</li>
          <li>The map pin you place at checkout (its coordinates), so the delivery can find you.</li>
          <li>Your orders: the bottles, sizes, amounts, payment method, and each order's status.</li>
          <li>
            If you pay by Instapay: the transfer reference you type, or the screenshot you upload.
          </li>
          <li>Anything you write in the contact form: your name, the phone or email you give, and your message.</li>
        </ul>

        <h2>What we use it for</h2>
        <p>
          We use this information to prepare and deliver your order, to check Instapay payments, to show you your
          orders in your account, to count your orders for the 3rd-order discount, and to reply when you contact us.
        </p>

        <h2>Who can see it</h2>
        <ul>
          <li>You can see your own profile and your own orders after signing in.</li>
          <li>The store owner can see orders, delivery details and contact messages in order to run the store.</li>
          <li>An Instapay screenshot can be seen only by the customer who uploaded it and by the store owner.</li>
        </ul>

        <h2>What stays on your phone or computer</h2>
        <p>
          Your bag and your choice of light or dark mode are saved in your browser, not in our database. Signing in
          keeps a sign-in cookie in your browser so you stay signed in.
        </p>

        <h2>Other services the site uses</h2>
        <ul>
          <li>Account sign-up, sign-in and password reset happen on a hosted sign-in page.</li>
          <li>
            The checkout map loads its map images from OpenStreetMap, so your browser contacts OpenStreetMap's servers
            when the map is shown.
          </li>
          <li>The fonts are loaded from Google Fonts, so your browser contacts Google's font servers.</li>
          <li>
            The WhatsApp and Instagram buttons open those apps or websites. What you send there is handled by those
            services.
          </li>
        </ul>

        <h2>Questions or requests</h2>
        <p>
          To ask what we hold about you, or to ask us to correct or remove it, contact the store owner at{" "}
          <a href={`mailto:${STORE_EMAIL}`}>{STORE_EMAIL}</a> or on WhatsApp at {settings.whatsapp_number}. You can
          also use the <Link to="/contact">contact page</Link>.
        </p>
      </Prose>
    </PageShell>
  );
}
