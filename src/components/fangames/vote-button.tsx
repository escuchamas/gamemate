"use client";

import { useState, useTransition } from "react";
import { ThumbsUp } from "lucide-react";
import { voteFanGameAction } from "@/actions/fangames";

export function FanVoteButton({ gameId, votes }: { gameId: string; votes: number }) {
  const [n, setN] = useState(votes);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        disabled={pending}
        onClick={() => start(async () => {
          const r = await voteFanGameAction(gameId);
          if (r.success) setN((x) => x + 1);
          setMsg(r.error ?? r.success ?? null);
        })}
        className="home-btn inline-flex items-center gap-2 justify-center"
      >
        <ThumbsUp className="w-4 h-4" aria-hidden /> Votar · {n}
      </button>
      {msg && <p className="text-xs text-[var(--muted-foreground)]" role="status">{msg}</p>}
    </div>
  );
}
