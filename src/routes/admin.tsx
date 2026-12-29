import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";

import { ReviewsTab } from "@/components/admin/ReviewsTab";
import { GameRewardsTab } from "@/components/admin/GameRewardsTab";
import { BundlesTab } from "@/components/admin/BundlesTab";
import { MessagesTab } from "@/components/admin/MessagesTab";
import { OrdersTab } from "@/components/admin/OrdersTab";
import { ProductsTab } from "@/components/admin/ProductsTab";
import { SettingsTab } from "@/components/admin/SettingsTab";
import { Loader } from "@/components/site/Loader";
import { Card, PageShell } from "@/components/site/PageShell";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SignInButtons } from "@/integrations/auth/auth-controls";
import { lovable } from "@/integrations/lovable-client";
import { isAdminQuery } from "@/lib/queries";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Store admin — SIPORA" },
      { name: "description", content: "The SIPORA store owner's area for orders, bottles, messages and settings." },
      { property: "og:title", content: "Store admin — SIPORA" },
      { property: "og:description", content: "The SIPORA store owner's area for orders, bottles, messages and settings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const { data: session, isPending } = lovable.auth.useSession();
  const userId = session?.user.id;
  // This only shapes the screen; the database decides what an account may read or change.
  const admin = useQuery({ ...isAdminQuery(userId ?? ""), enabled: !!userId });

  if (isPending && !session) return <Loader label="Opening the admin…" />;

  if (!session) {
    return (
      <PageShell title="Store admin">
        <Card className="max-w-xl">
          <h2 className="text-2xl font-semibold">Sign in as the store owner</h2>
          <SignInButtons locale="en" callbackURL="/admin" errorCallbackURL="/account" showSignUp={false} className="mt-6 flex flex-wrap gap-3" />
        </Card>
      </PageShell>
    );
  }

  if (admin.isPending) return <Loader label="Opening the admin…" />;

  if (!admin.data) {
    return (
      <PageShell title="Store admin">
        <Card className="max-w-xl">
          <h2 className="text-2xl font-semibold">This area is for the store owner</h2>
          <p className="mt-2 text-sm text-muted-foreground">Your account does not have access to it.</p>
          <Button asChild className="mt-6">
            <Link to="/">Back to home</Link>
          </Button>
        </Card>
      </PageShell>
    );
  }

  return (
    <PageShell title="Store admin">
      <Tabs defaultValue="orders">
        <TabsList className="h-auto flex-wrap rounded-3xl p-1.5">
          <TabsTrigger value="orders" className="rounded-full px-4 py-2">Orders</TabsTrigger>
          <TabsTrigger value="products" className="rounded-full px-4 py-2">Bottles</TabsTrigger>
          <TabsTrigger value="bundles" className="rounded-full px-4 py-2">Offers</TabsTrigger>
          <TabsTrigger value="reviews" className="rounded-full px-4 py-2">Reviews</TabsTrigger>
          <TabsTrigger value="game-rewards" className="rounded-full px-4 py-2">Spider Rush rewards</TabsTrigger>
          <TabsTrigger value="messages" className="rounded-full px-4 py-2">Messages</TabsTrigger>
          <TabsTrigger value="settings" className="rounded-full px-4 py-2">Settings</TabsTrigger>
        </TabsList>
        <TabsContent value="orders" className="mt-6"><OrdersTab /></TabsContent>
        <TabsContent value="products" className="mt-6"><ProductsTab /></TabsContent>
        <TabsContent value="bundles" className="mt-6"><BundlesTab /></TabsContent>
        <TabsContent value="reviews" className="mt-6"><ReviewsTab /></TabsContent>
        <TabsContent value="game-rewards" className="mt-6"><GameRewardsTab /></TabsContent>
        <TabsContent value="messages" className="mt-6"><MessagesTab /></TabsContent>
        <TabsContent value="settings" className="mt-6"><SettingsTab /></TabsContent>
      </Tabs>
    </PageShell>
  );
}
