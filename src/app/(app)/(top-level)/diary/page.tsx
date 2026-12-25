import { buildMetadata } from "@/lib/seo";
import { storefrontText as text } from "@/lib/ui-text";
import Diary from "@/services/app/page/diary";

export const metadata = buildMetadata({
  title: text.pages.diary,
  description:
    "며칠 먹었는지, 잘 먹었는지, 남겼는지. 강아지 올리브가 먹고 쓴 날을 적었어요.",
  path: "/diary",
});

export default function Page() {
  return <Diary />;
}
