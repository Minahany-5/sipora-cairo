import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ShoppingBag, User } from "lucide-react";

import { ChristmasLights } from "@/components/site/Christmas";
import { Logo } from "@/components/site/Logo";
import { SipoSwing } from "@/components/site/SipoSpider";
import { ThemeToggle } from "@/components/site/ThemeToggle";
import { lovable } from "@/integrations/lovable-client";
import { useBag } from "@/lib/bag";
import { isAdminQuery } from "@/lib/queries";

const navLink =
  "rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground data-[status=active]:bg-foreground/8 data-[status=active]:text-foreground";

export function Header() {
  const { count } = useBag();
  const { data: session } = lovable.auth.useSession();
  const userId = session?.user.id;
  const { data: isAdmin } = useQuery({ ...isAdminQuery(userId ?? ""), enabled: !!userId });

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 md:px-6 md:pt-3">
      <div className="relative mx-auto max-w-6xl">
      <div className="hidden md:block"><SipoSwing count={count} /></div>
      <div className="glass relative mx-auto flex h-14 w-full items-center justify-between gap-3 rounded-full pl-5 pr-2.5 md:h-16">
        <Link to="/" aria-label="SIPORA home" className="shrink-0">
          <Logo />
        </Link>
        <nav aria-label="Main" className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 whitespace-nowrap lg:flex">
          <Link to="/" className={navLink} activeOptions={{ exact: true }}>
            Home
          </Link>
          <Link to="/discover" className={navLink}>
            Discover
          </Link>
          <Link to="/about" className={navLink}>
            About
          </Link>
          <Link to="/contact" className={navLink}>
            Contact
          </Link>
          {isAdmin && (
            <Link to="/admin" className={navLink}>
              Admin
            </Link>
          )}
        </nav>
        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          <Link
            to="/account"
            aria-label="Account"
            className="drop-glass hidden h-9 w-9 items-center justify-center md:inline-flex"
          >
            <User className="size-4" />
          </Link>
          <Link
            to="/bag"
            aria-label={`Bag, ${count} ${count === 1 ? "item" : "items"}`}
            className="drop relative hidden h-9 items-center gap-2 px-4 text-sm font-semibold text-primary-foreground [--drop-color:var(--primary)] md:inline-flex"
          >
            <ShoppingBag className="size-4" />
            Bag
            {count > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-salmon px-1 text-xs text-plum">
                {count}
              </span>
            )}
          </Link>
        </div>
      </div>
      </div>
      {/* Christmas */}
      <ChristmasLights />
    </header>
  );
}
