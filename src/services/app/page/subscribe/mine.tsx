"use client";
import Link from "next/link";
import { useState } from "react";
import type { SubscriptionView } from "@/lib/commerce";
import { Button } from "@/lib/components/ui/button";
import { shopInfo } from "@/lib/shop-info";
import { useHydrated } from "@/lib/use-hydrated";
import { Shot } from "@/services/app/_components/shot";
import { useSubscriptions } from "@/services/app/state/subscriptions";
import { useUser } from "@/services/app/state/user";

/** 받고 있는 정기배송. 다음 결제일, 건너뛰기, 해지가 한 줄에 있다. */
export function MySubscriptions() {
  const me = useUser((s) => s.me.data);
  const rows = useSubscriptions((s) => (me ? s.mine.load(me.id) : s.mine)).data;
  const hydrated = useHydrated();
  if (!hydrated || !rows.length) return null;
  return (
    <section className="do-mine">
      <h2>받고 있어요</h2>
      <ul>
        {rows.map((row) => (
          <Row key={row.id} row={row} />
        ))}
      </ul>
      <h2>새로 받기</h2>
    </section>
  );
}

/** 해지는 여기서 두 번 누르면 끝난다. 이유를 묻거나 붙잡지 않는다. */
function Row({ row }: { row: SubscriptionView }) {
  const [asking, setAsking] = useState(false);
  const { busy, actions } = useSubscriptions((s) => ({
    busy: s.isSaving,
    actions: s.actions,
  }));
  return (
    <li>
      <Link href={`/products/${row.productId}`} aria-label={row.name}>
        <Shot image={row.image} className="do-thumb" />
      </Link>
      <div>
        <p>
          {row.name} {row.optionLabel}
          {row.quantity > 1 && ` × ${row.quantity}`}
        </p>
        <strong>{row.nextLabel}</strong>
        <p>
          {row.status === "past_due"
            ? "카드 결제가 되지 않아 이날 다시 결제해요."
            : `다음 결제 ${row.totalLabel}. ${row.weeks}주마다, 그다음은 ${row.afterLabel}`}
          {row.cardLabel && ` · ${row.cardLabel}`}
        </p>
        {row.status === "past_due" && (
          <p>
            카드를 바꾸려면 해지하고 다시 시작하거나 {shopInfo.email}로 알려
            주세요.
          </p>
        )}
      </div>
      <div className="do-mine-actions">
        {asking ? (
          <>
            <p>해지할까요? 다음 결제부터 하지 않아요.</p>
            <Button variant="outline" onClick={() => setAsking(false)}>
              그대로 두기
            </Button>
            <Button disabled={busy} onClick={() => void actions.cancel(row.id)}>
              해지하기
            </Button>
          </>
        ) : (
          <>
            {row.skipped && (
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => void actions.unskip(row.id)}
              >
                건너뛰기 되돌리기
              </Button>
            )}
            {row.status === "active" && (
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => void actions.skip(row.id)}
              >
                {row.skipped ? "한 번 더 건너뛰기" : "이번 건너뛰기"}
              </Button>
            )}
            <Button variant="outline" onClick={() => setAsking(true)}>
              해지
            </Button>
          </>
        )}
      </div>
    </li>
  );
}
