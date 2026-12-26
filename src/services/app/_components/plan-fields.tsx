"use client";
import { Minus, Plus } from "lucide-react";
import type { ProductView } from "@/lib/commerce";
import { Button } from "@/lib/components/ui/button";
import { Input } from "@/lib/components/ui/input";
import { CALENDAR_DAYS, KG, spare } from "@/lib/feeding";
import type { StorefrontView } from "@/lib/storefront";
import { DayGrid, type Dot } from "./day-grid";
import { Shot } from "./shot";
import type { Plan } from "./use-plan";

const clamp = (value: number) => Math.min(KG.max, Math.max(KG.min, value));

/** 몸무게, 하루 횟수, 용량. 상품이 여럿이면 상품부터 고른다. `photos` 는 상품을 사진으로 고르게 한다. */
export function PlanFields({
  plan,
  products,
  photos,
}: {
  plan: Plan;
  products: ProductView[];
  photos?: boolean;
}) {
  const { product, kg, times, sku } = plan;
  const { maxTimes } = product.detail.feeding;
  return (
    <div className="do-plan-fields">
      {photos && (
        <div
          className="do-foods"
          role="group"
          aria-label="상품"
          ref={showPicked}
        >
          {products.map(({ id, name, images }) => (
            <Pick
              key={id}
              on={id === product.id}
              onClick={() => plan.setProduct(id)}
            >
              <Shot image={images[0]} eager />
              <span>{name}</span>
            </Pick>
          ))}
        </div>
      )}
      {!photos && products.length > 1 && (
        <Choice label="상품">
          {products.map(({ id, name }) => (
            <Pick
              key={id}
              on={id === product.id}
              onClick={() => plan.setProduct(id)}
            >
              {name}
            </Pick>
          ))}
        </Choice>
      )}
      <fieldset className="do-weight">
        <legend>몸무게</legend>
        <div>
          <Button
            variant="plain"
            size="none"
            aria-label="0.5kg 줄이기"
            disabled={kg <= KG.min}
            onClick={() => plan.setKg(clamp(kg - KG.step))}
          >
            <Minus />
          </Button>
          <output>
            {kg}
            <small>kg</small>
          </output>
          <Button
            variant="plain"
            size="none"
            aria-label="0.5kg 늘리기"
            disabled={kg >= KG.max}
            onClick={() => plan.setKg(clamp(kg + KG.step))}
          >
            <Plus />
          </Button>
        </div>
        <Input
          bare
          type="range"
          aria-label="몸무게(kg)"
          min={KG.min}
          max={40}
          step={KG.step}
          value={Math.min(40, kg)}
          style={
            {
              "--at": `${((Math.min(40, kg) - KG.min) / (40 - KG.min)) * 100}%`,
            } as React.CSSProperties
          }
          onChange={(event) => plan.setKg(clamp(Number(event.target.value)))}
        />
      </fieldset>
      <Choice label="급여 횟수">
        {Array.from({ length: maxTimes }, (_, index) => index + 1).map(
          (count) => (
            <Pick
              key={count}
              on={count === times}
              onClick={() => plan.setTimes(count)}
            >
              {count}번
            </Pick>
          ),
        )}
      </Choice>
      <Choice label="용량">
        {product.skus.map((item) => (
          <Pick
            key={item.id}
            on={item.id === sku?.id}
            disabled={!item.active || item.available < 1}
            onClick={() => plan.setSku(item.id)}
          >
            {item.optionLabel}
            {(!item.active || item.available < 1) && " 품절"}
          </Pick>
        ))}
      </Choice>
    </div>
  );
}

/** 다른 화면에서 상품을 정해 왔으면 옆으로 넘기는 줄에서 그 상품이 보이게 한다. */
function showPicked(list: HTMLDivElement | null) {
  const picked = list?.querySelector<HTMLElement>('[aria-pressed="true"]');
  if (list && picked && picked.offsetLeft > list.clientWidth / 2)
    list.scrollLeft = picked.offsetLeft - list.clientWidth / 3;
}

function Choice({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="do-choice">
      <legend>{label}</legend>
      <div>{children}</div>
    </fieldset>
  );
}
function Pick({
  on,
  ...props
}: { on: boolean } & React.ComponentProps<typeof Button>) {
  return <Button variant="plain" size="none" aria-pressed={on} {...props} />;
}

/** 여섯 주 달력과 권하는 주기. 몸무게를 바꾸면 그릇이 차고 비면서 다음 봉지가 오는 줄이 움직인다. */
export function PlanResult({
  plan,
  rules,
}: {
  plan: Plan;
  rules: StorefrontView["subscribe"];
}) {
  const { daily, supply, best, unit, times, pack, product } = plan;
  if (!daily)
    return (
      <p className="do-plan-none" role="status">
        급여표에 없는 몸무게입니다. 제품 포장의 권장 급여량을 확인해 주세요.
      </p>
    );
  if (!supply || !best)
    return (
      <p className="do-plan-none" role="status">
        {pack
          ? "이 주기에는 9봉지보다 더 필요합니다. 다른 용량을 선택해 주세요."
          : "급여 기간을 계산할 수 없습니다. 다른 용량을 선택해 주세요."}
      </p>
    );
  const left = spare(supply.days, supply.weeks);
  // 받은 것으로 먹는 날은 짙게, 그 뒤로 이어지는 다음 봉지는 옅게. 줄 아래까지 짙으면 그만큼 남아 있는 것이다.
  const dots = Array.from({ length: CALENDAR_DAYS }, (_, day): Dot =>
    day < supply.days ? "all" : "next",
  );
  const each =
    product.detail.feeding.basis === "day"
      ? `하루 급여량 ${daily.day}${unit} · ${times}회로 나눠 한 번에 약 ${daily.once}${unit}`
      : `하루 급여량 ${daily.day}${unit} · 한 번에 ${daily.once}${unit}씩 ${times}회`;
  const received = supply.packs > 1 ? `${supply.packs}봉지로` : "한 봉지로";
  return (
    <div className="do-plan-result">
      <p className="do-plan-each">{each}</p>
      <p className="do-plan-line" role="status">
        {received} 약 <b>{supply.days}일</b>{" "}
        <span>· 배송 주기 {supply.weeks}주</span>
      </p>
      <DayGrid
        dots={dots}
        rowLabel={(week) => `${week + 1}주`}
        after={{
          week: supply.weeks,
          text: left ? `다음 결제일 · 약 ${left}일분 남음` : "다음 결제일",
        }}
        label={`${received} 약 ${supply.days}일, 배송 주기 ${supply.weeks}주`}
      />
      <div className="do-weeks" role="group" aria-label="배송 주기">
        {rules.weeks.map((weeks) => (
          <Button
            key={weeks}
            variant="plain"
            size="none"
            aria-pressed={weeks === supply.weeks}
            disabled={!plan.canPick(weeks)}
            onClick={() => plan.setWeeks(weeks)}
          >
            {weeks}주마다
            {weeks === best.weeks && <small>추천</small>}
          </Button>
        ))}
      </div>
    </div>
  );
}
