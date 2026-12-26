import type { Meal } from "@/lib/commerce";

/**
 * 견본 상점의 내용. 연결하기 전에는 이 파일을 고치면 화면이 바뀌고, `pnpm seed:catalog` 가 그대로 DB 로 옮긴다.
 * 사진은 `public/sample/` 에 두고 확장자까지 적는다. 카테고리와 상품의 `id` 는 주소로도 쓰므로 영문 소문자, 숫자, 하이픈만 쓴다.
 */
type Option = { name: string; values: string[] };
export type SampleItem = {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  images: string[];
  /** 옵션마다 값을 모두 곱해 SKU 를 만든다. 비우면 옵션 없는 상품 하나다. */
  options?: Option[];
  /** 옵션 조합마다 값이 다를 때. 값을 `/` 로 잇고, 싼 것부터 적는다. */
  prices?: Record<string, number>;
  /** 품절로 보일 옵션 조합. 값을 `/` 로 잇는다. */
  soldOut?: string[];
  /** 옵션 값에 붙이는 색과 사진. */
  swatches?: { value: string; color?: string; image?: string }[];
  /** 급여표. 있으면 정기배송으로 받을 수 있다. 용량 옵션은 1.6kg, 400g, 30개처럼 적는다. */
  feeding?: {
    basis: "day" | "once";
    maxTimes?: number;
    guide: [kg: number, amount: number][];
  };
  /** 먹여 보거나 써 본 기록. `meals` 는 첫날부터 하루에 하나씩이다. */
  trial: {
    from: string;
    meals?: Meal[];
    text: string;
    image?: string;
    notes: [on: string, text: string][];
  };
  /** 협찬 받은 상품. */
  sponsored?: boolean;
  scenes?: { image: string; title: string; text: string }[];
  facts?: [name: string, value: string][];
  table?: { title: string; columns: string[]; rows: string[][] };
};

/** 견본 사진의 크기. 종류는 파일 이름의 앞과 끝으로 안다. */
export function pictureSize(file: string): [width: number, height: number] {
  if (/^banner.+-m\./.test(file)) return [1080, 1350];
  if (file.startsWith("banner")) return [1920, 1080];
  if (file.startsWith("life") || file.startsWith("taste")) return [1080, 1350];
  return [1000, 1000];
}

export const categories: { id: string; name: string; image?: string }[] = [
  { id: "meal", name: "밥" },
  { id: "treat", name: "간식" },
  { id: "walk", name: "산책" },
  { id: "home", name: "집" },
];

/** 정기배송 규칙. `discount` 는 상품 금액에서 깎는 % 이고 0 이면 화면에 나오지 않는다. */
export const subscribe = {
  open: true,
  weeks: [2, 3, 4, 6],
  discount: 0,
  terms:
    "신청일에 첫 회차 금액을 결제하고 이후 선택한 배송 주기마다 같은 금액을 자동 결제합니다. 다음 결제일 전날까지 한 회차를 건너뛰거나 해지할 수 있습니다.",
};
export const ps = "간식은 하나 남겨 뒀어.";

const some = "some";
const none = "none";
const days = (count: number, except: Record<number, Meal> = {}): Meal[] =>
  Array.from({ length: count }, (_, index) => except[index + 1] ?? "all");

const feedFacts = (size: string): [string, string][] => [["용량", size]];
const goodsFacts = (
  size: string,
  ...rest: [name: string, value: string][]
): [name: string, value: string][] => [["크기", size], ...rest];

const bowlScene = {
  image: "life-bowl.webp",
  title: "아침 급여",
  text: "식사와 함께 물도 새로 갈아 줍니다.",
};
const walkScene = {
  image: "life-walk.webp",
  title: "해 지기 전에 한 바퀴",
  text: "골목 끝 은행나무까지 갔다가 돌아와요.",
};
const napScene = {
  image: "life-nap.webp",
  title: "낮잠은 창가에서",
  text: "볕이 드는 자리를 따라 하루에 세 번 옮겨 다녀요.",
};
const doorScene = {
  image: "life-door.webp",
  title: "현관에서 기다리는 중",
  text: "목줄을 들면 먼저 가서 앉아 있어요.",
};

