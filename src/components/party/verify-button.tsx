"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { verifyPartyAction } from "@/actions/party";

// «Sí, jugamos»: confirma la party cerrada. La experiencia llega si confirma la mitad del grupo
export function VerifyButton({ partyId, label = "Sí, jugamos" }: { partyId: string; label?: string }) {
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <span className="inline-flex items-center gap-2 flex-wrap">
      <button type="button" disabled={pending} onClick={() => start(async () => {
        const r = await verifyPartyAction(partyId);
        setMsg(r.error ?? r.success ?? null);
        if (!r.error) router.refresh();
      })} className="text-xs font-semibold px-3 py-1.5 rounded-full bg-green-600 text-white hover:bg-green-500 disabled:opacity-60">
        {pending ? "Confirmando…" : `✓ ${label}`}
      </button>
      {msg && <span role="status" className="text-[11px] text-[var(--muted-foreground)]">{msg}</span>}
    </span>
  );
}
