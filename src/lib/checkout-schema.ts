import { z } from "zod";

// The database routine checks all of this again; these messages are just kinder.
export const checkoutSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name.").max(120, "That name is too long."),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9 ]{8,20}$/, "Please enter a valid phone number, for example 01012345678."),
  address: z
    .string()
    .trim()
    .min(5, "Please enter your delivery address.")
    .max(500, "Please keep the address under 500 characters."),
  notes: z.string().trim().max(500, "Please keep the note under 500 characters."),
});

export type CheckoutFields = z.infer<typeof checkoutSchema>;

export const SCREENSHOT_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const SCREENSHOT_MAX_BYTES = 5 * 1024 * 1024;

export function imageFileError(file: File): string | null {
  if (!SCREENSHOT_TYPES.includes(file.type)) return "Please choose a JPG, PNG or WebP image.";
  if (file.size > SCREENSHOT_MAX_BYTES) return "That image is larger than 5 MB. Please choose a smaller one.";
  return null;
}

export function fileExtension(file: File): string {
  if (file.type === "image/png") return "png";
  if (file.type === "image/webp") return "webp";
  return "jpg";
}
