# Bio-Oil pay-on-delivery CRM
1. New Supabase project (separate from LOFT). SQL Editor: run `supabase/schema.sql`, then `supabase/002_accounts.sql` `supabase/003_pay.sql` `supabase/004_bank.sql` and `supabase/005_campaign.sql`.
2. Your first admin only: Authentication → Add user, then:
   `insert into staff (id,name,role) values ('<user UUID>','Your name','admin');`
3. Add everyone else, and deactivate them, on the Team page.
4. Copy `.env.example` to `.env.local`, fill it, `npm install`, `npm run dev`, open /login.

Sales page order form: POST JSON to `/api/order` with name, phone, alt_phone, email, state, address, package (single | starter | popular).

## Sales page (/)
Product and step pictures are in `public/images`. Add your own, with the customer's permission: `before-after-1.jpg` to `-4.jpg` and `whatsapp-1.jpg` to `-4.jpg` (cover names, numbers and addresses first). Add genuine reviews in `REVIEWS` in `app/page.tsx`.

## Also
- Bot check: create a free Cloudflare Turnstile widget for your domain and set both TURNSTILE keys.
- Google: add the property in Search Console, set `GOOGLE_SITE_VERIFICATION` to the code from its HTML tag method, redeploy, verify, then submit `/sitemap.xml`.
- Email: verify your domain at resend.com, then set `RESEND_API_KEY`, `EMAIL_FROM` (e.g. `Bio-Oil <orders@yourdomain.com>`) and `SITE_URL`.
- Google Analytics: enter the G- ID on the Settings page.
- Run `supabase/008_permissions.sql` last, or every page fails with "permission denied".
- Run `supabase/007_settings.sql` to enable the Settings page.
- Run `supabase/006_tracking.sql`.
- Google Sheets backup: paste `google-sheets/Code.gs` into a new Sheet (Extensions → Apps Script), set SECRET, Deploy → Web app, run as **Me**, access **Anyone**. Put the web app URL in `SHEETS_WEBHOOK_URL` and the secret in `SHEETS_SECRET`. Keep the Sheet private. It gets tabs for Orders, Updates, Money, Expenses and Agents (no staff pay or bank details). If you edit the script later, deploy a **new version**.
- Rows marked `NO - add to CRM` came in while the database was down: add them on the Orders page.
- Meta: set `NEXT_PUBLIC_META_PIXEL_ID` and `META_CAPI_TOKEN`. Sample reviews and pop-ups are now at `/demo`.
