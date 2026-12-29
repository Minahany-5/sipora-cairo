import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Card } from "@/components/site/PageShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export function GameRewardsTab() {
  const queryClient = useQueryClient();
  const [userId, setUserId] = useState("");
  const [percent, setPercent] = useState("10");
  const [issuedCode, setIssuedCode] = useState("");

  const customers = useQuery({
    queryKey: ["admin", "game-reward-customers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("user_id, customer_name, phone, created_at")
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw new Error(error.message);
      const unique = new Map<string, { user_id: string; customer_name: string; phone: string }>();
      for (const row of data) {
        if (!unique.has(row.user_id)) unique.set(row.user_id, row);
      }
      return [...unique.values()];
    },
  });

  const selected = useMemo(() => customers.data?.find((customer) => customer.user_id === userId), [customers.data, userId]);

  const issue = useMutation({
    mutationFn: async () => {
      const value = Number(percent);
      if (!userId) throw new Error("Choose a customer first.");
      if (!Number.isInteger(value) || value < 1 || value > 50) throw new Error("Enter a whole percentage from 1 to 50.");
      const { data, error } = await supabase.rpc("admin_issue_game_discount", {
        _user_id: userId,
        _percent: value,
      });
      if (error) throw new Error(error.message);
      if (typeof data !== "string" || !data) throw new Error("The code was not returned. Please check the database function.");
      return data;
    },
    onSuccess: async (code) => {
      setIssuedCode(code);
      await queryClient.invalidateQueries({ queryKey: ["admin", "game-reward-customers"] });
      toast.success("Spider Rush reward code created");
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.8fr)]">
      <Card className="max-w-2xl">
        <h2 className="font-display text-2xl font-semibold">Issue a Spider Rush reward</h2>
        <p className="mt-2 text-sm text-muted-foreground">Create a single-use code for a customer who has an order on SIPORA. The code is tied to that customer’s account.</p>
        <div className="mt-5 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="reward-customer">Customer</Label>
            <select id="reward-customer" value={userId} onChange={(event) => { setUserId(event.target.value); setIssuedCode(""); }} className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm">
              <option value="">Choose a customer</option>
              {customers.data?.map((customer) => <option key={customer.user_id} value={customer.user_id}>{customer.customer_name} · {customer.phone}</option>)}
            </select>
            {customers.isError && <p role="alert" className="text-sm text-destructive">Could not load customers. Refresh and try again.</p>}
            {customers.data?.length === 0 && <p className="text-xs text-muted-foreground">Customers appear here after placing an order.</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="reward-percent">Reward percentage (1–50%)</Label>
            <Input id="reward-percent" type="number" min={1} max={50} step={1} value={percent} onChange={(event) => setPercent(event.target.value)} />
          </div>
          <Button type="button" disabled={issue.isPending || !userId || customers.isPending} onClick={() => issue.mutate()}>
            {issue.isPending ? "Creating code…" : "Create reward code"}
          </Button>
        </div>
      </Card>
      <Card>
        <h3 className="font-display text-xl font-semibold">Latest issued code</h3>
        {issuedCode ? (
          <div className="mt-4 rounded-2xl border border-dashed p-4">
            <p className="font-mono text-2xl font-bold tracking-widest">{issuedCode}</p>
            <Button className="mt-4" variant="outline" onClick={() => { void navigator.clipboard.writeText(issuedCode).then(() => toast.success("Code copied"), () => toast.error("Could not copy the code")); }}>Copy code</Button>
          </div>
        ) : <p className="mt-3 text-sm text-muted-foreground">A newly generated code will appear here. Share it privately with the selected customer.</p>}
        <ul className="mt-5 list-disc space-y-1 pl-5 text-xs text-muted-foreground">
          <li>One use, tied to the selected account.</li>
          <li>Applies to individual bottles, not bundles or delivery.</li>
          <li>The better of the game reward and loyalty discount is applied.</li>
        </ul>
      </Card>
    </div>
  );
}
