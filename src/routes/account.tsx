import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Settings2 } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Loader } from "@/components/site/Loader";
import { OrderLines, StatusBadge } from "@/components/site/OrderBits";
import { Card, PageShell } from "@/components/site/PageShell";
import { ScreenshotButton } from "@/components/site/ScreenshotButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AccountControls, SignInButtons } from "@/integrations/auth/auth-controls";
import { lovable } from "@/integrations/lovable-client";
import { supabase } from "@/integrations/supabase/client";
import { formatDate, PAYMENT_STATUS_LABELS, whatsappLink } from "@/lib/format";
import { isAdminQuery, type OrderWithItems } from "@/lib/queries";
import { useSettings } from "@/lib/settings-context";

type AccountSearch = { placed?: number; error?: string; error_description?: string };

export const Route = createFileRoute("/account")({
  validateSearch: (search: Record<string, unknown>): AccountSearch => {
    const placed = Number(search["placed"]);
    const error = typeof search["error"] === "string" ? search["error"] : "";
    const description = typeof search["error_description"] === "string" ? search["error_description"] : "";
    return {
      ...(Number.isInteger(placed) && placed > 0 ? { placed } : {}),
      ...(error ? { error } : {}),
      ...(description ? { error_description: description.slice(0, 300) } : {}),
    };
  },
  head: () => ({
    meta: [
      { title: "Your account — SIPORA" },
      { name: "description", content: "Sign in to SIPORA to see your orders, follow each order's status and keep your delivery details." },
      { property: "og:title", content: "Your account — SIPORA" },
      { property: "og:description", content: "Sign in to SIPORA to see your orders, follow each order's status and keep your delivery details." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AccountPage,
});

function AccountPage() {
  const { data: session, isPending } = lovable.auth.useSession();
  const search = Route.useSearch();

  if (isPending && !session) return <Loader label="Opening your account…" />;

  if (!session) {
    return (
      <PageShell title="Account">
        <Card className="max-w-xl">
          {search.error && (
            <div role="alert" className="mb-6 rounded-2xl bg-destructive/10 p-4 text-sm">
              <p className="font-semibold">Sign-in did not complete.</p>
              {search.error_description && <p className="mt-1 text-muted-foreground">{search.error_description}</p>}
              <p className="mt-1 text-muted-foreground">Please try again.</p>
            </div>
          )}
          <h2 className="text-2xl font-semibold">Sign in to see your orders</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Use your email and password. New here? Create an account in a minute.
          </p>
          <SignInButtons locale="en" callbackURL="/account" errorCallbackURL="/account" className="mt-6 flex flex-wrap gap-3" />
          <p className="mt-6 text-sm text-muted-foreground">
            Forgot your password? Tap Sign in, then choose the forgot password option to reset it by email.
          </p>
        </Card>
      </PageShell>
    );
  }

  const { user } = session;
  return (
    <PageShell title="Account">
      {search.placed !== undefined && (
        <div role="status" className="mb-6 flex items-start gap-4 rounded-3xl bg-linear-to-br from-mint to-lime p-5 text-plum">
          <CheckCircle2 className="mt-0.5 size-7 shrink-0 animate-pop" />
          <div>
            <p className="font-display text-2xl font-semibold">Order #{search.placed} is placed</p>
            <p className="text-sm opacity-80">Thank you! You can follow its status below.</p>
          </div>
        </div>
      )}
      <div className="grid gap-6 md:grid-cols-[1fr_1.5fr] md:items-start">
        <div className="space-y-6">
          <Card>
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Signed in as</p>
            <p className="mt-1 truncate font-display text-2xl font-semibold">{user.name || user.email || "Customer"}</p>
            {user.name && user.email && <p className="truncate text-sm text-muted-foreground">{user.email}</p>}
            <AccountControls locale="en" className="mt-5 flex flex-wrap items-center gap-2" />
            <AdminLink userId={user.id} />
          </Card>
          <ProfileCard userId={user.id} />
        </div>
        <OrdersCard userId={user.id} />
      </div>
    </PageShell>
  );
}

function AdminLink({ userId }: { userId: string }) {
  const { data: isAdmin } = useQuery(isAdminQuery(userId));
  if (!isAdmin) return null;
  return (
    <Button asChild variant="salmon" className="mt-4 w-full">
      <Link to="/admin">
        <Settings2 /> Open store admin
      </Link>
    </Button>
  );
}

function ProfileCard({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ full_name: "", phone: "", address: "" });
  const profile = useQuery({
    queryKey: ["profile", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("*").eq("user_id", userId).maybeSingle();
      if (error) throw new Error(error.message);
      return data;
    },
  });

  const loaded = useRef(false);
  useEffect(() => {
    if (!profile.data || loaded.current) return;
    loaded.current = true;
    setForm({ full_name: profile.data.full_name, phone: profile.data.phone, address: profile.data.address });
  }, [profile.data]);

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("profiles")
        .upsert(
          { user_id: userId, full_name: form.full_name.trim(), phone: form.phone.trim(), address: form.address.trim() },
          { onConflict: "user_id" },
        );
      if (error) throw new Error("Your details were not saved. Please try again.");
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["profile", userId] });
      toast.success("Your details are saved");
    },
    onError: (error) => toast.error(error.message),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (form.full_name.length > 120 || form.phone.length > 30 || form.address.length > 500) {
      toast.error("One of the details is too long.");
      return;
    }
    save.mutate();
  };

  return (
    <Card>
      <h2 className="text-2xl font-semibold">Delivery details</h2>
      <p className="mt-1 text-sm text-muted-foreground">Saved here to fill in checkout for you.</p>
      {profile.isError ? (
        <p role="alert" className="mt-4 text-sm text-destructive">
          Your details could not be loaded. Please refresh the page.
        </p>
      ) : (
        <form onSubmit={submit} className="mt-5 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="profile-name">Full name</Label>
            <Input
              id="profile-name"
              autoComplete="name"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="profile-phone">Phone number</Label>
            <Input
              id="profile-phone"
              type="tel"
              autoComplete="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="profile-address">Address</Label>
            <Textarea
              id="profile-address"
              autoComplete="street-address"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
          <Button type="submit" disabled={save.isPending || profile.isPending}>
            {save.isPending ? "Saving…" : "Save details"}
          </Button>
        </form>
      )}
    </Card>
  );
}

