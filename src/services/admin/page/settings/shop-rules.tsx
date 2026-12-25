"use client";
import { ALL_PRODUCTS } from "@/lib/catalog-query";
import { WEEK_CHOICES } from "@/lib/commerce";
import { Button } from "@/lib/components/ui/button";
import { Checkbox } from "@/lib/components/ui/checkbox";
import { Input } from "@/lib/components/ui/input";
import { TextField } from "@/lib/components/ui/text-field";
import { Textarea } from "@/lib/components/ui/textarea";
import { PICKS, type StorefrontInput } from "@/lib/storefront";
import { useAdminCatalog } from "@/services/admin/state/catalog";

/** 배너 사진 옆에 붙일 상품. 고른 순서대로 위에서부터 놓인다. */
export function BannerPicks({
  value,
  onChange,
}: {
  value: string[];
  onChange(ids: string[]): void;
}) {
  const products = useAdminCatalog((s) => s.list.load(ALL_PRODUCTS)).data.items;
  return (
    <TextField
      label="사진 옆 상품"
      helperText={`고른 순서대로 위에서부터 ${PICKS}개까지 붙습니다. 사진에 놓인 물건을 먼저 고르세요.`}
    >
      <div className="flex flex-wrap gap-2">
        {products.map(({ id, name }) => {
          const at = value.indexOf(id);
          return (
            <Button
              key={id}
              type="button"
              size="sm"
              variant={at < 0 ? "outline" : "default"}
              aria-pressed={at >= 0}
              disabled={at < 0 && value.length >= PICKS}
              onClick={() =>
                onChange(
                  at < 0 ? [...value, id] : value.filter((old) => old !== id),
                )
              }
            >
              {at >= 0 && `${at + 1}. `}
              {name}
            </Button>
          );
        })}
      </div>
    </TextField>
  );
}

/** 정기배송 규칙과 편지의 추신. 하루 권장량은 상품의 상세페이지에서 고친다. */
export function ShopRules({
  draft: { subscribe, ps },
  onChange,
}: {
  draft: Pick<StorefrontInput, "subscribe" | "ps">;
  onChange(patch: Partial<Pick<StorefrontInput, "subscribe" | "ps">>): void;
}) {
  const update = (patch: Partial<StorefrontInput["subscribe"]>) =>
    onChange({ subscribe: { ...subscribe, ...patch } });
  return (
    <>
      <section className="space-y-4 rounded-card border border-border p-4">
        <h3 className="text-title-md">정기배송</h3>
        <label className="flex items-center gap-2">
          <Checkbox
            checked={subscribe.open}
            onCheckedChange={(open) => update({ open: open === true })}
          />
          새로 받기
        </label>
        <TextField
          label="받는 주기"
          helperText="몸무게로 셈해 이 가운데 하나를 권합니다."
        >
          <div className="flex flex-wrap gap-2">
            {WEEK_CHOICES.map((week) => {
              const on = subscribe.weeks.includes(week);
              return (
                <Button
                  key={week}
                  type="button"
                  size="sm"
                  variant={on ? "default" : "outline"}
                  aria-pressed={on}
                  disabled={on && subscribe.weeks.length === 1}
                  onClick={() =>
                    update({
                      weeks: on
                        ? subscribe.weeks.filter((old) => old !== week)
                        : [...subscribe.weeks, week].sort((a, b) => a - b),
                    })
                  }
                >
                  {week}주마다
                </Button>
              );
            })}
          </div>
        </TextField>
        <TextField
          label="정기배송 할인(%)"
          helperText="상품 금액에서 깎습니다. 0이면 화면에 나오지 않습니다. 이미 받는 사람의 금액은 바뀌지 않습니다."
        >
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            max={50}
            className="max-w-28"
            value={subscribe.discount}
            onChange={(event) =>
              update({
                discount: Math.min(
                  50,
                  Math.max(0, Math.round(Number(event.target.value))),
                ),
              })
            }
          />
        </TextField>
        <TextField
          label="결제, 건너뛰기, 해지 기준"
          helperText="시작 단추 바로 위에 나옵니다."
        >
          <Textarea
            rows={3}
            maxLength={400}
            value={subscribe.terms}
            onChange={(event) => update({ terms: event.target.value })}
          />
        </TextField>
      </section>
      <TextField
        label="추신"
        helperText="모든 화면의 끝에 P.S. 와 함께 나옵니다. 비우면 나오지 않습니다."
      >
        <Input
          value={ps}
          maxLength={80}
          onChange={(event) => onChange({ ps: event.target.value })}
        />
      </TextField>
    </>
  );
}
