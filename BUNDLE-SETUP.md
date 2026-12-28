# Year-end bundle integration

This source archive is not deployed. Back up your live project and database before applying changes. The original .env is intentionally excluded; retain the environment configuration of your existing deployment. Do not commit secrets.

## Included
- Homepage campaign artwork in public/bundle-year-end-2026.jpg and a responsive campaign section.
- Active bundle lookup, persistent bundle bag lines, checkout payload and price preview, using the existing place_order RPC.
- Admin Offers tab for editing existing offer name, description, price, free shipping, quantity limit, end date and activation; sales summary.
- Existing migration 0004 defines the bundle and order RPC. Confirm it has already been applied in your live database; do not rerun it blindly. It seeds a specific product UUID, which must exist in your database. The Bear Mug is an extra_items text label, not a separately tracked inventory SKU. The original schema does not track individual bottle stock counts. Bundle quantity_total is NULL by default: set an actual limit in Admin > Offers before launch.

## Before launch
- Verify the seeded Black Cherry 710 ml product and available stock, and confirm that the mug is in stock. The database checks product availability and bundle quantity, not individual physical stock counts.
- The poster contains fixed 799 EGP and Dec 31 text. If changing price or date, replace the artwork and update the campaign component as well; the admin editor does not upload images or create new campaigns.
- Run `bun install`, `bun run test`, and `bun run build` in the existing project environment. Test a customer checkout (not an admin account), free shipping, mixed cart, cancellation and expiration on a staging database. No live checkout or deployment was performed in this environment.
- Deploy via your existing hosting workflow after reviewing the changes. GitHub synchronization and deployment depend on your project setup; uploading a ZIP alone does not publish the site.
