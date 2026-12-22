import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { Loader } from "@/components/site/Loader";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { formatDateTime } from "@/lib/format";
import type { ContactMessage } from "@/lib/queries";
import { cn } from "@/lib/utils";

const PAGE = 20;

export function MessagesTab() {
  const queryClient = useQueryClient();
  const [limit, setLimit] = useState(PAGE);
  const messages = useQuery({
    queryKey: ["messages", limit],
    queryFn: async (): Promise<ContactMessage[]> => {
      const { data, error } = await supabase
        .from("contact_messages")
        .select("*")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(limit + 1);
      if (error) throw new Error(error.message);
      return data;
    },
    placeholderData: (previous) => previous,
  });

  const mark = useMutation({
    mutationFn: async (input: { id: string; is_read: boolean }) => {
      const { data, error } = await supabase.from("contact_messages").update({ is_read: input.is_read }).eq("id", input.id).select("id");
      if (error || data.length === 0) throw new Error("That did not save. Please try again.");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["messages"] }),
    onError: (error) => toast.error(error.message),
  });

  if (messages.isPending) return <Loader label="Loading messages…" />;
  if (messages.isError) {
    return (
      <p role="alert" className="text-sm text-destructive">
        The messages could not be loaded. Please refresh the page.
      </p>
    );
  }
  const rows = messages.data.slice(0, limit);
  if (rows.length === 0) {
    return <p className="rounded-3xl border bg-card p-8 text-center text-muted-foreground">No messages yet.</p>;
  }

  return (
    <div>
      <ul className="space-y-3">
        {rows.map((message) => (
          <li key={message.id} className={cn("rounded-3xl border bg-card p-5", !message.is_read && "border-aqua border-2")}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold">
                  {message.name} {!message.is_read && <span className="ml-1 rounded-full bg-aqua px-2 py-0.5 text-xs text-plum">New</span>}
                </p>
                <p className="break-all text-sm">
                  <a href={message.contact.includes("@") ? `mailto:${message.contact}` : `tel:${message.contact}`} className="underline">
                    {message.contact}
                  </a>
                </p>
                <p className="text-xs text-muted-foreground">{formatDateTime(message.created_at)}</p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={mark.isPending}
                onClick={() => mark.mutate({ id: message.id, is_read: !message.is_read })}
              >
                {message.is_read ? "Mark as new" : "Mark as read"}
              </Button>
            </div>
            <p className="mt-3 whitespace-pre-line text-sm">{message.message}</p>
          </li>
        ))}
      </ul>
      {messages.data.length > limit && (
        <Button type="button" variant="outline" className="mt-5 w-full" onClick={() => setLimit((l) => l + PAGE)}>
          Show older messages
        </Button>
      )}
    </div>
  );
}
