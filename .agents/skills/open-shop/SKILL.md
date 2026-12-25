---
name: open-shop
description: Turn the sample shop into the owner's own shop. Fits the name, colors, copy, products, contact details, shipping fee, tab titles and icons to the business, connects database and storage, copies the products, detail pages, photos, stock, banners and home sections into them, prepares the admin and switches the site to live data. Use when the user sends the setup message with their business details, asks to fit the site to their shop, connect a database or storage, edit products in the admin, start selling, take real orders or logins, or asks why the admin is empty or an order was not received.
---

# Open the shop

The tables, migrations and admin already exist; only the database and storage are
not connected. What visitors see now is a sample from `src/lib/sample-shop`, and
their cart and orders stay in their own browser. This skill makes that sample the
owner's shop, then moves it into the database so the owner edits it in the admin.

Run it from start to finish.

- The setup message with business details, or "우리 가게에 맞게 바꿔 줘": fit the shop first
  (steps 1 to 3), then connect.
- "DB 연동해줘" or "스토리지 연동해줘" alone: start at step 4 with the sample as it is.
  Copying needs both resources, so say in one sentence that you will connect both.

## Check what is already done

Run only the missing steps. Never print environment values.

| Step | Done when |
| --- | --- |
| Fitted to the business | `src/lib/shop-info.ts` and `src/lib/sample-shop/items.ts` hold the owner's details and products |
| Database, storage | `list_cloud_resources` shows both `ready`, and `.env` has `DATABASE_URL` and `COMWIT_STORAGE_PUBLIC_BASE_URL` |
| Tables and sample | `pnpm seed:catalog` succeeds with 0 new products (safe to rerun) |
| Live | `list_envs` has `NEXT_PUBLIC_SHOP_MODE=live` and the last deployment is newer |

## Steps

1. **Check what was given.** Read the message, any attached files and
   `src/lib/shop-info.ts`. Note what is filled in, what is blank and what is still a
   placeholder. If the shop is already live, change it in the admin instead of the
   sample files and skip to what is missing.
2. **Ask for the blanks once.** One message with everything you still need: the blank
   lines, legal details for the footer (대표, 사업자등록번호, 통신판매업 번호), the feeding table and
   성분등록번호, 원료, 등록성분량, 유통기한 and 제조업자 of each food as printed on its package,
   the days and notes of what their own animal ate or used, which products were sponsored,
   a logo and photos of the animal and the products if they have any, and the admin
   login ID and password (step 9). Do not
   ask again for what was given. If the owner says to decide or leaves something open,
   keep the sample there and list it at the end. Keep working on what is already known.
3. **Fit the shop to the business.** Change every place in the table below, then open the
   home, the product list, one product, `/diary`, `/subscribe`, the cart and the order
   sheet at 1440px and 390px. On `/subscribe` pick every food once with the weight of their
   own animal and compare the amount with the package.
   `grep -rni "dear olive\|디어올리브\|올리브" src docs/brand` must find nothing but comments and
   the color name of a product the owner really sells.
   No sample name, product or placeholder may remain where the owner gave a real one.
4. **Say what will happen.** A database and a public photo storage will be created, the
   shop copied in, and the site switched to the real shop at the end. The setup message or
   a request to connect is the approval for the remaining steps, migration included: go
   on without asking again. When you are the one suggesting it, wait for a yes.
5. **Connect.** Follow `docs/shop-resources.md`: `setup_database`, then
   `setup_storage` with `"public": true`, and run every returned `nextSteps`. Keep
   the existing schema and storage client; do not install a generic scaffold.
6. **Create the tables.** Summarize `migrations/`, then run `pnpm drizzle-kit migrate`.
   If the database already holds other tables, stop and ask.
7. **Copy the shop.** Run `pnpm seed:catalog`. It uploads the photos and registers the
   categories, products with their detail pages, options and stock, banners and home
   sections. It never overwrites a product the owner edited or a saved home, so fitting
   the shop (step 3) comes before this step.
8. **Settings.** Put these in the local `.env` and in `upsert_envs`:
   `NEXT_PUBLIC_SHOP_MODE=live`, `APP_URL` and `SITE_URL` (the deployed address in
   `upsert_envs`, see Deploy step 1 in `AGENTS.md`; the local one in `.env`, without
   `SITE_URL`), `SHOP_NAME`, `SHOP_SHIPPING_FEE` and `SHOP_FREE_SHIPPING_THRESHOLD`
   when the owner gave them, and
   different long random values for `APP_AUTH_SECRET` and `ADMIN_AUTH_SECRET` if
   missing. Keep existing secrets, since changing them signs everyone out. Set the admin
   path with `pnpm admin:path` and register `NEXT_PUBLIC_ADMIN_BASE_PATH` too.
9. **Admin account.** The owner chooses the login ID and password. Follow
   `src/services/admin/.ai.md`; never invent or show them.
10. **Check, then publish.** Locally compare the home, one product and the admin product
    list with what you checked in step 3 (or the sample). Run `pnpm run validate` and
    `pnpm test`, commit, push, publish and open the live site.

## What to change for the business

Use only what the owner gave. Never invent years in business, reviews, awards,
certifications, origins or ingredients; leave out what is unknown and list it at the end.

