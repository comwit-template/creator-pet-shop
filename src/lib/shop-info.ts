/** 가게 이름과 정보. 화면 제목, 앱 이름, 공유 문구, 하단 정보가 모두 여기서 나온다. 판매를 시작하기 전에 실제 정보로 바꾼다. */
export const shopInfo = {
  name: "디어올리브",
  /** 머리글, 첫 화면, 하단에 글자 그대로 나오는 로고. 편지의 첫 줄이라 쉼표까지 쓴다. */
  wordmark: "Dear Olive,",
  /** 검색 결과와 공유 미리보기에 나오는 한 문장. */
  description:
    "강아지 올리브와 사는 사람이 직접 먹여 보고 써 본 것만 파는 가게. 몸무게로 정기배송 주기를 정해 드려요.",
  company: "디어올리브",
  owner: "홍길동",
  businessNumber: "000-00-00000",
  mailOrderNumber: "0000-지역-0000",
  address: "가게 주소",
  /** 하단에 나온다. 비우면 나오지 않는다. */
  hours: "평일 10:00–17:00",
  /** 배송 안내. 상품 상세의 구매 버튼 아래에 나온다. 배송비를 바꾸면(`sampleShipping`, `SHOP_SHIPPING_FEE`) 함께 고친다. 비우면 나오지 않는다. */
  delivery: "3,000원, 5만 원 이상 무료",
  phone: "010-0000-0000",
  email: "hello@example.com",
  /** 하단에 나온다. 주소를 비우면 나오지 않는다. */
  instagram: "",
  youtube: "",
} as const;

/** 함께 사는 아이. 기록마다 이름과 몸무게가 나오고, 주기 계산의 첫 몸무게로도 쓴다. */
export const petInfo = { name: "올리브", kg: 7 } as const;
