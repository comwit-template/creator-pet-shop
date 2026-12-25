"use client";
import { formatMoney, type CartView } from "@/lib/commerce";
import { commerceText } from "@/lib/ui-text";
import { Shot } from "@/services/app/_components/shot";

/** 주문서의 상품과 배송비. 실제 주문서와 견본 주문서가 함께 쓴다. */
export function OrderLines({
  items,
  shippingFee,
}: Pick<CartView, "items" | "shippingFee">) {
  return (
    <>
      {items.map((line) => (
        <div key={line.skuId} className="do-order-line">
          <Shot image={line.image} className="do-thumb" />
          <span className="flex-1">
            {line.name}
            <small className="block text-muted-foreground">
              {line.optionLabel === commerceText.defaultOption
                ? `${line.quantity}개`
                : `${line.optionLabel} × ${line.quantity}`}
            </small>
          </span>
          <b>{formatMoney(line.unitPrice * line.quantity)}</b>
        </div>
      ))}
      <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
        배송비<b>{shippingFee ? formatMoney(shippingFee) : "무료"}</b>
      </div>
    </>
  );
}
