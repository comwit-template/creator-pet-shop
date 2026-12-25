"use client";
import {
  addDays,
  shortDay,
  type Meal,
  type ProductDetail,
} from "@/lib/commerce";
import { petInfo } from "@/lib/shop-info";
import { DayGrid } from "./day-grid";

const MEALS: { id: Meal; label: string }[] = [
  { id: "all", label: "다 먹음" },
  { id: "some", label: "남김" },
  { id: "none", label: "안 먹음" },
];

/** 먹인 날의 달력. 하루가 그릇 하나다. */
export function MealDays({ trial }: { trial: ProductDetail["trial"] }) {
  const { from, meals } = trial;
  if (!from || !meals.length) return null;
  const counts = MEALS.map((meal) => ({
    ...meal,
    count: meals.filter((id) => id === meal.id).length,
  })).filter(({ count }) => count > 0);
  return (
    <figure className="do-meals">
      <DayGrid
        dots={meals}
        rowLabel={(week) => shortDay(addDays(from, week * 7))}
        label={`${shortDay(from)}부터 ${meals.length}일. ${counts
          .map(({ label, count }) => `${label} ${count}일`)
          .join(", ")}`}
      />
      <figcaption>
        {counts.map(({ id, label, count }) => (
          <span key={id}>
            <i data-dot={id} aria-hidden="true" />
            {label} {count}일
          </span>
        ))}
      </figcaption>
    </figure>
  );
}

/** 날짜와 한 문장. */
export function TrialNotes({
  trial,
  limit,
}: {
  trial: ProductDetail["trial"];
  limit?: number;
}) {
  if (!trial.notes.length) return null;
  return (
    <dl className="do-notes">
      {trial.notes.slice(0, limit).map(({ on, text }) => (
        <div key={on + text}>
          <dt>{shortDay(on)}</dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
  );
}

/** 한 마리의 기록이라는 말. 기록이 나오는 화면마다 한 번씩 붙인다. */
export function OneDogNote() {
  return (
    <p className="do-fine">
      {petInfo.kg}kg {petInfo.name} 한 마리의 기록이에요. 다른 강아지는 다를 수
      있어요.
    </p>
  );
}
