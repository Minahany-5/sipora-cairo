import { Link } from "@tanstack/react-router";
import { Compass, Home, ShoppingBag, User } from "lucide-react";

import { useBag } from "@/lib/bag";
import { SipoSpider } from "./SipoSpider";

const item =
  "group relative flex h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-semibold text-muted-foreground transition-colors data-[status=active]:drop data-[status=active]:text-primary-foreground data-[status=active]:[--drop-color:var(--primary)]";

// Phones only: one floating glass pill.
export function BottomNav() {
  const { count } = useBag();
  return (
    <nav
      aria-label="Quick menu"
      className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:hidden"
    >
      <div className="relative mx-auto max-w-sm">
        <SipoSpider count={count} />
        <div className="glass flex items-center gap-1 rounded-full p-1.5">
        <Link to="/" className={item} activeOptions={{ exact: true }}>
          <Home className="size-5" />
          Home
        </Link>
        <Link to="/discover" className={item}>
          <Compass className="size-5" />
          Discover
        </Link>
        <Link to="/bag" className={item}>
          <span className="relative">
            <ShoppingBag className="size-5" />
            {count > 0 && (
              <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 animate-pop items-center justify-center rounded-full bg-salmon px-1 text-[10px] leading-none text-plum">
                {count}
              </span>
            )}
          </span>
          Bag
        </Link>
        <Link to="/account" className={item}>
          <User className="size-5" />
          Account
        </Link>
        </div>
      </div>
    </nav>
  );
}
