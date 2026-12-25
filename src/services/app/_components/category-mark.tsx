import type { ImageAsset } from "@/lib/image";

/** 카테고리 이름 앞의 작은 사진. 관리자에서 사진을 넣은 카테고리에만 나온다. */
export function CategoryMark({
  image,
}: {
  image: ImageAsset | null | undefined;
}) {
  return image ? (
    <img
      className="do-category-mark"
      src={image.thumb ?? image.url}
      width={image.width}
      height={image.height}
      alt=""
    />
  ) : null;
}
