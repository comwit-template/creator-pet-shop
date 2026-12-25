"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { formatMoney, type ProductView, type SkuView } from "@/lib/commerce";
import { shopInfo } from "@/lib/shop-info";
import { isFood } from "@/lib/feeding";
import { storefrontText as text } from "@/lib/ui-text";
import { OptionList } from "@/services/app/_components/option-list";
import { useCart } from "@/services/app/state/cart";
import { useUser } from "@/services/app/state/user";
import { fromPrice } from "@/services/app/_components/product-card";
import { Stepper } from "@/services/app/_components/stepper";
import { Button } from "@/lib/components/ui/button";
import { Alert } from "@/lib/components/ui/alert";
import {
  BottomSheet,
  BottomSheetContent,
  BottomSheetHeader,
  BottomSheetTitle,
} from "@/lib/components/ui/bottom-sheet";

/** 가장 싼 것부터, 지금 살 수 있는 것을 고른다. */
const buyableSku = (product: ProductView): SkuView | undefined =>
  product.skus.find((sku) => sku.active && sku.available > 0);

export function Purchase({
  product,
  mobile,
  onSelect,
}: {
  product: ProductView;
  mobile: boolean;
  onSelect?(sku: SkuView): void;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [skuId, setSkuId] = useState(() => buyableSku(product)?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const cart = useCart((s) => ({
    busy: s.isSaving,
    error: s.error,
    actions: s.actions,
  }));
  const me = useUser((s) => s.me.data);
  const sku = product.skus.find((item) => item.id === skuId);
  const canBuy = Boolean(buyableSku(product));
  const blocked =
    !sku || !sku.active || cart.busy || quantity > Math.min(99, sku.available);
  async function submit(buy: boolean) {
    if (!sku || blocked) return;
    if (await cart.actions.add(sku.id, quantity)) {
      setAdded(true);
      setOpen(false);
      if (buy) router.push("/cart");
    }
  }
  const addedNote = added && (
    <p role="status" className="do-added">
      장바구니에 담았어요. <Link href="/cart">장바구니 보기</Link>
    </p>
  );
  const options = (
    <div className="shop-options">
      {/* 고를 것이 없는 상품은 수량과 가격만 보인다. */}
      <fieldset
        disabled={cart.busy}
        hidden={product.skus.length === 1 && !product.skus[0].options.length}
      >
        <legend>{product.skus[0]?.options[0]?.name ?? "상품 옵션"}</legend>
        <OptionList
          product={product}
          selected={skuId}
          disabled={cart.busy}
          onSelect={(item) => {
            setSkuId(item.id);
            setQuantity(1);
            setAdded(false);
            onSelect?.(item);
          }}
        />
      </fieldset>
      {canBuy && (
        <div className="do-sum">
          <Stepper
            label={product.name}
            count={quantity}
            max={sku?.available ?? 1}
            disabled={!sku || cart.busy}
            onChange={setQuantity}
          />
          <strong>{formatMoney((sku?.price ?? 0) * quantity)}</strong>
        </div>
      )}
      {cart.error && <Alert tone="destructive">{cart.error}</Alert>}
      {!canBuy ? (
        <Button size="lg" disabled>
          품절
        </Button>
      ) : !me ? (
        <Button size="lg" asChild>
          <Link href="/login">로그인하고 구매하기</Link>
        </Button>
      ) : (
        <div className="shop-purchase-actions">
          <Button
            size="lg"
            variant="outline"
            disabled={blocked}
            onClick={() => void submit(false)}
          >
            장바구니
          </Button>
          <Button
            size="lg"
            disabled={blocked}
            onClick={() => void submit(true)}
          >
            구매하기
          </Button>
        </div>
      )}
      {!mobile && addedNote}
      {!mobile && isFood(product.detail) && (
        <Link href={`/subscribe?product=${product.id}`} className="do-more">
          {text.pages.subscribe}으로 받기
        </Link>
      )}
      {shopInfo.delivery && (
        <p className="do-delivery">배송 · {shopInfo.delivery}</p>
      )}
    </div>
  );
  return mobile ? (
    <>
      {addedNote}
      <div className="shop-buy-bar">
        <span>{fromPrice(product)}</span>
        <Button size="lg" disabled={!canBuy} onClick={() => setOpen(true)}>
          {canBuy ? "구매하기" : "품절"}
        </Button>
      </div>
      <BottomSheet open={open} onOpenChange={setOpen}>
        <BottomSheetContent aria-describedby={undefined}>
          <BottomSheetHeader>
            <BottomSheetTitle>{product.name}</BottomSheetTitle>
          </BottomSheetHeader>
          <div className="min-h-0 overflow-y-auto px-5 pb-6">{options}</div>
        </BottomSheetContent>
      </BottomSheet>
    </>
  ) : (
    options
  );
}
