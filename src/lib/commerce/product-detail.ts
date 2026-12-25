import { z } from "zod";
import { imageSchema } from "./image";

const cell = z.string().trim().max(40);
const day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine(
    (value) => new Date(`${value}T00:00:00Z`).toJSON()?.startsWith(value),
    "날짜를 확인해주세요.",
  );

/** 하루치 그릇. 다 먹음, 남김, 안 먹음. */
export const mealSchema = z.enum(["all", "some", "none"]);
export type Meal = z.infer<typeof mealSchema>;

/**
 * 급여표. 상품마다 관리자에서 넣고, 정기배송 주기를 이 표로 셈한다. `guide` 가 비면 먹는 상품이 아니다.
 * - `day`  : 몸무게별 하루 권장량(g). 하루 횟수는 한 번에 줄 양만 나눈다.
 * - `once` : 몸무게별 한 번에 주는 개수. 하루 횟수를 곱하고 `maxTimes` 를 넘지 않는다.
 */
const feedingSchema = z.object({
  basis: z.enum(["day", "once"]).default("day"),
  maxTimes: z.number().int().min(1).max(5).default(4),
  guide: z
    .array(
      z.object({
        kg: z.number().positive().max(100),
        amount: z.number().positive().max(2000),
      }),
    )
    .max(12)
    .default([]),
});
/** 먹여 보거나 써 본 기록. `meals` 는 `from` 부터 하루에 하나씩이다. */
const trialSchema = z.object({
  from: day.or(z.literal("")).default(""),
  meals: z.array(mealSchema).max(42).default([]),
  /** 기록을 한 문장으로 줄인 말. */
  text: z.string().trim().max(80).default(""),
  image: imageSchema.optional(),
  notes: z
    .array(z.object({ on: day, text: z.string().trim().min(1).max(160) }))
    .max(12)
    .default([]),
});
const emptyFeeding = () => feedingSchema.parse({});
const emptyTrial = () => trialSchema.parse({});

/**
 * 상품 상세페이지의 본문. 상품마다 `products.detail` 에 JSON 으로 저장하고 관리자에서 고친다.
 * 모든 칸은 비워 둘 수 있고, 비운 칸은 화면에 나오지 않는다.
 */
export const productDetailSchema = z.object({
  feeding: feedingSchema.default(emptyFeeding),
  trial: trialSchema.default(emptyTrial),
  /** 협찬 받은 상품. 카드, 상세, 기록에 모두 표시한다. */
  sponsored: z.boolean().default(false),
  /** 큰 사진과 짧은 글. 위에서부터 이어진다. */
  scenes: z
    .array(
      z.object({
        image: imageSchema,
        title: z.string().trim().max(60).default(""),
        text: z.string().trim().max(300).default(""),
      }),
    )
    .max(12)
    .default([]),
  /** 옵션 값(예: 검정)에 붙이는 색과 사진. `value` 는 SKU 옵션 값과 같고 `image` 는 이 상품 사진 중 하나의 주소다. */
  swatches: z
    .array(
      z.object({
        value: z.string().trim().min(1).max(60),
        color: z
          .string()
          .regex(/^#[0-9a-f]{6}$/i)
          .optional(),
        image: z.string().optional(),
      }),
    )
    .max(20)
    .default([]),
  /** 소재, 원료, 보관처럼 이름과 값으로 적는 정보. */
  facts: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(30),
        value: z.string().trim().min(1).max(200),
      }),
    )
    .max(20)
    .default([]),
  /** 크기처럼 여러 줄로 비교하는 표. */
  table: z
    .object({
      title: z.string().trim().max(40).default(""),
      columns: z.array(cell).max(8).default([]),
      rows: z.array(z.array(cell).max(8)).max(20).default([]),
    })
    .default({ title: "", columns: [], rows: [] }),
  /** 맨 아래에 작게 나오는 안내. */
  notice: z.string().trim().max(300).default(""),
});
export type ProductDetail = z.infer<typeof productDetailSchema>;
export const emptyProductDetail = (): ProductDetail =>
  productDetailSchema.parse({});
