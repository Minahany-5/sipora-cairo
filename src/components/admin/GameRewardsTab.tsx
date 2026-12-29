import { useQuery } from "@tanstack/react-query";

import { Card } from "@/components/site/PageShell";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

type SpiderRushAdminRow = {
  user_id: string;
  customer_name: string;
  email: string | null;
  points_balance: number;
  points_earned_total: number;
  games_played: number;
  last_play: string | null;
  active_code: string | null;
  active_percent: number | null;
};

type RpcResponse = { data: unknown; error: { message: string } | null };
const callAdminOverview = () =>
  (supabase.rpc as unknown as (name: string) => Promise<RpcResponse>).call(supabase, "spider_rush_admin_overview");

function formatDate(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-EG");
}

export function GameRewardsTab() {
  const overview = useQuery({
    queryKey: ["admin", "spider-rush-overview"],
    queryFn: async () => {
      const { data, error } = await callAdminOverview();
      if (error) throw new Error(error.message);
      return (Array.isArray(data) ? data : []) as SpiderRushAdminRow[];
    },
  });

  const rows = overview.data ?? [];
  const totalPlayers = rows.length;
  const totalPoints = rows.reduce((sum, row) => sum + (row.points_earned_total || 0), 0);
  const availablePoints = rows.reduce((sum, row) => sum + (row.points_balance || 0), 0);
  const activeCodes = rows.filter((row) => row.active_code).length;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold">Spider Rush points & rewards</h2>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          Customers earn points automatically after a completed, server-checked game. One approved point equals 1% off individual bottles, up to 50% per code. Points earned while a reward code is unused stay in the customer’s balance.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card><p className="text-sm text-muted-foreground">Players</p><p className="mt-1 text-2xl font-semibold">{totalPlayers}</p></Card>
        <Card><p className="text-sm text-muted-foreground">Points earned</p><p className="mt-1 text-2xl font-semibold">{totalPoints}</p></Card>
        <Card><p className="text-sm text-muted-foreground">Unredeemed points</p><p className="mt-1 text-2xl font-semibold">{availablePoints}</p></Card>
        <Card><p className="text-sm text-muted-foreground">Active game codes</p><p className="mt-1 text-2xl font-semibold">{activeCodes}</p></Card>
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-xl font-semibold">Customer rewards</h3>
            <p className="mt-1 text-sm text-muted-foreground">Points and automatic reward codes for registered players.</p>
          </div>
          <Button variant="outline" onClick={() => void overview.refetch()} disabled={overview.isFetching}>
            {overview.isFetching ? "Refreshing…" : "Refresh"}
          </Button>
        </div>

        {overview.isPending ? (
          <p className="py-8 text-sm text-muted-foreground">Loading player rewards…</p>
        ) : overview.isError ? (
          <p role="alert" className="py-8 text-sm text-destructive">Could not load rewards: {overview.error.message}</p>
        ) : rows.length === 0 ? (
          <p className="py-8 text-sm text-muted-foreground">No completed Spider Rush sessions yet. Players will appear here after their first game.</p>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead>
                <tr className="border-b text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-3 py-3 font-medium">Customer</th>
                  <th className="px-3 py-3 font-medium">Points balance</th>
                  <th className="px-3 py-3 font-medium">Total earned</th>
                  <th className="px-3 py-3 font-medium">Games</th>
                  <th className="px-3 py-3 font-medium">Last game</th>
                  <th className="px-3 py-3 font-medium">Active reward code</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.user_id} className="border-b last:border-0">
                    <td className="px-3 py-4">
                      <p className="font-medium">{row.customer_name || "SIPORA customer"}</p>
                      <p className="text-xs text-muted-foreground">{row.email || row.user_id}</p>
                    </td>
                    <td className="px-3 py-4 font-semibold tabular-nums">{row.points_balance}</td>
                    <td className="px-3 py-4 tabular-nums">{row.points_earned_total}</td>
                    <td className="px-3 py-4 tabular-nums">{row.games_played}</td>
                    <td className="px-3 py-4 text-muted-foreground">{formatDate(row.last_play)}</td>
                    <td className="px-3 py-4">
                      {row.active_code ? (
                        <span className="font-mono font-semibold" dir="ltr">{row.active_code} · {row.active_percent}%</span>
                      ) : <span className="text-muted-foreground">No active code</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <p className="text-xs text-muted-foreground">
        Reward rules: 1 point = 1%; 10 points maximum per game; 50 points maximum per UTC day; 50% maximum per code. A code is tied to the customer account and can be redeemed once through checkout.
      </p>
    </div>
  );
}