export const items: SampleItem[] = [
  {
    id: "chicken-barley",
    name: "닭고기 보리밥 사료",
    category: "meal",
    price: 26000,
    options: [{ name: "용량", values: ["1.6kg", "4kg"] }],
    prices: { "1.6kg": 26000, "4kg": 58000 },
    description:
      "닭고기와 보리로 만든 사료입니다. 알갱이는 새끼손톱 정도 크기이며, 한 봉지에 1.6kg 또는 4kg입니다.",
    images: ["chicken-barley.webp"],
    feeding: {
      basis: "day",
      guide: [
        [2, 45],
        [5, 85],
        [7, 110],
        [10, 145],
        [15, 195],
        [20, 240],
        [30, 325],
      ],
    },
    trial: {
      from: "2026-11-02",
      meals: days(28, { 1: some, 2: some, 5: some, 13: none, 14: some }),
      text: "처음 이틀은 남기고 사흘째 그릇을 비웠어요.",
      image: "note-bowl.webp",
      notes: [
        ["2026-11-02", "먹던 밥에 반만 섞어 줬다. 새 알갱이만 골라 남겼다."],
        ["2026-11-04", "처음으로 다 먹었다. 그릇을 코로 밀고 다녔다."],
        ["2026-11-14", "하루 종일 안 먹었다. 전날 고구마를 많이 먹었다."],
        ["2026-11-29", "28일째. 이제 봉지 소리만 나도 온다."],
      ],
    },
    scenes: [
      {
        image: "taste-grain.webp",
        title: "닭고기와 보리",
        text: "알갱이에 보리 껍질이 섞여 있습니다.",
      },
      bowlScene,
    ],
    facts: feedFacts("1.6kg, 4kg"),
  },
  {
    id: "salmon-potato",
    name: "연어 감자 사료",
    category: "meal",
    price: 29000,
    options: [{ name: "용량", values: ["1.6kg", "4kg"] }],
    prices: { "1.6kg": 29000, "4kg": 65000 },
    description:
      "연어와 감자로 만든 사료입니다. 구운 생선 향이 나며, 한 봉지에 1.6kg 또는 4kg입니다.",
    images: ["salmon-potato.webp"],
    feeding: {
      basis: "day",
      guide: [
        [2, 50],
        [5, 90],
        [7, 116],
        [10, 150],
        [15, 205],
        [20, 250],
        [30, 340],
      ],
    },
    trial: {
      from: "2026-12-01",
      meals: days(18, { 1: none, 2: some, 3: some, 4: some, 9: some }),
      text: "첫날은 먹지 않았고 닷새째 처음 다 먹었어요.",
      image: "note-left.webp",
      notes: [
        ["2026-12-01", "냄새만 맡고 돌아섰다."],
        ["2026-12-03", "따뜻한 물을 조금 부어 주니 반은 먹었다."],
        ["2026-12-05", "물 없이도 다 먹었다."],
      ],
    },
    scenes: [bowlScene],
    facts: feedFacts("1.6kg, 4kg"),
  },
  {
    id: "sweet-potato-chew",
    name: "고구마 말랭이",
    category: "treat",
    price: 12000,
    options: [{ name: "용량", values: ["30개", "60개"] }],
    prices: { "30개": 12000, "60개": 22000 },
    description:
      "고구마만 썰어 말린 간식입니다. 겉은 질기고 속은 쫀득합니다. 30개입과 60개입 중에서 고를 수 있습니다.",
    images: ["sweet-potato-chew.webp"],
    feeding: {
      basis: "once",
      maxTimes: 2,
      guide: [
        [3, 1],
        [10, 2],
        [20, 3],
        [30, 4],
      ],
    },
    trial: {
      from: "2026-11-09",
      meals: days(14),
      text: "14일 동안 하나도 남기지 않았어요.",
      image: "note-chew.webp",
      notes: [
        ["2026-11-09", "한 개를 7분 동안 씹었다."],
        ["2026-11-13", "두 개를 줬더니 저녁밥을 남겼다. 하루 한 개로 줄였다."],
      ],
    },
    scenes: [
      {
        image: "taste-sweet-potato.webp",
        title: "고구마 하나",
        text: "고구마 조각마다 두께가 조금씩 다릅니다.",
      },
    ],
    facts: feedFacts("30개, 60개"),
  },
  {
    id: "duck-strip",
    name: "오리 안심 말랭이",
    category: "treat",
    price: 15000,
    options: [{ name: "용량", values: ["20개", "40개"] }],
    prices: { "20개": 15000, "40개": 28000 },
    soldOut: ["40개"],
    description:
      "결을 따라 길게 찢을 수 있는 오리 안심 간식입니다. 한 봉지에 20개 또는 40개가 들어 있습니다.",
    images: ["duck-strip.webp"],
    feeding: {
      basis: "once",
      maxTimes: 2,
      guide: [
        [5, 1],
        [15, 2],
        [30, 3],
      ],
    },
    trial: {
      from: "2026-12-07",
      meals: days(10, { 6: some }),
      text: "열흘 중 하루는 먹다 남겼어요.",
      notes: [
        ["2026-12-07", "포장을 뜯기도 전에 앉아 있었다."],
        ["2026-12-12", "먹다가 방석 밑에 넣어 뒀다."],
      ],
    },
    sponsored: true,
    scenes: [doorScene],
    facts: feedFacts("20개, 40개"),
  },
  {
    id: "oat-biscuit",
    name: "귀리 비스킷",
    category: "treat",
    price: 14000,
    options: [{ name: "용량", values: ["60개"] }],
    description:
      "소금과 설탕을 넣지 않고 구운 동전 크기의 비스킷입니다. 한 봉지에 60개가 들어 있습니다.",
    images: ["oat-biscuit.webp"],
    feeding: {
      basis: "once",
      maxTimes: 3,
      guide: [
        [3, 1],
        [8, 2],
        [15, 3],
        [30, 5],
      ],
    },
    trial: {
      from: "2026-10-19",
      meals: days(14, { 1: some, 8: some }),
      text: "첫날에는 반만 먹었어요.",
      image: "note-tin.webp",
      notes: [
        ["2026-10-19", "처음에는 굴리고 놀다가 반만 먹었다."],
        ["2026-10-26", "눅눅해진 것은 뱉었다. 통에 옮겨 담았다."],
      ],
    },
    scenes: [bowlScene],
    facts: feedFacts("60개"),
  },
  {
    id: "rope-leash",
    name: "면 밧줄 산책 줄",
    category: "walk",
    price: 38000,
    options: [{ name: "색", values: ["올리브", "생성"] }],
    swatches: [
      { value: "올리브", color: "#6b6b3a" },
      { value: "생성", color: "#e4dcc6" },
    ],
    description:
      "길이 150cm, 굵기 1.2cm의 면 밧줄입니다. 무게는 180g이며 올리브와 생성(내추럴) 두 가지 색상입니다.",
    images: ["rope-leash.webp"],
    trial: {
      from: "2026-09-01",
      text: "산책 줄 손잡이의 변화",
      image: "note-walk.webp",
      notes: [
        ["2026-09-01", "새 줄이라 뻣뻣했다. 물에 담갔다 말렸다."],
        ["2026-10-15", "비를 맞았다. 하루 말리니 괜찮았다."],
        ["2026-12-03", "손잡이 안쪽이 조금 반질반질해졌다."],
      ],
    },
    scenes: [walkScene, doorScene],
    facts: goodsFacts("길이 150cm, 굵기 1.2cm", ["무게", "180g"]),
  },
  {
    id: "leather-collar",
    name: "가죽 목줄",
    category: "walk",
    price: 32000,
    options: [{ name: "크기", values: ["S", "M", "L"] }],
    soldOut: ["L"],
    description:
      "폭 1.8cm의 가죽 목줄입니다. 목둘레에 맞춰 S(22–28cm), M(27–35cm), L(34–44cm) 중에서 골라 주세요.",
    images: ["leather-collar.webp"],
    trial: {
      from: "2026-08-20",
      text: "목둘레 31cm인 올리브의 M 착용 기록",
      notes: [
        ["2026-08-20", "M을 채웠다. 손가락 두 개가 들어간다."],
        ["2026-11-20", "색이 진해졌다. 크림은 한 번 발랐다."],
      ],
    },
    scenes: [walkScene],
    facts: goodsFacts("폭 1.8cm"),
    table: {
      title: "목둘레",
      columns: ["크기", "목둘레", "올리브"],
      rows: [
        ["S", "22–28cm", ""],
        ["M", "27–35cm", "31cm"],
        ["L", "34–44cm", ""],
      ],
    },
  },
  {
    id: "walk-pouch",
    name: "산책 주머니",
    category: "walk",
    price: 24000,
    description:
      "산책 줄에 걸 수 있는 11 × 14cm 주머니입니다. 배변 봉투와 간식을 함께 담을 수 있습니다.",
    images: ["walk-pouch.webp"],
    trial: {
      from: "2026-10-05",
      text: "산책 준비와 똑딱이 소리",
      notes: [["2026-10-05", "똑딱이 소리를 하루 만에 외웠다."]],
    },
    scenes: [doorScene],
    facts: goodsFacts("11 × 14cm"),
  },
  {
    id: "knit-scarf",
    name: "올리브 뜨개 목도리",
    category: "walk",
    price: 28000,
    options: [{ name: "크기", values: ["S", "M"] }],
    description:
      "목에 한 번 두르고 끝을 구멍에 끼우는 목도리입니다. 길이는 S 48cm, M 60cm입니다.",
    images: ["knit-scarf.webp"],
    trial: {
      from: "2026-11-15",
      text: "목도리 첫 착용과 손세탁",
      notes: [
        ["2026-11-15", "처음엔 뒷발로 긁었다. 산책을 나가니 잊었다."],
        ["2026-12-08", "손빨래했다. 줄지 않았다."],
      ],
    },
    scenes: [walkScene],
    facts: goodsFacts("S 48cm, M 60cm"),
  },
  {
    id: "stone-bowl",
    name: "도자기 밥그릇",
    category: "home",
    price: 34000,
    options: [{ name: "크기", values: ["작은 것", "큰 것"] }],
    prices: { "작은 것": 34000, "큰 것": 42000 },
    description:
      "바닥이 완만하고 묵직한 도자기 그릇입니다. 지름은 작은 그릇 15cm, 큰 그릇 19cm입니다.",
    images: ["stone-bowl.webp"],
    trial: {
      from: "2026-10-01",
      text: "스테인리스에서 도자기로 바꾼 날",
      image: "note-bowl.webp",
      notes: [
        ["2026-10-01", "스테인리스 그릇을 치우고 바꿨다."],
        ["2026-11-10", "식기세척기에 매일 넣는다. 유약은 그대로다."],
      ],
    },
    scenes: [bowlScene],
    facts: goodsFacts("작은 것 지름 15cm, 큰 것 지름 19cm"),
  },
  {
    id: "wood-scoop",
    name: "나무 밥숟가락",
    category: "home",
    price: 16000,
    description:
      "길이 17cm의 나무 숟가락입니다. 사료 한 숟가락은 약 55g으로, 알갱이 크기에 따라 달라질 수 있습니다.",
    images: ["wood-scoop.webp"],
    trial: {
      from: "2026-11-02",
      text: "한 숟가락에 담기는 사료 무게",
      notes: [["2026-11-02", "열 번 떠서 재 봤다. 53g에서 58g 사이였다."]],
    },
    scenes: [bowlScene],
    facts: goodsFacts("길이 17cm"),
  },
  {
    id: "treat-tin",
    name: "간식 통",
    category: "home",
    price: 26000,
    description:
      "지름 12cm, 높이 14cm의 양철통입니다. 뚜껑이 꼭 맞아 비스킷이나 말랭이를 담기 좋습니다.",
    images: ["treat-tin.webp"],
    trial: {
      from: "2026-10-26",
      text: "귀리 비스킷을 담아 본 날",
      image: "note-tin.webp",
      notes: [["2026-10-26", "귀리 비스킷 60개가 딱 들어갔다."]],
    },
    scenes: [napScene],
    facts: goodsFacts("지름 12cm, 높이 14cm"),
  },
  {
    id: "wool-blanket",
    name: "양모 담요",
    category: "home",
    price: 58000,
    options: [{ name: "색", values: ["하늘", "올리브"] }],
    swatches: [
      { value: "하늘", color: "#b4c6cd" },
      { value: "올리브", color: "#6b6b3a" },
    ],
    description:
      "소파나 차에 펴기 좋은 90 × 120cm 양모 담요입니다. 하늘색과 올리브색이 있습니다.",
    images: ["wool-blanket.webp"],
    trial: {
      from: "2026-11-20",
      text: "소파에 깐 담요와 발톱 자국",
      image: "note-nap.webp",
      notes: [
        ["2026-11-20", "소파에 깔자마자 올라왔다."],
        ["2026-12-15", "발톱에 올이 한 번 걸렸다. 잘라 냈다."],
      ],
    },
    scenes: [napScene],
    facts: goodsFacts("90 × 120cm"),
  },
  {
    id: "floor-cushion",
    name: "낮잠 방석",
    category: "home",
    price: 72000,
    options: [{ name: "크기", values: ["M", "L"] }],
    prices: { M: 72000, L: 89000 },
    description:
      "가장자리가 낮고 지퍼로 겉감을 벗겨 세탁할 수 있습니다. M은 60 × 45cm, L은 80 × 60cm입니다.",
    images: ["floor-cushion.webp"],
    trial: {
      from: "2026-10-11",
      text: "방석에 처음 올라간 날",
      notes: [
        ["2026-10-11", "첫날은 옆 바닥에서 잤다."],
        ["2026-10-14", "입던 티셔츠를 깔아 주니 올라갔다."],
      ],
    },
    scenes: [napScene],
    facts: goodsFacts("M 60 × 45cm, L 80 × 60cm"),
  },
  {
    id: "paw-towel",
    name: "발 닦는 수건",
    category: "home",
    price: 18000,
    description: "양쪽 주머니에 손을 넣어 발을 감싸 닦는 30 × 70cm 수건입니다.",
    images: ["paw-towel.webp"],
    trial: {
      from: "2026-09-18",
      text: "산책 후 뒷발 닦기",
      notes: [["2026-09-18", "뒷발은 아직 싫어한다."]],
    },
    scenes: [doorScene],
    facts: goodsFacts("30 × 70cm"),
  },
  {
    id: "wool-ball",
    name: "양모 공",
    category: "home",
    price: 13000,
    description:
      "양모를 단단하게 뭉친 지름 6cm 공입니다. 바닥에 떨어질 때 소리가 작습니다.",
    images: ["wool-ball.webp"],
    trial: {
      from: "2026-10-22",
      text: "소파 밑으로 들어간 공",
      notes: [["2026-10-22", "소파 밑으로 네 번 들어갔다."]],
    },
    scenes: [napScene],
    facts: goodsFacts("지름 6cm"),
  },
];

