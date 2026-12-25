"use client";
import { useState } from "react";
import { useMobile } from "@comwit/ui";
import type { ProductView, SkuView } from "@/lib/commerce";
import {
  BottomSheet,
  BottomSheetContent,
  BottomSheetHeader,
  BottomSheetTitle,
} from "@/lib/components/ui/bottom-sheet";
import { Button } from "@/lib/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/lib/components/ui/dialog";
import { toast } from "@/lib/components/ui/toast";
import { useCart } from "@/services/app/state/cart";
import { OptionList } from "./option-list";

/** 목록에서 바로 담는다. 고를 옵션이 있으면 그 자리에서 창을 열어 하나를 고르게 한다. */
export function QuickAdd({
  product,
  children,
  className,
}: {
  product: ProductView;
  children: React.ReactNode;
  className?: string;
}) {
  const { isMobile } = useMobile();
  const [open, setOpen] = useState(false);
  const { busy, actions } = useCart((s) => ({
    busy: s.isSaving,
    actions: s.actions,
  }));
  const buyable = product.skus.filter((sku) => sku.active && sku.available > 0);
  async function add(sku: SkuView) {
    if (await actions.add(sku.id, 1)) {
      setOpen(false);
      toast.success(`${product.name} 담았어요`);
    } else toast.error("담지 못했어요. 수량을 확인해 주세요.");
  }
  const list = (
    <OptionList
      product={product}
      disabled={busy}
      onSelect={(sku) => void add(sku)}
    />
  );
  return (
    <>
      <Button
        variant="plain"
        size="none"
        className={className}
        aria-label={`${product.name} 담기`}
        disabled={busy || !buyable.length}
        onClick={() =>
          product.skus.length === 1 ? void add(buyable[0]) : setOpen(true)
        }
      >
        {buyable.length ? children : "품절"}
      </Button>
      {isMobile ? (
        <BottomSheet open={open} onOpenChange={setOpen}>
          <BottomSheetContent aria-describedby={undefined}>
            <BottomSheetHeader>
              <BottomSheetTitle>{product.name}</BottomSheetTitle>
            </BottomSheetHeader>
            <div className="px-5 pb-6">{list}</div>
          </BottomSheetContent>
        </BottomSheet>
      ) : (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent aria-describedby={undefined}>
            <DialogTitle>{product.name}</DialogTitle>
            {list}
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
