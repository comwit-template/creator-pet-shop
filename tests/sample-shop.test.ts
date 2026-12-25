import { existsSync, readFileSync } from "node:fs";
import sharp from "sharp";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { addDays, productDetailSchema } from "@/lib/commerce";
import {
  sampleCart,
  sampleCatalog,
  sampleData,
  sampleOrders,
  sampleSubscriptions,
} from "@/lib/sample-shop";
import { petInfo } from "@/lib/shop-info";
import { PICKS } from "@/lib/storefront";
import {
  bestPack,
  dailyFor,
  isFood,
  packAmount,
  recommend,
  unitOf,
} from "@/lib/feeding";
import { SETUP_PROMPT } from "@/lib/setup-prompt";
import { samplePhotos } from "../scripts/seed/catalog";

vi.mock("@/server/repository", () => ({}));

function browser(blocked = false) {
  const saved = new Map<string, string>();
  const localStorage = {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem(key: string, value: string) {
      if (blocked) throw new Error("storage is blocked");
      saved.set(key, value);
    },
  };
  vi.stubGlobal("window", { localStorage });
  vi.stubGlobal("localStorage", localStorage);
}
beforeEach(() => browser());
afterEach(() => vi.unstubAllGlobals());

const { products, categories, home } = sampleData;

it("links every banner, section, category and swatch to something that exists", async () => {
  const links = [
    "/products",
    ...categories.map((category) => "/products?category=" + category.id),
    ...products.map((product) => "/products/" + product.id),
  ];
  for (const banner of home.banners) expect(links).toContain(banner.href);
  for (const section of home.collections)
    expect(section.products.length).toBeGreaterThan(0);
  for (const category of categories)
    expect(products.some((p) => p.categoryId === category.id)).toBe(true);
  for (const product of products) {
    const values = product.skus.flatMap((sku) =>
      sku.options.map((option) => option.value),
    );
    for (const { value, image } of product.detail.swatches) {
      expect(values).toContain(value);
      if (image) expect(product.images.map((i) => i.url)).toContain(image);
    }
  }
  expect(new Set(products.map((p) => p.slug)).size).toBe(products.length);
});

it("has every picture file and stays inside the limits of the admin form", () => {
  for (const file of Object.values(samplePhotos()))
    expect(existsSync(file), file).toBe(true);
  const absolute = JSON.stringify(products.map((p) => p.detail)).replaceAll(
    '"/sample/',
    '"https://assets.invalid/',
  );
  for (const detail of JSON.parse(absolute))
    expect(productDetailSchema.parse(detail)).toEqual(detail);
});

it("puts four products beside every portrait and names the thing in it", () => {
  for (const { title, text, products: beside } of home.banners) {
    expect(title, text).toBeTruthy();
    expect(text).toBeTruthy();
    expect(beside, title).toHaveLength(PICKS);
  }
});

it("keeps every trial record honest about its own days", () => {
  for (const { name, detail } of products) {
    const { from, meals, notes } = detail.trial;
    // 기록이 없는 상품은 비워 둔다.
    if (!from && !meals.length && !notes.length) continue;
    expect(from, name).toMatch(/^2\d{3}-\d{2}-\d{2}$/);
    expect(notes.map(({ on }) => on)).toEqual(
      notes.map(({ on }) => on).toSorted(),
    );
    if (notes.length) expect(notes[0].on >= from, name).toBe(true);
    // 먹는 것만 하루하루 적고, 글은 먹인 날 안에 있다.
    if (!isFood(detail)) expect(meals, name).toEqual([]);
    if (meals.length && notes.length)
      expect(notes.at(-1)!.on <= addDays(from, meals.length), name).toBe(true);
  }
});

it("can plan a delivery for the shop's own dog with every food", () => {
  const { weeks } = home.subscribe;
  for (const { name, detail, skus } of products.filter((p) =>
    isFood(p.detail),
  )) {
    const { feeding } = detail;
    for (const { options } of skus)
      expect(packAmount(options, unitOf(feeding)), name).toBeGreaterThan(0);
    const daily = dailyFor(feeding, petInfo.kg, 2)!;
    const sku = bestPack(skus, feeding, daily.day, weeks)!;
    const pack = packAmount(sku.options, unitOf(feeding))!;
    const plan = recommend(pack, daily.day, weeks)!;
    expect(weeks, name).toContain(plan.weeks);
    expect(plan.days, name).toBeGreaterThanOrEqual(plan.weeks * 7);
  }
});

it("never promises that food prevents or cures anything", () => {
  expect(JSON.stringify(sampleData)).not.toMatch(
    /예방|치료|완치|처방|면역|질병|질환|알레르기|아토피|관절|슬개골|당뇨|비만|염증|효능|효과|개선/,
  );
});

