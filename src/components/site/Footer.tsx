import { Link } from "@tanstack/react-router";
import { Mail } from "lucide-react";

import { InstagramIcon, WhatsAppIcon } from "@/components/site/icons";
import { Logo } from "@/components/site/Logo";
import { whatsappLink } from "@/lib/format";
import { STORE_EMAIL } from "@/lib/queries";
import { useSettings } from "@/lib/settings-context";

const link = "text-sm text-muted-foreground transition-colors hover:text-foreground";

export function Footer() {
  const settings = useSettings();
  const instagram = settings.instagram_url.trim();

  return (
    <footer className="mt-20 border-t bg-card/60">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-3 font-display text-lg italic text-muted-foreground">Find your own Owala.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <a
              href={whatsappLink(settings.whatsapp_number)}
              target="_blank"
              rel="noreferrer"
              className="drop inline-flex h-10 items-center gap-2 px-4 text-sm font-semibold text-plum [--drop-color:var(--aqua)]"
            >
              <WhatsAppIcon className="size-4" />
              WhatsApp
            </a>
            {instagram !== "" && (
              <a
                href={instagram}
                target="_blank"
                rel="noreferrer"
                className="drop-glass inline-flex h-10 items-center gap-2 px-4 text-sm font-semibold"
              >
                <InstagramIcon className="size-4" />
                Instagram
              </a>
            )}
          </div>
        </div>
        <nav aria-label="Shop" className="flex flex-col gap-2.5">
          <p className="text-xs font-semibold uppercase tracking-widest text-foreground">Shop</p>
          <Link to="/discover" className={link}>
            Discover
          </Link>
          <Link to="/bag" className={link}>
            Bag
          </Link>
          <Link to="/account" className={link}>
            Account
          </Link>
        </nav>
        <nav aria-label="Store" className="flex flex-col gap-2.5">
          <p className="text-xs font-semibold uppercase tracking-widest text-foreground">Store</p>
          <Link to="/about" className={link}>
            About
          </Link>
          <Link to="/contact" className={link}>
            Contact
          </Link>
          <Link to="/privacy" className={link}>
            Privacy
          </Link>
          <Link to="/terms" className={link}>
            Terms
          </Link>
          <a href={`mailto:${STORE_EMAIL}`} className={`${link} inline-flex items-center gap-2 break-all`}>
            <Mail className="size-4 shrink-0" />
            {STORE_EMAIL}
          </a>
        </nav>
      </div>
      <div className="border-t px-5 py-6 pb-safe-nav text-center text-xs text-muted-foreground md:pb-6">
        <p>SIPORA is an independent store, not an official Owala store.</p>
        <p className="mt-1">© {new Date().getFullYear()} SIPORA · Cairo, Egypt</p>
      </div>
    </footer>
  );
}
