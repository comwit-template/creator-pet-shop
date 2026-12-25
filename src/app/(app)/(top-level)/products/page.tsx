import { buildMetadata } from "@/lib/seo";
import Products from "@/services/app/page/products";

export const metadata = buildMetadata({
  title: "전체 상품",
  description: "강아지 올리브가 먹어 보고 써 본 밥, 간식, 산책과 집 물건이에요.",
  path: "/products",
});

export default function Page() {
  return <Products />;
}