/** 첫 화면. 자리와 빛과 강아지는 그대로이고 곁에 놓인 물건만 바뀐다. 상품 넷이 사진 옆에 세로로 붙는다. */
export const banners: {
  image: string;
  mobileImage?: string;
  alt: string;
  title: string;
  text: string;
  href: string;
  items: string[];
}[] = [
  {
    image: "banner-leash.webp",
    mobileImage: "banner-leash-m.webp",
    alt: "하늘색 천 앞 나무 스툴에 앉은 강아지 올리브와 산책 줄",
    title: "산책 줄",
    text: "오늘은 골목 끝까지 가 보자.",
    href: "/products?category=walk",
    items: ["rope-leash", "leather-collar", "walk-pouch", "knit-scarf"],
  },
  {
    image: "banner-bowl.webp",
    mobileImage: "banner-bowl-m.webp",
    alt: "하늘색 천 앞 나무 스툴에 앉은 강아지 올리브와 도자기 그릇",
    title: "밥그릇",
    text: "천천히 먹어. 아무도 안 뺏어.",
    href: "/products?category=meal",
    items: ["chicken-barley", "salmon-potato", "stone-bowl", "wood-scoop"],
  },
  {
    image: "banner-blanket.webp",
    mobileImage: "banner-blanket-m.webp",
    alt: "하늘색 천 앞 나무 스툴에 앉은 강아지 올리브와 담요",
    title: "담요",
    text: "먼저 자. 불은 내가 끌게.",
    href: "/products?category=home",
    items: ["wool-blanket", "floor-cushion", "paw-towel", "wool-ball"],
  },
  {
    image: "banner-tin.webp",
    mobileImage: "banner-tin-m.webp",
    alt: "하늘색 천 앞 나무 스툴에 앉은 강아지 올리브와 간식 통",
    title: "간식 통",
    text: "하나만이야. 정말 하나만.",
    href: "/products?category=treat",
    items: ["treat-tin", "oat-biscuit", "sweet-potato-chew", "duck-strip"],
  },
];

export const sections: { title: string; image?: string; items: string[] }[] = [
  {
    title: "매일 쓰는 것",
    items: [
      "chicken-barley",
      "rope-leash",
      "sweet-potato-chew",
      "stone-bowl",
      "wool-blanket",
      "oat-biscuit",
      "knit-scarf",
      "treat-tin",
      "salmon-potato",
      "leather-collar",
      "floor-cushion",
      "duck-strip",
    ],
  },
  {
    title: "나가는 날",
    image: "life-walk.webp",
    items: ["rope-leash", "walk-pouch", "knit-scarf", "paw-towel"],
  },
  {
    title: "집에 있는 날",
    image: "life-nap.webp",
    items: ["wool-blanket", "floor-cushion", "wool-ball", "treat-tin"],
  },
];
