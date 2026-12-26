"use client";
import { lasts, packAmount, unitOf } from "@/lib/feeding";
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
  daily,
  disabled,
  onSelect,
}: {
  product: ProductView;
  selected?: string;
  daily?: number;
  disabled?: boolean;
  onSelect(sku: SkuView): void;
}) {
  return (
    <div className="do-options">
      {product.skus.map((sku) => {
        const soldOut = !sku.active || sku.available < 1;
        const pack =
          daily && packAmount(sku.options, unitOf(product.detail.feeding));
        const days = daily && pack ? lasts(pack, daily) : null;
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
              {days !== null && (
                <small>{days ? `약 ${days}일분` : "하루 미만"}</small>
              )}
            </span>
            <span>{soldOut ? "품절" : sku.priceLabel}</span>
          </Button>
        );
      })}
    </div>
  );
}
