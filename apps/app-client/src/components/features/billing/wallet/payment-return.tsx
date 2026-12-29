"use client";

import { Suspense } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { PaymentStatus } from "./payment-status";

const PAYMENT_ID = /^[a-f0-9]{24}$/i;

function PaymentReturnInner() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const raw = params.get("payment");
  const paymentId = raw && PAYMENT_ID.test(raw) ? raw : null;
  if (!paymentId) return null;

  const dismiss = () => {
    const rest = new URLSearchParams(params);
    rest.delete("payment");
    rest.delete("opened");
    const query = rest.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  };

  return (
    <div className="fixed inset-x-4 bottom-4 z-50 sm:inset-x-auto sm:end-6 sm:bottom-6 sm:w-[26rem]">
      <div className="rounded-xl bg-background shadow-lg">
        <PaymentStatus key={paymentId} paymentId={paymentId} openedElsewhere={params.get("opened") === "1"} onDismiss={dismiss} />
      </div>
    </div>
  );
}

export function PaymentReturn() {
  return (
    <Suspense fallback={null}>
      <PaymentReturnInner />
    </Suspense>
  );
}
