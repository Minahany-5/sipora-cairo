import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Card } from "@/components/site/PageShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useSettings } from "@/lib/settings-context";

export function SettingsTab() {
  const settings = useSettings();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    delivery_fee: String(settings.delivery_fee_egp),
    discount: String(settings.loyalty_discount_percent),
    instapay: settings.instapay_number,
    whatsapp: settings.whatsapp_number,
    instagram: settings.instagram_url,
  });

  const save = useMutation({
    mutationFn: async () => {
      const fee = Number(form.delivery_fee);
      const discount = Number(form.discount);
      const instagram = form.instagram.trim();
      if (!Number.isInteger(fee) || fee < 0) throw new Error("The delivery fee must be a whole number of EGP.");
      if (!Number.isInteger(discount) || discount < 0 || discount > 100) {
        throw new Error("The discount must be a whole number from 0 to 100.");
      }
      if (form.instapay.trim() === "" || form.whatsapp.trim() === "") {
        throw new Error("Please enter the Instapay and WhatsApp numbers.");
      }
      if (instagram !== "" && !/^https:\/\/\S+$/.test(instagram)) {
        throw new Error("The Instagram link must start with https://, or be left empty.");
      }
      const { data, error } = await supabase
        .from("store_settings")
        .update({
          delivery_fee_egp: fee,
          loyalty_discount_percent: discount,
          instapay_number: form.instapay.trim(),
          whatsapp_number: form.whatsapp.trim(),
          instagram_url: instagram,
        })
        .eq("id", true)
        .select("id");
      if (error || data.length === 0) throw new Error("The settings were not saved. Please try again.");
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["settings"] });
      await router.invalidate();
      toast.success("Settings saved");
    },
    onError: (error) => toast.error(error.message),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate();
  };

  const input = (id: keyof typeof form, label: string, extra?: { inputMode?: "numeric" | "tel" | "url"; hint?: string }) => (
    <div className="space-y-2">
      <Label htmlFor={`s-${id}`}>{label}</Label>
      <Input
        id={`s-${id}`}
        value={form[id]}
        {...(extra?.inputMode ? { inputMode: extra.inputMode } : {})}
        onChange={(e) => setForm({ ...form, [id]: e.target.value })}
      />
      {extra?.hint && <p className="text-xs text-muted-foreground">{extra.hint}</p>}
    </div>
  );

  return (
    <Card className="max-w-xl">
      <form onSubmit={submit} className="space-y-4">
        {input("delivery_fee", "Delivery fee (EGP)", { inputMode: "numeric" })}
        {input("discount", "3rd-order discount (%)", { inputMode: "numeric", hint: "Set to 0 to switch the discount off." })}
        {input("instapay", "Instapay number", { inputMode: "tel" })}
        {input("whatsapp", "WhatsApp number", { inputMode: "tel" })}
        {input("instagram", "Instagram link", { inputMode: "url", hint: "Leave empty to hide Instagram on the site." })}
        <Button type="submit" size="lg" disabled={save.isPending}>
          {save.isPending ? "Saving…" : "Save settings"}
        </Button>
      </form>
    </Card>
  );
}
