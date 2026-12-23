import { ImageIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";

// Opens a private payment screenshot. The file is fetched with the viewer's own
// session each time, so access is re-checked and no shareable link is created.
export function ScreenshotButton({ path }: { path: string }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const show = async () => {
    setOpen(true);
    setLoading(true);
    setError(null);
    const { data, error: downloadError } = await supabase.storage.from("payment-proofs").download(path);
    setLoading(false);
    if (downloadError || !data) {
      setError("The screenshot could not be opened.");
      return;
    }
    setUrl((previous) => {
      if (previous) URL.revokeObjectURL(previous);
      return URL.createObjectURL(data);
    });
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
