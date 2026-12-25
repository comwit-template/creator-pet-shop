"use client";
import { Trash2 } from "lucide-react";
import {
  addDays,
  shortDay,
  todayKst,
  type Meal,
  type ProductDetail,
  type SkuOption,
} from "@/lib/commerce";
import { Button } from "@/lib/components/ui/button";
import { Checkbox } from "@/lib/components/ui/checkbox";
import { DatePicker } from "@/lib/components/ui/date-picker";
import { Input } from "@/lib/components/ui/input";
import { TextField } from "@/lib/components/ui/text-field";
import { packAmount, unitOf } from "@/lib/feeding";
import { ImageField } from "@/services/admin/_components";

type Feeding = ProductDetail["feeding"];
type Trial = ProductDetail["trial"];
const MEALS: { id: Meal; label: string }[] = [
  { id: "all", label: "다 먹음" },
  { id: "some", label: "남김" },
  { id: "none", label: "안 먹음" },
];
const without = <T,>(items: T[], index: number) =>
  items.filter((_, i) => i !== index);
const replace = <T,>(items: T[], index: number, patch: Partial<T>) =>
  items.map((item, i) => (i === index ? { ...item, ...patch } : item));

/** 급여표. 여기 적은 양으로 한 봉지가 며칠 가는지, 몇 주마다 받을지를 셈한다. */
export function FeedingFields({
  feeding,
  skus,
  onChange,
}: {
  feeding: Feeding;
  skus: { options: SkuOption[] }[];
  onChange(feeding: Feeding): void;
}) {
  const { basis, maxTimes, guide } = feeding;
  const update = (patch: Partial<Feeding>) =>
    onChange({ ...feeding, ...patch });
  const unit = unitOf(feeding);
  const unread =
    guide.length > 0 && skus.some(({ options }) => !packAmount(options, unit));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["day", "밥: 하루 권장량(g)"],
            ["once", "간식: 한 번에 주는 개수"],
          ] as const
        ).map(([id, label]) => (
          <Button
            key={id}
            type="button"
            size="sm"
            variant={basis === id ? "default" : "outline"}
            aria-pressed={basis === id}
            onClick={() => update({ basis: id })}
          >
            {label}
          </Button>
        ))}
      </div>
      {guide.map((row, index) => (
        <div
          key={index}
          className="grid grid-cols-[1fr_1fr_auto] items-center gap-3"
        >
          <NumberInput
            label={`급여표 ${index + 1} 몸무게`}
            suffix="kg"
            step={0.5}
            value={row.kg}
            onChange={(kg) => update({ guide: replace(guide, index, { kg }) })}
          />
          <NumberInput
            label={`급여표 ${index + 1} ${basis === "day" ? "하루 양" : "한 번에"}`}
            suffix={basis === "day" ? "g / 하루" : "개 / 한 번"}
            step={1}
            value={row.amount}
            onChange={(amount) =>
              update({ guide: replace(guide, index, { amount }) })
            }
          />
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label={`급여표 ${index + 1} 제거`}
            onClick={() => update({ guide: without(guide, index) })}
          >
            <Trash2 />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={guide.length >= 12}
        onClick={() =>
          update({
            guide: [
              ...guide,
              {
                kg: (guide.at(-1)?.kg ?? 0) + 5,
                amount: guide.at(-1)?.amount ?? (basis === "day" ? 85 : 1),
              },
            ],
          })
        }
      >
        몸무게 추가
      </Button>
      <TextField
        label="하루에 고를 수 있는 가장 많은 횟수"
        className="max-w-72"
      >
        <NumberInput
          label="가장 많은 횟수"
          suffix="번"
          step={1}
          value={maxTimes}
          onChange={(value) =>
            update({ maxTimes: Math.min(5, Math.max(1, Math.round(value))) })
          }
        />
      </TextField>
      <p className="text-body-sm text-muted-foreground">
        포장에 적힌 권장량을 그대로 옮기세요. 표를 비우면 정기배송으로 받을 수
        없는 상품이 됩니다. 적힌 몸무게 사이는 자동으로 잇고, 표보다 가볍거나
        무거운 강아지에게는 권하지 않습니다.
      </p>
      {unread && (
        <p role="alert" className="text-body-sm text-destructive">
          {basis === "day"
            ? "용량을 읽을 수 없는 옵션이 있습니다. SKU 옵션 값을 1.6kg, 400g처럼 적어 주세요."
            : "개수를 읽을 수 없는 옵션이 있습니다. SKU 옵션 값을 30개처럼 적어 주세요."}
        </p>
      )}
    </div>
  );
}

/** 먹여 보거나 써 본 기록. 먹는 상품이 아니면 날짜와 글만 적는다. */
export function TrialFields({
  trial,
  sponsored,
  onChange,
}: {
  trial: Trial;
  sponsored: boolean;
  onChange(patch: { trial?: Trial; sponsored?: boolean }): void;
}) {
  const { from, meals, text, image, notes } = trial;
  const update = (patch: Partial<Trial>) =>
    onChange({ trial: { ...trial, ...patch } });
  return (
    <div className="space-y-4">
      <TextField label="한 문장으로" helperText="상세와 기록의 제목이 됩니다.">
        <Input
          value={text}
          maxLength={80}
          placeholder="사흘째부터는 먼저 그릇 앞에 앉아 있어요."
          onChange={(event) => update({ text: event.target.value })}
        />
      </TextField>
      <TextField label="처음 먹이거나 쓴 날">
        <DatePicker
          value={from || undefined}
          onChange={(value) => update({ from: value })}
        />
      </TextField>
      <div className="space-y-2">
        <p className="text-label">하루하루</p>
        {meals.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {meals.map((meal, index) => {
              const next =
                MEALS[(MEALS.findIndex(({ id }) => id === meal) + 1) % 3];
              const on = from ? shortDay(addDays(from, index)) : index + 1;
              const { label } = MEALS.find(({ id }) => id === meal)!;
              return (
                <Button
                  key={index}
                  type="button"
                  variant="plain"
                  size="none"
                  className="size-8"
                  title={`${on} ${label}`}
                  aria-label={`${on} ${label}. 누르면 ${next.label}`}
                  onClick={() =>
                    update({
                      meals: meals.map((old, i) =>
                        i === index ? next.id : old,
                      ),
                    })
                  }
                >
                  <i
                    data-dot={meal}
                    style={{ "--dot": "24px" } as React.CSSProperties}
                  />
                </Button>
              );
            })}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {MEALS.map(({ id, label }) => (
            <Button
              key={id}
              type="button"
              size="sm"
              variant="outline"
              disabled={meals.length >= 42}
              onClick={() => update({ meals: [...meals, id] })}
            >
              {label} 하루 추가
            </Button>
          ))}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={!meals.length}
            onClick={() => update({ meals: meals.slice(0, -1) })}
          >
            마지막 날 지우기
          </Button>
        </div>
        <p className="text-body-sm text-muted-foreground">
          동그라미를 누르면 다 먹음, 남김, 안 먹음으로 바뀝니다. 실제로 먹인
          날만 적으세요.
        </p>
      </div>
      <div className="space-y-2">
        <p className="text-label">날짜와 글</p>
        {notes.map((note, index) => (
          <div
            key={index}
            className="grid grid-cols-[minmax(9rem,1fr)_3fr_auto] gap-3"
          >
            <DatePicker
              value={note.on}
              onChange={(on) =>
                update({ notes: replace(notes, index, { on }) })
              }
            />
            <Input
              aria-label={`기록 ${index + 1} 글`}
              maxLength={160}
              value={note.text}
              placeholder="처음으로 다 먹었다."
              required
              onChange={(event) =>
                update({
                  notes: replace(notes, index, { text: event.target.value }),
                })
              }
            />
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label={`기록 ${index + 1} 제거`}
              onClick={() => update({ notes: without(notes, index) })}
            >
              <Trash2 />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={notes.length >= 12}
          onClick={() =>
            update({ notes: [...notes, { on: todayKst(), text: "" }] })
          }
        >
          글 추가
        </Button>
      </div>
      {image && (
        <div className="flex items-end gap-3">
          <img
            src={image.thumb ?? image.url}
            width={image.width}
            height={image.height}
            alt="기록 사진"
            className="h-28 w-auto rounded-control"
          />
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => update({ image: undefined })}
          >
            사진 제거
          </Button>
        </div>
      )}
      <ImageField
        label={image ? "기록 사진 바꾸기" : "기록 사진"}
        helperText="정사각형. 먹거나 쓰는 모습이 좋습니다. 비우면 상품 사진이 나옵니다."
        onImage={(next) => update({ image: next })}
      />
      <label className="flex items-center gap-2">
        <Checkbox
          checked={sponsored}
          onCheckedChange={(checked) =>
            onChange({ sponsored: checked === true })
          }
        />
        협찬 받은 상품
      </label>
      <p className="text-body-sm text-muted-foreground">
        협찬 받았으면 꼭 켜세요. 목록, 상세, 기록에 함께 표시합니다. 사료와
        간식에는 병 이름이나 낫는다, 막아 준다는 말을 적지 마세요.
      </p>
    </div>
  );
}

function NumberInput({
  label,
  suffix,
  step,
  value,
  onChange,
}: {
  label: string;
  suffix: string;
  step: number;
  value: number;
  onChange(value: number): void;
}) {
  return (
    <span className="flex items-center gap-2">
      <Input
        type="number"
        aria-label={label}
        inputMode="decimal"
        min={step}
        step={step}
        value={value || ""}
        required
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <span className="shrink-0 text-body-sm text-muted-foreground">
        {suffix}
      </span>
    </span>
  );
}
