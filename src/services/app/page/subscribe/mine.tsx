"use client";
import Link from "next/link";
import { useState } from "react";
import type { SubscriptionView } from "@/lib/commerce";
import { Button } from "@/lib/components/ui/button";
import { sampleShop } from "@/lib/shop-mode";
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
      <h2>{sampleShop ? "정기배송 체험 내역" : "정기배송 내역"}</h2>
      {sampleShop && (
        <p>이 브라우저에만 저장한 일정입니다. 실제 결제와 배송은 없습니다.</p>
      )}
      <ul>
        {rows.map((row) => (
          <Row key={row.id} row={row} />
        ))}
      </ul>
      <h2>새 배송 주기 선택</h2>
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
        <p>
          {row.status === "past_due"
            ? "결제 재시도일"
            : sampleShop
              ? "다음 결제일 (체험)"
              : "다음 결제일"}
        </p>
        <strong>{row.nextLabel}</strong>
        <p>
          {row.status === "past_due"
            ? "카드 결제에 실패했습니다. 위 날짜에 결제를 다시 시도합니다."
            : `배송 주기 ${row.weeks}주 · 회차당 ${row.totalLabel} · 이후 결제일 ${row.afterLabel}`}
          {row.cardLabel && ` · ${row.cardLabel}`}
        </p>
        {row.status === "past_due" && (
          <p>
            카드를 변경하려면 해지 후 다시 신청하거나 {shopInfo.email}로 문의해
            주세요.
          </p>
        )}
      </div>
      <div className="do-mine-actions">
        {asking ? (
          <>
            <p>
              {sampleShop
                ? "이 체험 일정을 삭제할까요?"
                : "정기배송을 해지할까요? 다음 회차부터 결제하지 않습니다."}
            </p>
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
                {row.skipped ? "한 번 더 건너뛰기" : "한 번 건너뛰기"}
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
