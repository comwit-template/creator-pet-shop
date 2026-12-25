"use client";
import type { ReactNode } from "react";

/** all 다 먹음, some 남김, none 안 먹음, next 다음 봉지로 먹는 날. */
export type Dot = "all" | "some" | "none" | "next";

/**
 * 하루를 그릇 하나로 그린 달력. 한 줄이 한 주다. 먹여 본 기록과 정기배송이 같은 그림을 쓴다.
 * `label` 은 화면을 읽어 주는 기기에 들려줄 한 문장이다.
 */
export function DayGrid({
  dots,
  rowLabel,
  after,
  label,
}: {
  dots: Dot[];
  rowLabel(week: number): string;
  /** 이 주가 끝난 자리에 긋는 줄과 그 위의 말. */
  after?: { week: number; text: ReactNode };
  label: string;
}) {
  const weeks = Array.from({ length: Math.ceil(dots.length / 7) }, (_, week) =>
    dots.slice(week * 7, week * 7 + 7),
  );
  return (
    <div className="do-days" role="img" aria-label={label}>
      {weeks.map((week, index) => (
        <div key={index} className="do-week">
          <span>{rowLabel(index)}</span>
          {week.map((dot, day) => (
            <i
              key={day}
              data-dot={dot}
              style={{ transitionDelay: `${(index * 7 + day) * 9}ms` }}
            />
          ))}
          {after?.week === index + 1 && <em>{after.text}</em>}
        </div>
      ))}
    </div>
  );
}
