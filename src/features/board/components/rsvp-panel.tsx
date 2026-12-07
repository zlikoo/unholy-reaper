import { Check, CircleHelp, X } from "lucide-react";
import type { RsvpStatus } from "@/generated/prisma/enums";
import { ActionButton } from "@/components/ui/form";
import { memberDisplayName, RSVP_LABELS, RSVP_SHORT, RSVP_STATUSES } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { setRsvpAction } from "../actions";

export type RsvpEntry = { memberId: string; status: RsvpStatus; member: { name: string; roadName: string | null } };

const ICONS = { YES: Check, MAYBE: CircleHelp, NO: X } as const;
const COLORS = { YES: "text-emerald-300", MAYBE: "text-amber-200", NO: "text-red-300" } as const;
const ACTIVE = {
  YES: "border-emerald-500/60! bg-emerald-500/20! text-emerald-100!",
  MAYBE: "border-amber-500/60! bg-amber-500/20! text-amber-100!",
  NO: "border-blood/70! bg-blood/30! text-red-100!",
} as const;

/** Zähler "5 dabei · 2 vielleicht · 1 abgesagt". */
export function RsvpCounts({ rsvps, className }: { rsvps: { status: RsvpStatus }[]; className?: string }) {
  return (
    <span className={cn("text-xs", className)}>
      {RSVP_STATUSES.map((status, i) => (
        <span key={status}>
          {i > 0 && <span className="text-ash"> · </span>}
          <span className={COLORS[status]}>
            {rsvps.filter((r) => r.status === status).length} {RSVP_SHORT[status]}
          </span>
        </span>
      ))}
    </span>
  );
}

/** Drei Knöpfe für die eigene Antwort. Ein Klick auf die gewählte Antwort zieht sie zurück. */
export function RsvpButtons({ postId, mine, iconsOnly = false }: { postId: string; mine: RsvpStatus | null; iconsOnly?: boolean }) {
  return (
    <span className="flex flex-wrap gap-1.5" role="group" aria-label="Deine Antwort">
      {RSVP_STATUSES.map((status) => {
        const Icon = ICONS[status];
        const active = mine === status;
        return (
          <ActionButton
            key={status}
            action={setRsvpAction.bind(null, postId, active ? null : status)}
            title={active ? `${RSVP_LABELS[status]} (zum Zurückziehen klicken)` : RSVP_LABELS[status]}
            className={cn(active && ACTIVE[status], iconsOnly && "px-2")}
          >
            <Icon className="size-3.5" aria-hidden />
            {iconsOnly ? <span className="sr-only">{RSVP_LABELS[status]}</span> : RSVP_LABELS[status]}
          </ActionButton>
        );
      })}
    </span>
  );
}

/** Zusagen zu einem Termin: eigene Antwort, Zähler und (ausführlich) Namen. */
export function RsvpPanel({
  postId,
  open,
  canRespond = true,
  rsvps,
  userId,
  compact = false,
}: {
  postId: string;
  /** Termin liegt noch in der Zukunft: Antworten möglich */
  open: boolean;
  /** Eigene Antwort möglich (Unity liest nur mit) */
  canRespond?: boolean;
  rsvps: RsvpEntry[];
  userId: string;
  compact?: boolean;
}) {
  const mine = rsvps.find((r) => r.memberId === userId)?.status ?? null;
  return (
    <div className="space-y-2 border-t border-line pt-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium text-ash">{open ? "Zusagen" : "Termin vorbei"}</p>
        <RsvpCounts rsvps={rsvps} />
      </div>
      {open && canRespond && <RsvpButtons postId={postId} mine={mine} />}
      {!compact && rsvps.length > 0 && (
        <dl className="space-y-1 text-xs">
          {RSVP_STATUSES.map((status) => {
            const names = rsvps.filter((r) => r.status === status).map((r) => r.member.roadName ?? r.member.name);
            if (names.length === 0) return null;
            return (
              <div key={status} className="flex gap-2">
                <dt className={cn("shrink-0", COLORS[status])}>{RSVP_LABELS[status]}:</dt>
                <dd className="text-bone/85" title={rsvps.filter((r) => r.status === status).map((r) => memberDisplayName(r.member)).join(", ")}>
                  {names.sort((a, b) => a.localeCompare(b, "de")).join(", ")}
                </dd>
              </div>
            );
          })}
        </dl>
      )}
    </div>
  );
}
