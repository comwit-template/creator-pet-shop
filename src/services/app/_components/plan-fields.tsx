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
          aria-label="무엇을"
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
        <Choice label="무엇을">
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
      <Choice label="하루 횟수">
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
        이 몸무게는 급여표에 없어요. 포장에 적힌 권장량을 보고 상품 상세에서
        골라 주세요.
      </p>
    );
  if (!supply || !best)
    return (
      <p className="do-plan-none" role="status">
        {pack
          ? "이 용량으로는 한 번에 아홉 봉지가 넘어요. 더 큰 용량을 골라 주세요."
          : "이 용량은 며칠 가는지 셈할 수 없어요. 다른 용량을 골라 주세요."}
      </p>
    );
  const left = spare(supply.days, supply.weeks);
  // 받은 것으로 먹는 날은 짙게, 그 뒤로 이어지는 다음 봉지는 옅게. 줄 아래까지 짙으면 그만큼 남아 있는 것이다.
  const dots = Array.from({ length: CALENDAR_DAYS }, (_, day): Dot =>
    day < supply.days ? "all" : "next",
  );
  const each =
    product.detail.feeding.basis === "day"
      ? `한 번에 ${daily.once}${unit}씩 ${times}번, 하루 ${daily.day}${unit}`
      : `한 번에 ${daily.once}${unit}, 하루 ${daily.day}${unit}`;
  const received = supply.packs > 1 ? `${supply.packs}봉지로` : "한 봉지로";
  return (
    <div className="do-plan-result">
      <p className="do-plan-each">{each}</p>
      <p className="do-plan-line" role="status">
        {received} <b>{supply.days}일</b>.{" "}
        <span>{supply.weeks}주마다 받으면 돼요.</span>
      </p>
      <DayGrid
        dots={dots}
        rowLabel={(week) => `${week + 1}주`}
        after={{
          week: supply.weeks,
          text: left ? `다음 봉지. ${left}일치가 남아 있어요` : "다음 봉지",
        }}
        label={`${received} ${supply.days}일을 먹고 ${supply.weeks}주마다 받아요.`}
      />
      <div className="do-weeks" role="group" aria-label="받는 주기">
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
            {weeks === best.weeks && <small>권해요</small>}
          </Button>
        ))}
      </div>
    </div>
  );
}
