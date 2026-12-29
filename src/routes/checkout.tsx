import { bundlesQuery, bundleTotals } from "@/lib/bundles";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Banknote, Copy, Smartphone } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Loader } from "@/components/site/Loader";
import { MapPicker, type LatLng } from "@/components/site/MapPicker";
import { Card, PageShell } from "@/components/site/PageShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SignInButtons } from "@/integrations/auth/auth-controls";
import { lovable } from "@/integrations/lovable-client";
import { supabase } from "@/integrations/supabase/client";
import { useBag } from "@/lib/bag";
import { resolveLines } from "@/lib/bag-lines";
import { checkoutSchema, fileExtension, imageFileError, type CheckoutFields } from "@/lib/checkout-schema";
import { formatEGP, sizeLabel } from "@/lib/format";
import { computeTotals } from "@/lib/pricing";
import { priorOrdersQuery, productsQuery } from "@/lib/queries";
import { useSettings } from "@/lib/settings-context";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/checkout")({
  loader: ({ context }) => context.queryClient.ensureQueryData(productsQuery),
  head: () => ({
    meta: [
      { title: "Checkout — SIPORA" },
      { name: "description", content: "Enter your delivery details and choose cash on delivery or Instapay to place your SIPORA order." },
      { property: "og:title", content: "Checkout — SIPORA" },
      { property: "og:description", content: "Enter your delivery details and choose cash on delivery or Instapay to place your SIPORA order." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CheckoutPage,
});

type PaymentMethod = "cash_on_delivery" | "instapay";

function CheckoutPage() {
  const { data: session, isPending } = lovable.auth.useSession();
  const bag = useBag();

  if (!bag.ready || (isPending && !session)) return <Loader label="Getting checkout ready…" />;

  if (!session) {
    return (
      <PageShell title="Checkout">
        <Card className="max-w-xl">
          <h2 className="text-2xl font-semibold">Sign in to place your order</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            An account lets you follow your order and counts it towards your 3rd-order discount. Your bag is kept
            while you sign in.
          </p>
          <SignInButtons locale="en" callbackURL="/checkout" errorCallbackURL="/account" className="mt-6 flex flex-wrap gap-3" />
        </Card>
      </PageShell>
    );
  }

  return <CheckoutForm userId={session.user.id} defaultName={session.user.name ?? ""} />;
}

function CheckoutForm({ userId, defaultName }: { userId: string; defaultName: string }) {
  const products = Route.useLoaderData();
  const settings = useSettings();
  const bag = useBag();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [fields, setFields] = useState<CheckoutFields>({ name: defaultName, phone: "", address: "", notes: "" });
  const [pin, setPin] = useState<LatLng | null>(null);
  const [method, setMethod] = useState<PaymentMethod>("cash_on_delivery");
  const [reference, setReference] = useState("");
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const placed = useRef(false);
  const [gameInput, setGameInput] = useState("");
  const [gameCode, setGameCode] = useState("");
  const [gamePercent, setGamePercent] = useState(0);
  const [gameError, setGameError] = useState("");
  const [checkingGame, setCheckingGame] = useState(false);

  const applyGame = async () => {
    const code = gameInput.trim().toUpperCase();
    setGameError("");
    if (!code) { setGameCode(""); setGamePercent(0); return; }
    if (baseTotals.subtotal <= 0) {
      setGameCode("");
      setGamePercent(0);
      setGameError("Spider Rush discounts apply to individual bottles only, not bundles. Add a bottle to use this code.");
      return;
    }
    setCheckingGame(true);
    try {
      const { data, error } = await supabase.rpc("preview_game_discount", { _code: code });
      if (error) throw new Error(error.message);
      if (typeof data !== "number" || data < 1 || data > 50) throw new Error("Invalid or used game code.");
      setGameCode(code);
      setGamePercent(data);
    } catch (e) {
      setGameCode(""); setGamePercent(0);
      setGameError(e instanceof Error ? e.message : "Could not check code.");
    } finally { setCheckingGame(false); }
  };

  const prior = useQuery(priorOrdersQuery(userId));
  const profile = useQuery({
    queryKey: ["profile", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("*").eq("user_id", userId).maybeSingle();
      if (error) throw new Error(error.message);
      return data;
    },
  });

  // Fill the form once from the saved profile, without overwriting what was typed.
  const prefilled = useRef(false);
  useEffect(() => {
    const saved = profile.data;
    if (!saved || prefilled.current) return;
    prefilled.current = true;
    setFields((current) => ({
      ...current,
      name: current.name || saved.full_name,
      phone: current.phone || saved.phone,
      address: current.address || saved.address,
    }));
    if (saved.latitude !== null && saved.longitude !== null) {
      setPin((current) => current ?? { lat: saved.latitude as number, lng: saved.longitude as number });
    }
  }, [profile.data]);

  const lines = resolveLines(bag.lines, products);
  const bundleData = useQuery(bundlesQuery);
  const baseTotals = computeTotals({
    lines: lines.filter((l) => l.orderable).map((l) => ({ unitPrice: l.product?.price_egp ?? 0, quantity: l.quantity })),
    priorOrders: prior.data ?? 0,
    loyaltyDiscountPercent: settings.loyalty_discount_percent,
    deliveryFee: settings.delivery_fee_egp,
  });

  const bt = bundleTotals(baseTotals, bag.bundles, bundleData.data ?? []);
  const gameDiscount = Math.round(baseTotals.subtotal * gamePercent / 100);
  const useGame = gameDiscount > baseTotals.discount;
  const discount = useGame ? gameDiscount : baseTotals.discount;
  const totals = { ...baseTotals, discount, discountPercent: useGame ? gamePercent : baseTotals.discountPercent,
    subtotal: bt.subtotal, deliveryFee: bt.deliveryFee, total: bt.total + baseTotals.discount - discount };
  const blocked = lines.some(l => !l.orderable) || (bag.bundles.length > 0 && (bundleData.isPending || bt.blocked));

  const place = useMutation({
    mutationFn: async (input: { values: CheckoutFields; pin: LatLng }) => {
      let screenshotPath = "";
      if (method === "instapay" && screenshot) {
        screenshotPath = `${userId}/${crypto.randomUUID()}.${fileExtension(screenshot)}`;
        const { error: uploadError } = await supabase.storage
          .from("payment-proofs")
          .upload(screenshotPath, screenshot, { contentType: screenshot.type });
        if (uploadError) {
          throw new Error("The screenshot did not upload. Please try again, or type the transfer reference instead.");
        }
      }
      const { data, error } = await supabase.rpc("place_order_with_game", {
        _game_code: gameCode,
        _customer_name: input.values.name,
        _phone: input.values.phone,
        _address: input.values.address,
        _latitude: input.pin.lat,
        _longitude: input.pin.lng,
        _notes: input.values.notes,
        _payment_method: method,
        _instapay_reference: method === "instapay" ? reference.trim() : "",
        _instapay_screenshot_path: screenshotPath,
        _items: [...lines.map((l) => ({ product_id: l.productId, size_ml: l.sizeMl, quantity: l.quantity })), ...bag.bundles.map(l => ({ bundle_id: l.bundleId, quantity: l.quantity }))],
      });
      if (error) throw new Error(error.message);
      const orderNumber =
        typeof data === "object" && data !== null && !Array.isArray(data) ? Number(data["order_number"]) : NaN;

      // Remember the delivery details for next time. The order is already placed, so a failure here is not shown.
      await supabase.from("profiles").upsert(
        {
          user_id: userId,
          full_name: input.values.name,
          phone: input.values.phone,
          address: input.values.address,
          latitude: input.pin.lat,
          longitude: input.pin.lng,
        },
        { onConflict: "user_id" },
      );
      return orderNumber;
    },
    onSuccess: async (orderNumber) => {
      placed.current = true;
      bag.clear();
      await queryClient.invalidateQueries({ queryKey: ["orders"] });
      await queryClient.invalidateQueries({ queryKey: ["profile", userId] });
      await navigate({ to: "/account", search: Number.isFinite(orderNumber) ? { placed: orderNumber } : {} });
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    const parsed = checkoutSchema.safeParse(fields);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0]);
        if (!next[key]) next[key] = issue.message;
      }
    }
    if (!pin) next["pin"] = "Please tap the map to place your delivery pin.";
    if (method === "instapay") {
      if (reference.trim() === "" && !screenshot) {
        next["proof"] = "Enter the transfer reference or upload a screenshot of the transfer.";
      } else if (reference.trim().length > 100) {
        next["proof"] = "The transfer reference is too long.";
      }
    }
    setErrors(next);
    if (Object.keys(next).length > 0 || !parsed.success || !pin) {
      toast.error("Please check the highlighted details.");
      return;
    }
    place.mutate({ values: parsed.data, pin });
  };

  if (lines.length === 0 && bag.bundles.length === 0) {
    if (placed.current) return <Loader label="Order placed…" />;
    return (
      <PageShell title="Checkout">
        <Card className="max-w-xl text-center">
          <p className="font-display text-2xl">Your bag is empty</p>
          <p className="mt-2 text-sm text-muted-foreground">Add a bottle before checking out.</p>
          <Button asChild className="mt-6">
            <Link to="/discover">Discover the colors</Link>
          </Button>
        </Card>
      </PageShell>
    );
  }

  const field = (key: keyof CheckoutFields) => ({
    value: fields[key],
    "aria-invalid": !!errors[key],
  });

  const methodButton = (value: PaymentMethod, Icon: typeof Banknote, title: string, text: string) => (
    <button
      type="button"
      role="radio"
      aria-checked={method === value}
      onClick={() => setMethod(value)}
      className={cn(
        "flex cursor-pointer items-center gap-4 rounded-3xl border-2 bg-card p-4 text-left transition-colors",
        method === value ? "border-aqua bg-mint/40 dark:bg-secondary/60" : "border-transparent ring-1 ring-border",
      )}
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-lime text-plum">
        <Icon className="size-5" />
      </span>
      <span>
        <span className="block font-semibold">{title}</span>
        <span className="block text-sm text-muted-foreground">{text}</span>
      </span>
    </button>
  );

  return (
    <PageShell title="Checkout">
      <form onSubmit={submit} noValidate className="grid gap-6 md:grid-cols-[1.4fr_1fr] md:items-start">
        <div className="space-y-6">
          <Card>
            <h2 className="text-2xl font-semibold">Delivery details</h2>
            <div className="mt-5 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="checkout-name">Full name</Label>
                <Input
                  id="checkout-name"
                  autoComplete="name"
                  {...field("name")}
                  onChange={(e) => setFields({ ...fields, name: e.target.value })}
                />
                {errors["name"] && <p className="text-sm text-destructive">{errors["name"]}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="checkout-phone">Phone number</Label>
                <Input
                  id="checkout-phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="01012345678"
                  {...field("phone")}
                  onChange={(e) => setFields({ ...fields, phone: e.target.value })}
                />
                {errors["phone"] && <p className="text-sm text-destructive">{errors["phone"]}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="checkout-address">Address</Label>
                <Textarea
                  id="checkout-address"
                  autoComplete="street-address"
                  placeholder="Area, street, building, floor, apartment"
                  {...field("address")}
                  onChange={(e) => setFields({ ...fields, address: e.target.value })}
                />
                {errors["address"] && <p className="text-sm text-destructive">{errors["address"]}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="checkout-notes">Note for delivery (optional)</Label>
                <Input
                  id="checkout-notes"
                  {...field("notes")}
                  onChange={(e) => setFields({ ...fields, notes: e.target.value })}
                />
                {errors["notes"] && <p className="text-sm text-destructive">{errors["notes"]}</p>}
              </div>
            </div>
          </Card>

          <Card>
            <h2 className="text-2xl font-semibold">Pin your location</h2>
            <p className="mb-4 mt-1 text-sm text-muted-foreground">Tap the map where we should deliver.</p>
            <MapPicker value={pin} onChange={setPin} />
            {errors["pin"] && (
              <p role="alert" className="mt-2 text-sm text-destructive">
                {errors["pin"]}
              </p>
            )}
          </Card>

          <Card>
            <h2 className="text-2xl font-semibold">Payment</h2>
            <div role="radiogroup" aria-label="Payment method" className="mt-5 grid gap-3">
              {methodButton("cash_on_delivery", Banknote, "Cash on delivery", "Pay in cash when your order arrives.")}
              {methodButton("instapay", Smartphone, "Instapay", "Send the money now, then tell us the reference.")}
            </div>

            {method === "instapay" && (
              <div className="mt-5 space-y-4 rounded-3xl bg-muted p-5">
                <div>
                  <p className="text-sm text-muted-foreground">1. Send {formatEGP(totals.total)} by Instapay to</p>
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <p className="font-display text-3xl font-semibold tracking-wide">{settings.instapay_number}</p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        navigator.clipboard
                          .writeText(settings.instapay_number)
                          .then(() => toast.success("Number copied"))
                          .catch(() => toast.error("Could not copy. Please type the number."));
                      }}
                    >
                      <Copy /> Copy
                    </Button>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="checkout-reference">2. Transfer reference</Label>
                  <Input
                    id="checkout-reference"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    placeholder="The reference number from Instapay"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="checkout-screenshot">Or upload a screenshot of the transfer</Label>
                  <Input
                    id="checkout-screenshot"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="h-auto py-3"
                    onChange={(e) => {
                      const file = e.target.files?.[0] ?? null;
                      const problem = file ? imageFileError(file) : null;
                      if (problem) {
                        e.target.value = "";
                        setScreenshot(null);
                        setErrors((current) => ({ ...current, proof: problem }));
                        return;
                      }
                      setScreenshot(file);
                      setErrors(({ proof: _proof, ...rest }) => rest);
                    }}
                  />
                  {screenshot && <p className="text-xs text-muted-foreground">Selected: {screenshot.name}</p>}
                </div>
                {errors["proof"] && (
                  <p role="alert" className="text-sm text-destructive">
                    {errors["proof"]}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  Your payment waits for the store owner's approval. You will see the result in your account.
                </p>
              </div>
            )}
          </Card>
        </div>

        <Card className="md:sticky md:top-24">
          <h2 className="text-2xl font-semibold">Your order</h2>
          <div className="mt-4 space-y-2">
            <Label htmlFor="game-code">Spider Rush reward code</Label>
            <div className="flex gap-2">
              <Input id="game-code" value={gameInput} disabled={checkingGame || place.isPending}
                onChange={e => { setGameInput(e.target.value); setGameCode(""); setGamePercent(0); setGameError(""); }}
                placeholder="Enter your code" />
              <Button type="button" variant="outline" disabled={checkingGame || place.isPending || !gameInput.trim()} onClick={() => void applyGame()}>
                {checkingGame ? "Checking…" : "Apply"}
              </Button>
            </div>
            {gameError && <p role="alert" className="text-sm text-destructive">{gameError}</p>}
            {gameCode && (
              <p className="text-sm text-aqua">
                {gamePercent}% code verified.{" "}
                {gameDiscount > baseTotals.discount
                  ? "Your Spider Rush discount will be applied to individual bottles only."
                  : "Your loyalty discount is at least as good, so it will be applied instead. This game code remains unused."}
              </p>
            )}
            {baseTotals.subtotal <= 0 && (
              <p className="text-xs text-muted-foreground">
                Spider Rush codes work on individual bottles only; bundles and delivery are excluded.
              </p>
            )}
          </div>
          <ul className="mt-4 divide-y text-sm">
            {bt.resolved.map(line => <li key={line.bundleId} className="flex justify-between gap-3 py-2"><span>{line.bundle?.name ?? "Unavailable offer"} · {line.quantity} ×</span><span>{line.bundle ? formatEGP(line.bundle.price_egp * line.quantity) : "Unavailable"}</span></li>)}
            {lines.map((line) => (
              <li key={`${line.productId}-${line.sizeMl}`} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-2">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{line.product?.name ?? "No longer in the shop"}</span>
                  <span className="text-muted-foreground">
                    {sizeLabel(line.sizeMl)} · {line.quantity} ×
                  </span>
                </span>
                <span className={cn("font-medium", !line.orderable && "text-destructive")}>
                  {line.orderable && line.product ? formatEGP(line.product.price_egp * line.quantity) : "Not available"}
                </span>
              </li>
            ))}
          </ul>
          <dl className="mt-2 space-y-2 border-t pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Items</dt>
              <dd>{formatEGP(totals.subtotal)}</dd>
            </div>
            {totals.discount > 0 && (
              <div className="flex justify-between text-aqua">
                <dt>{useGame ? "Spider Rush" : "3rd order"}, {totals.discountPercent}% off</dt>
                <dd>−{formatEGP(totals.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Delivery</dt>
              <dd>{formatEGP(totals.deliveryFee)}</dd>
            </div>
            <div className="flex justify-between border-t pt-3 text-lg font-semibold">
              <dt>Total</dt>
              <dd>{formatEGP(totals.total)}</dd>
            </div>
          </dl>
          {blocked && (
            <p role="alert" className="mt-4 text-sm text-destructive">
              An item in your bag is not available.{" "}
              <Link to="/bag" className="underline">
                Review your bag
              </Link>
              .
            </p>
          )}
          {place.isError && (
            <p role="alert" className="mt-4 text-sm text-destructive">
              {place.error.message}
            </p>
          )}
          <Button type="submit" size="lg" className="mt-5 w-full" disabled={place.isPending || blocked || checkingGame}>
            {place.isPending ? "Placing your order…" : `Place order · ${formatEGP(totals.total)}`}
          </Button>
          <p className="mt-3 text-center text-xs text-muted-foreground">
            By ordering you agree to the{" "}
            <Link to="/terms" className="underline">
              terms
            </Link>
            .
          </p>
        </Card>
      </form>
    </PageShell>
  );
}
