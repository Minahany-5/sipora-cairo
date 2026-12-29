# Sipora Cairo

Build SIPORA, an online store that sells Owala FreeSip bottles in Cairo, Egypt. Tagline: "Find your own Owala." Language: English. Mobile first: most customers use phones and are not very technical.

SIPORA is an independent store. Never use "Owala" in the store name or logo, do not use Owala's logo or any images from Owala's websites, and show in the footer: "SIPORA is an independent store, not an official Owala store."

Use React, TypeScript and Tailwind, with the cloud database and sign-in as this workspace allows. Make every listed feature work end to end. No placeholder data, no lorem ipsum, and do not invent reviews, ratings, delivery times, a return policy or a warranty.

PAGES: Home, Discover (shop), Product, Bag, Checkout, Account, Admin, About, Contact, Privacy, Terms.

CATALOG (real data, add it to the database):
Six separate products, each "Owala FreeSip" plus its color: Sage Green, Hot Pink, Charcoal Black, Golden Ghosts, Pink Bows, Blue Toile. Each comes in 900 ml and 710 ml. Price 850 EGP, with the old price 1350 EGP crossed out. All are marked available. The owner will upload the photos in the admin; until then show a neat color tile with the product name (no stock photos of bottles).

CUSTOMERS CAN:
- Browse without an account; search, and filter by color and size.
- Choose a size and add to a bag.
- Sign up and sign in with email and password (no Google sign-in), and reset their password.
- Check out with name, phone, address and a pin on a map (free OpenStreetMap map with no API key; save the coordinates). Delivery fee is 80 EGP.
- Pay cash on delivery, or by Instapay: send the money to 01210033628, then enter the transfer reference or upload a screenshot; the payment waits for the owner's approval.
- See their orders and each order's status in Account.
- Loyalty: the customer's 3rd order gets 25% off the products (not the delivery fee). The bag shows a card saying that the 3rd order unlocks a discount.
- Contact the store: WhatsApp button (+20 1210033628), email minahany455@gmail.com, and a short contact form. There is no physical address.

THE OWNER (ADMIN) CAN:
- Add, edit and hide products, upload photos, change prices.
- See all orders, change status (new, confirmed, shipped, delivered, cancelled), and open the delivery pin in Google Maps.
- Approve or reject Instapay payments.
- Read contact messages.
- Change settings: delivery fee, discount percent, Instapay number, WhatsApp number, Instagram link (hide Instagram while it is empty).

DATA: products, customer profiles, orders, order items, contact messages, store settings.

ACCESS (enforce in the database with row-level security, not only in the interface):
- Public app: anyone may sign up. Each customer can read only their own profile and orders, and can edit only their own profile.
- Anyone can read visible products and public settings. Only the admin can change products and settings, see all orders, and read contact messages. Anyone can send a contact message.
- The only admin is minahany455@gmail.com, and only once that email address is confirmed; check the confirmation at sign-in. No user can give themselves a role.
- Prices, discount, delivery fee, order total, order status and payment status are set on the server or database side; a customer cannot set or change them.
- Payment screenshots are private: only the customer who uploaded one and the admin can see it.

LOOK: luxury but fun, calm Apple-like layout, rounded corners, a big hero, gentle animations, a playful loading animation, sticky top menu, footer with WhatsApp and Instagram. On phones, a bottom navigation shaped as one glass pill: Home, Discover, Bag, Account. All buttons look like glassy water drops. Colors: cream #FBF6EC (background), plum #4A1F28 (text and main color), salmon #F29B80, mint #CFE6D9, rose #F2C6D4, lime #E0E8B0, lavender #DAD3EE, aqua #2FB5A3. Fonts: Fraunces for titles, Inter for text. Light and dark mode. Prices in EGP. Add page titles and descriptions for search engines.

PRIVACY and TERMS: describe only what this store really does (data collected: name, email, phone, address, map pin, orders, Instapay reference or screenshot; how to contact the owner). Do not invent legal promises, return periods or delivery times.

NOT IN THIS VERSION: blog, reviews, Arabic or translation, Google sign-in, order emails, Excel or PDF export, installable app (PWA).

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://sipora-cairo.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/4fa67d27-ff33-49a1-847e-583ece7d277b).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```


## Spider Rush reward codes

The checkout calls `preview_game_discount` to validate a customer-bound code and `place_order_with_game` to apply it during order creation. After the `game_discount_codes`, `preview_game_discount`, and `place_order_with_game` SQL have been installed in Supabase, run `supabase/manual/20261229_game_admin_issue.sql` once. This adds the admin-only RPC used by the **Spider Rush rewards** tab in `/admin`. Codes are issued manually by an admin, are single-use, and are tied to the selected customer account.