it("uses each photo at the ratio of its place", async () => {
  for (const [url, file] of Object.entries(samplePhotos())) {
    const { width, height } = await sharp(file).metadata();
    const ratio = url.includes("banner")
      ? url.includes("-m.")
        ? 4 / 5
        : 16 / 9
      : /life|taste/.test(url)
        ? 4 / 5
        : 1;
    expect(width! / height!, url).toBeCloseTo(ratio, 1);
  }
});

it("starts, skips, restores and ends a delivery in the browser only", async () => {
  vi.useFakeTimers({ now: new Date("2027-01-01T03:00:00Z") });
  const food = products.find((p) => isFood(p.detail))!;
  const input = {
    skuId: food.skus[0].id,
    quantity: 2,
    weeks: 4,
    expectedTotal: 1,
  };
  expect(await sampleSubscriptions.start(input, null)).toBeNull();
  const [row] = await sampleSubscriptions.mine();
  expect(row).toMatchObject({ nextOn: "2027-01-29", quantity: 2, weeks: 4 });
  expect(row.total).toBeGreaterThanOrEqual(food.skus[0].price * 2);
  await sampleSubscriptions.skip(row.id);
  expect((await sampleSubscriptions.mine())[0]).toMatchObject({
    nextOn: "2027-02-26",
    skipped: true,
  });
  await sampleSubscriptions.unskip(row.id);
  expect((await sampleSubscriptions.mine())[0]).toMatchObject({
    nextOn: "2027-01-29",
    skipped: false,
  });
  // 날짜가 지나면 다음 결제일로 넘어간다.
  vi.setSystemTime(new Date("2027-02-01T03:00:00Z"));
  expect((await sampleSubscriptions.mine())[0].nextOn).toBe("2027-02-26");
  await sampleSubscriptions.cancel(row.id);
  expect(await sampleSubscriptions.mine()).toEqual([]);
  const goods = products.find((p) => !isFood(p.detail))!;
  await expect(
    sampleSubscriptions.start({ ...input, skuId: goods.skus[0].id }, null),
  ).rejects.toThrow("받을 수 없는");
  vi.useRealTimers();
});

it("filters by category and searches names without spaces", async () => {
  const find = async (search: string, categoryId?: string) =>
    (
      await sampleCatalog.findAll(
        { search, categoryId, status: "" },
        { page: 1, limit: 50 },
      )
    ).items;
  const [first] = products;
  expect(
    (await find(first.name.replaceAll(" ", ""))).map((p) => p.id),
  ).toContain(first.id);
  expect(await find("", first.categoryId!)).toEqual(
    products.filter((p) => p.categoryId === first.categoryId),
  );
  expect(await sampleCatalog.find("없는 상품")).toBeNull();
});

it.each([
  ["saved", false],
  ["blocked", true],
])(
  "keeps the cart and orders in the browser when storage is %s",
  async (_name, blocked) => {
    browser(blocked);
    await sampleCart.setQuantity(products[0].skus[0].id, 2);
    const cart = await sampleCart.find();
    expect(cart.items).toMatchObject([
      { productId: products[0].id, quantity: 2, purchasable: true },
    ]);
    expect(cart.total).toBe(cart.subtotal + cart.shippingFee);
    await expect(
      sampleCart.setQuantity(products[0].skus[0].id, 1000),
    ).rejects.toThrow("까지 담을 수 있어요");

    const id = await sampleOrders.place();
    expect((await sampleCart.find()).items).toEqual([]);
    expect(await sampleOrders.find(id)).toMatchObject({
      total: cart.total,
      paymentLabel: "결제 없음",
      items: [{ name: products[0].name, quantity: 2 }],
    });
    await expect(sampleOrders.place()).rejects.toThrow("장바구니");
  },
);

it("shows the same setup message in the admin guide, README and AGENTS", () => {
  for (const file of ["README.md", "AGENTS.md"]) {
    // 인용 표시와 들여쓰기만 떼고 줄까지 비교한다.
    const text = readFileSync(file, "utf8").replaceAll(/^ *> ?/gm, "");
    expect(text, file).toContain(SETUP_PROMPT);
  }
  // 작업 화면의 입력칸에 그대로 들어간다. 채울 빈칸이 줄마다 하나씩 있어야 한다.
  expect(SETUP_PROMPT.length).toBeLessThanOrEqual(1000);
  const blanks = SETUP_PROMPT.split("\n").filter((line) => line.endsWith(":"));
  expect(blanks.length).toBeGreaterThanOrEqual(5);
  expect(blanks.length).toBeLessThanOrEqual(8);
});
