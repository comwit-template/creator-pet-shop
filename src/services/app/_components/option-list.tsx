"use client";
import type { ProductView, SkuView } from "@/lib/commerce";
import { Button } from "@/lib/components/ui/button";

const swatchColor = (product: ProductView, sku: SkuView) =>
  product.detail.swatches.find(
    ({ value, color }) =>
      color && sku.options.some((option) => option.value === value),
  )?.color;

/** 옵션 하나가 한 줄. 이름은 왼쪽, 가격은 오른쪽 끝에 둔다. */
export function OptionList({
  product,
  selected,
  disabled,
  onSelect,
}: {
  product: ProductView;
  selected?: string;
  disabled?: boolean;
  onSelect(sku: SkuView): void;
}) {
  return (
    <div className="do-options">
      {product.skus.map((sku) => {
        const soldOut = !sku.active || sku.available < 1;
        const color = swatchColor(product, sku);
        return (
          <Button
            key={sku.id}
            variant="plain"
            size="none"
            aria-pressed={
              selected === undefined ? undefined : selected === sku.id
            }
            disabled={soldOut || disabled}
            onClick={() => onSelect(sku)}
          >
            <span>
              {color && <i aria-hidden="true" style={{ background: color }} />}
              {sku.optionLabel || sku.code}
            </span>
            <span>{soldOut ? "품절" : sku.priceLabel}</span>
          </Button>
        );
      })}
    </div>
  );
}
