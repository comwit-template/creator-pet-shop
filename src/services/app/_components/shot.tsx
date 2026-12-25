"use client";
import type { ImageAsset } from "@/lib/image";
import { cn } from "@/lib/utils/cn";

/** 정사각 상품 사진. 바탕이 모두 같은 하늘색 천이라 맞붙여도 한 장처럼 이어진다. */
export function Shot({
  image,
  eager,
  className,
}: {
  image: ImageAsset | null | undefined;
  eager?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("do-shot", className)} aria-hidden="true">
      {image && (
        <img
          src={image.thumb ?? image.url}
          width={image.width}
          height={image.height}
          alt=""
          loading={eager ? "eager" : "lazy"}
          decoding="async"
        />
      )}
    </span>
  );
}
