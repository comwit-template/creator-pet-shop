"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useHydrated } from "@/lib/use-hydrated";
import { useCart } from "@/services/app/state/cart";
import { useCheckout } from "@/services/app/state/checkout";
import { useUser } from "@/services/app/state/user";
import { Button } from "@/lib/components/ui/button";
import { storefrontText as text } from "@/lib/ui-text";
import { AddressFields } from "@/services/app/_components/address-fields";
import { OrderLines } from "./order-lines";

/** 견본 상점의 주문서. 적은 배송지는 어디에도 남기지 않고, 이 브라우저에만 주문을 남긴다. */
export function SampleCheckout() {
  const router = useRouter();
  const shopper = useUser((s) => s.me.data);
  const { cart, cartActions } = useCart((s) => ({
    cart: shopper ? s.cart.load(shopper.id) : s.cart,
    cartActions: s.actions,
  }));
  const { actions, pending, error } = useCheckout((s) => ({
    actions: s.actions,
    pending: s.isSaving,
    error: s.error,
  }));
  const hydrated = useHydrated();
  if (!cart.data || !hydrated) return null;
  if (!cart.data.items.length)
    return (
      <main className="shop-section do-checkout">
        <h1 className="shop-page-title">견본 주문서</h1>
        <div className="shop-empty">
          <p>담은 상품이 없어요.</p>
          <Button asChild>
            <Link href="/products">상품 둘러보기</Link>
          </Button>
        </div>
      </main>
    );
  return (
    <main className="shop-section do-checkout">
      <Link href="/cart" className="do-more">
        {text.cart}로 돌아가기
      </Link>
      <h1 className="shop-page-title">견본 주문서</h1>
      <OrderLines items={cart.data.items} shippingFee={cart.data.shippingFee} />
      <form
        className="do-form"
        onSubmit={async (event) => {
          event.preventDefault();
          const id = await actions.placeSample();
          if (!id) return;
          router.replace("/account/orders/" + id);
          await cartActions.refresh();
        }}
      >
        <p className="do-note">{text.sampleOrder}</p>
        <h2>배송지 (선택)</h2>
        <p>배송지는 비워 두셔도 됩니다. 입력한 내용은 저장하지 않습니다.</p>
        <AddressFields />
        <Button
          className="do-wide"
          type="submit"
          disabled={
            pending || cart.data.items.some((line) => !line.purchasable)
          }
        >
          {cart.data.totalLabel} 견본 주문 저장
        </Button>
        {error && <p role="alert">{error}</p>}
      </form>
    </main>
  );
}