| What | Where |
| --- | --- |
| Name, logo letters, one-line intro, contact, address, opening hours, business numbers, delivery note, 인스타그램, 유튜브 | `src/lib/shop-info.ts`. Header, first screen, footer, app name, tab titles and share text follow it. `wordmark` is the first line of a letter: `Dear <name>,` with the comma. |
| The animal's name and weight | `petInfo` in `src/lib/shop-info.ts`. Records and the first weight of the plan use it. For a cat or another animal also change 강아지 and 산책: `grep -rn "강아지\|산책" src --include=*.ts --include=*.tsx`. |
| Products, sizes, prices, stock | `items` in `src/lib/sample-shop/items.ts`. Replace the sample products; do not mix them with real ones. A sold-out size goes in `soldOut`, a price per size in `prices`. |
| Daily amount | `feeding` of each food in `items.ts`, copied from the package. `day`: grams a day by weight. `once`: pieces at a time by weight, with `maxTimes` a day. No table from the owner means no `feeding`: the product is then sold one at a time only. Sizes must read `1.6kg`, `400g` or `30개`. |
| Records | `trial` of each product. Only days and notes the owner gave. Without them leave `meals` and `notes` empty; the product simply has no record. `sponsored: true` for every sponsored product. |
| Delivery intervals, discount, terms | `subscribe` in `items.ts`. Intervals are 2, 3, 4 and 6 weeks; keep the ones the owner wants. `discount: 0` shows nothing. |
| Banners, home sections, postscript | `banners`, `sections`, `ps` in `items.ts`. They name product ids, so change them with the products. |
| 성분등록번호, 원료, 등록성분량, 제조업자, 소재 | `feedFacts` and `goodsFacts` in `items.ts`, or `facts` per product. A placeholder stays until the owner has confirmed the value. |
| Shipping fee and free-shipping threshold | `src/lib/sample-shop/shipping.ts` now, the two `SHOP_` settings in step 8 once live |
| Menu and page titles | `storefrontText` in `src/lib/ui-text.ts`, bottom tabs in `src/services/app/page/layout/app-tabs.ts`, `title` in `src/lib/seo/site-config.ts`, descriptions in the `page.tsx` files of `/products`, `/diary` and `/subscribe` |
| Colors | "가게 테마" `:root` at the top of `src/app/globals.css`, `themeColor` in `src/lib/pwa/config.ts`. `--sky` is the cloth behind the portrait and the footer: measure it from the photo. Keep text at 4.5:1 or more. |
| Photos | `public/sample/`, sizes in `pictureSize` of `items.ts`. The README table "사진" says how each place is shot. Products and records also need a 480px copy named `-s.webp`. Without photos of their animal, keep the sample ones, say plainly that they show an animal that does not exist, and give the owner the list of what to replace. |
| Favicon and app icon | `docs/brand/icon.html`, screenshot at 1024×1024, then `pnpm brand:icons <picture>` |
| Share image | `docs/brand/og.html`, screenshot at 1200×630 to `public/og.png` |

### Food copy, in this order

1. Never name an illness and never write that food or a treat treats, prevents or improves
   anything, whoever asks. A prescription diet is not sold here.
2. Search the copy once more:
   `grep -rnE "예방|치료|처방|면역|질환|알레르기|관절|비만|효능|효과|개선" src/lib/sample-shop`.
3. A record is one animal's experience. Keep the line that says so.

Tests and stories read the sample, so they follow these changes. If one fails after the
change, the sample broke a rule (a link to a missing product, a missing photo, a swatch
without its option); fix the sample, not the test.

## If something fails

| Problem | Do |
| --- | --- |
| `seed:catalog` stops | Check that both resources are `ready` and the migration ran, then run it again. It continues where it stopped and skips uploaded photos. |
| Photos point to an old storage | Remove `.agents/state/seed-photos.json` and run it again before any product is registered. |
| The shop is empty after switching | Step 7 did not finish. Take `NEXT_PUBLIC_SHOP_MODE` out, publish, finish step 7, then switch again. |
| The home or a product did not change on a rerun | Intended: saved homes and existing products are never overwritten. Edit them in the admin. |

## Tell the user

- What still uses the sample: photos, texts and details the owner did not give.
- The live shop looks like the one just checked. Give the full admin address and say where things are:
  상품과 SKU → 수정 for photos, options, prices and 상세페이지; 상품과 SKU → 카테고리 관리 for
  category names and photos; 재고 for stock; 정기배송 for who receives what and when; 연결 설정
  for banners, the products beside them, delivery intervals, the postscript and home sections.
  The feeding table and the record are in 상세페이지 of each product.
- Whatever is still a sample (prices, facts, stock, business details) must be replaced
  before selling. Each detail page says so at the bottom until the owner clears
  "맨 아래 안내".
- Deliveries need a separate Toss billing contract (자동결제). Until `TOSS_BILLING_CLIENT_KEY`,
  `TOSS_BILLING_SECRET_KEY` and `TOSS_BILLING_MID` are set, `/subscribe` shows the plan and says
  card registration is being prepared. Once set, register `POST /cron/bill-subscriptions`
  hourly with the same secret as the other cron paths and open one delivery as a test.
- Orders open only after payment is set up. Until then checkout says payment is being
  prepared. When asked, continue with "Payment continuation" in `AGENTS.md`.

## Do not

- Do not switch to live before step 7 succeeds: an empty database shows an empty shop.
- Do not edit `src/lib/sample-shop` to change a live shop. Use the admin.
- Do not delete `src/lib/sample-shop` or `public/sample`: stories and tests use them.
