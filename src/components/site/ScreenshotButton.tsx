import { ImageIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";

// Opens a private payment screenshot. The database only hands out a link to
// the customer who uploaded it and to the admin.
export function ScreenshotButton({ path }: { path: string }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const show = async () => {
    setOpen(true);
    setLoading(true);
    setError(null);
    const { data, error: signError } = await supabase.storage.from("payment-proofs").createSignedUrl(path, 300);
    setLoading(false);
    if (signError || !data) {
      setError("The screenshot could not be opened.");
      return;
    }
    setUrl(data.signedUrl);
  };

  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={() => void show()}>
        <ImageIcon /> View screenshot
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl">
          <DialogHeader>
            <DialogTitle>Instapay screenshot</DialogTitle>
            <DialogDescription>Only the customer and the store owner can see this.</DialogDescription>
          </DialogHeader>
          {loading && <p className="text-sm text-muted-foreground">Opening…</p>}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          {url && !loading && <img src={url} alt="Instapay transfer screenshot" className="w-full rounded-2xl" />}
        </DialogContent>
      </Dialog>
    </>
  );
}
