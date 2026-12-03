"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { refundOrder } from "@/app/actions/owner";
import type { LiveOrder } from "@/lib/use-live-orders";
import { StaffOrderCard } from "../staff/order-card";

export function OwnerOrderActions({ order }: { order: LiveOrder }) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="space-y-6">
      <StaffOrderCard order={order} canRecordPayments onDone={() => router.refresh()} />
      {order.payment_status === "paid" && (
        <section className="panel p-5">
          <h2 className="text-xl">Refund</h2>
          <p className="mt-1 text-[0.9375rem] text-warmgray">Records a refund of the full total. The original payment stays in the records.</p>
          <label htmlFor="refund-reason" className="field-label mt-4">Reason</label>
          <input id="refund-reason" className="input" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} />
          {error && <p role="alert" className="mt-2 text-danger">{error}</p>}
          <button
            type="button"
            className="btn btn-danger btn-sm mt-4"
            disabled={pending || reason.trim().length < 3}
            onClick={() =>
              start(async () => {
                const res = await refundOrder(order.id, reason);
                if (!res.ok) setError(res.error);
                else {
                  setReason("");
                  router.refresh();
                }
              })
            }
          >
            Record refund
          </button>
        </section>
      )}
    </div>
  );
}
