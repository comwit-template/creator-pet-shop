import { buildMetadata } from "@/lib/seo";
import { storefrontText as text } from "@/lib/ui-text";
import Subscribe from "@/services/app/page/subscribe";

export const metadata = buildMetadata({
  title: text.pages.subscribe,
  description:
    "몸무게와 하루 횟수를 넣으면 한 봉지가 며칠 가는지 셈해 받는 주기를 정해 드려요.",
  path: "/subscribe",
});

export default function Page() {
  return <Subscribe />;
}
