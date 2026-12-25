"use client";
import { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import type { SubscriptionRow } from "@/lib/commerce";
import { Button } from "@/lib/components/ui/button";
import {
  AdminPage,
  AdminPageHeader,
  AdminReasonDialog,
} from "@/services/admin/_components";
import {
  CommerceTable,
  CommerceToolbar,
  DateValue,
  FilterSelect,
  NumberValue,
  StatusBadge,
} from "@/services/admin/_components/commerce";
import { useAdminSubscriptions } from "@/services/admin/state/subscriptions";

/** 정기배송 목록. 받는 주기와 할인은 연결 설정, 하루 권장량은 상품의 상세페이지에서 고친다. */
export function SubscriptionsContent() {
  const { list, filter, busy, actions } = useAdminSubscriptions((s) => ({
    list: s.list.load({
      filter: s.filter,
      pageable: { page: s.page, limit: 20 },
    }),
    filter: s.filter,
    busy: s.isSaving,
    actions: s.actions,
  }));
  const [ending, setEnding] = useState<SubscriptionRow | null>(null);
  const columns: ColumnDef<SubscriptionRow>[] = [
    {
      accessorKey: "name",
      header: "상품",
      cell: ({ row: { original: row } }) => (
        <div className="max-w-72">
          <p className="truncate font-medium" title={row.name}>
            {row.name}
          </p>
          <p className="truncate text-caption text-muted-foreground">
            {row.optionLabel} · {row.quantity}개 · {row.weeks}주마다
          </p>
        </div>
      ),
    },
    {
      accessorKey: "customerEmail",
      header: "고객",
      cell: ({ row }) => (
        <span className="block max-w-56 truncate">
          {row.original.customerEmail}
        </span>
      ),
    },
    {
      accessorKey: "totalLabel",
      header: () => <div className="text-right">한 번 결제</div>,
      cell: ({ row }) => <NumberValue>{row.original.totalLabel}</NumberValue>,
    },
    {
      accessorKey: "nextLabel",
      header: "다음 결제",
      cell: ({ row: { original: row } }) =>
        row.status === "ended" ? (
          <span className="text-muted-foreground">{row.endReason}</span>
        ) : (
          <>
            {row.nextLabel}
            {row.skipped && (
              <span className="ml-2 text-caption text-muted-foreground">
                건너뜀
              </span>
            )}
          </>
        ),
    },
    {
      accessorKey: "status",
      header: "상태",
      cell: ({ row }) => (
        <StatusBadge
          status={row.original.status}
          label={row.original.statusLabel}
        />
      ),
    },
    {
      accessorKey: "createdLabel",
      header: "신청일",
      cell: ({ row }) => <DateValue value={row.original.createdLabel} />,
    },
    {
      id: "end",
      header: "",
      cell: ({ row }) =>
        row.original.status !== "ended" && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setEnding(row.original)}
          >
            끝내기
          </Button>
        ),
    },
  ];
  return (
    <AdminPage width="6xl">
      <AdminPageHeader title="정기배송" />
      <CommerceTable
        query={list}
        columns={columns}
        onPageChange={actions.setPage}
        toolbar={
          <CommerceToolbar
            search={filter.search}
            onSearch={(search) => actions.setFilter({ search })}
            onRefresh={() => void actions.refresh()}
          >
            <FilterSelect
              value={filter.status}
              onChange={(status) => actions.setFilter({ status })}
              options={[
                { value: "active", label: "받는 중" },
                { value: "past_due", label: "결제 확인 필요" },
                { value: "ended", label: "끝남" },
              ]}
            />
          </CommerceToolbar>
        }
      />
      <AdminReasonDialog
        open={ending !== null}
        onOpenChange={(open) => !open && setEnding(null)}
        title="정기배송을 끝낼까요?"
        description="다음 결제부터 하지 않습니다. 이미 결제한 주문은 그대로 보냅니다."
        targetLabel={ending ? `${ending.name} · ${ending.customerEmail}` : ""}
        reasonPlaceholder="사유 (예: 고객 요청)"
        confirmLabel="끝내기"
        submitting={busy}
        onConfirm={async (reason) => {
          if (ending) await actions.end(ending.id, reason ?? "관리자가 끝냄");
          setEnding(null);
        }}
      />
    </AdminPage>
  );
}
