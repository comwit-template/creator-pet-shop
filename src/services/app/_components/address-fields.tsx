"use client";
import { useRef, useState } from "react";
import { AddressSearch } from "@/lib/components/address-search";
import { Input } from "@/lib/components/ui/input";
import { TextField } from "@/lib/components/ui/text-field";

/** 배송지 칸. 견본 주문서는 비워 둬도 넘어가고 적은 것을 남기지 않는다. `required` 는 실제로 보낼 때 쓴다. */
export function AddressFields({ required }: { required?: boolean }) {
  const fill = (value: string) => (required ? value : "off");
  const [place, setPlace] = useState({ postalCode: "", address: "" });
  const detail = useRef<HTMLInputElement>(null);
  return (
    <>
      <TextField label="받는 분">
        <Input
          name="name"
          autoComplete={fill("name")}
          placeholder="홍길동"
          required={required}
        />
      </TextField>
      <TextField label="연락처">
        <Input
          name="phone"
          inputMode="tel"
          autoComplete={fill("tel")}
          required={required}
          placeholder="010-0000-0000"
        />
      </TextField>
      <div className="flex items-end gap-2">
        <TextField label="우편번호" className="flex-1">
          <Input
            name="postalCode"
            inputMode="numeric"
            autoComplete={fill("postal-code")}
            required={required}
            maxLength={5}
            placeholder="00000"
            value={place.postalCode}
            onChange={(event) =>
              setPlace({ ...place, postalCode: event.target.value })
            }
          />
        </TextField>
        <AddressSearch
          onSelect={(value) => {
            setPlace(value);
            // 창이 닫히며 초점을 되돌린 다음에 상세 주소로 옮긴다.
            window.setTimeout(() => detail.current?.focus(), 300);
          }}
        />
      </div>
      <TextField label="주소">
        <Input
          name="address"
          autoComplete={fill("street-address")}
          required={required}
          placeholder="도로명 주소"
          value={place.address}
          onChange={(event) =>
            setPlace({ ...place, address: event.target.value })
          }
        />
      </TextField>
      <TextField label="상세 주소">
        <Input ref={detail} name="detail" placeholder="동·호수, 층" />
      </TextField>
    </>
  );
}