const PAGE = 10;

function OrdersCard({ userId }: { userId: string }) {
  const settings = useSettings();
  const [limit, setLimit] = useState(PAGE);
  const orders = useQuery({
    queryKey: ["orders", "mine", userId, limit],
    queryFn: async (): Promise<OrderWithItems[]> => {
      const { data, error } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(limit + 1);
      if (error) throw new Error(error.message);
      return data;
    },
    placeholderData: (previous) => previous,
  });

  const rows = orders.data?.slice(0, limit) ?? [];
  const hasMore = (orders.data?.length ?? 0) > limit;

  return (
    <Card>
      <h2 className="text-2xl font-semibold">Your orders</h2>
      {orders.isPending ? (
        <Loader label="Finding your orders…" />
      ) : orders.isError ? (
        <p role="alert" className="mt-4 text-sm text-destructive">
          Your orders could not be loaded. Please refresh the page.
        </p>
      ) : rows.length === 0 ? (
        <div className="py-8 text-center">
          <p className="text-muted-foreground">You have not ordered yet.</p>
          <Button asChild className="mt-5">
            <Link to="/discover">Discover the colors</Link>
          </Button>
        </div>
      ) : (
        <ul className="mt-5 space-y-4">
          {rows.map((order) => (
            <li key={order.id} className="rounded-3xl border p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-display text-xl font-semibold">Order #{order.order_number}</p>
                  <p className="text-xs text-muted-foreground">{formatDate(order.created_at)}</p>
                </div>
                <StatusBadge status={order.status} />
              </div>
              <div className="mt-3">
                <OrderLines order={order} />
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-muted px-4 py-3 text-sm">
                <span className="font-medium">{PAYMENT_STATUS_LABELS[order.payment_status]}</span>
                {order.instapay_screenshot_path && <ScreenshotButton path={order.instapay_screenshot_path} />}
              </div>
              {order.payment_status === "rejected" && (
                <p className="mt-2 text-sm text-destructive">
                  Your Instapay payment was not approved.{" "}
                  <a href={whatsappLink(settings.whatsapp_number)} target="_blank" rel="noreferrer" className="underline">
                    Message us on WhatsApp
                  </a>{" "}
                  to sort it out.
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
      {hasMore && (
        <Button type="button" variant="outline" className="mt-5 w-full" onClick={() => setLimit((l) => l + PAGE)}>
          Show older orders
        </Button>
      )}
    </Card>
  );
}
