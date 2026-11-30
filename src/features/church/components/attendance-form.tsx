import type { AttendanceStatus } from "@/generated/prisma/enums";
import { ActionForm, SubmitButton } from "@/components/ui/form";
import type { ActionState } from "@/lib/action-state";
import { ATTENDANCE_LABELS, ATTENDANCE_STATUSES, ROLE_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { ChurchMember } from "../queries";
import { AttendanceQuickFill } from "./attendance-quick-fill";

const CHECKED = {
  PRESENT: "has-[:checked]:border-emerald-500/50 has-[:checked]:bg-emerald-500/15 has-[:checked]:text-emerald-200",
  EXCUSED: "has-[:checked]:border-amber-500/50 has-[:checked]:bg-amber-500/15 has-[:checked]:text-amber-200",
  ABSENT: "has-[:checked]:border-blood/70 has-[:checked]:bg-blood/25 has-[:checked]:text-red-200",
  "": "has-[:checked]:border-line has-[:checked]:bg-panel-2 has-[:checked]:text-bone",
} as const;

/** Anwesenheitsliste mit drei Knöpfen je Mitglied. */
export function AttendanceForm({
  action,
  members,
  attendance,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  members: ChurchMember[];
  attendance: Map<string, AttendanceStatus>;
}) {
  const options = [...ATTENDANCE_STATUSES, ""] as const;
  return (
    <ActionForm action={action} className="space-y-4">
      <ul className="divide-y divide-line/60 rounded-md border border-line">
        {members.map((m) => {
          const current = attendance.get(m.id) ?? "";
          return (
            <li key={m.id} className="space-y-1.5 px-3 py-2">
              <p className="min-w-0 text-sm">
                <span className="text-bone">{m.label}</span>
                <span className="text-xs text-ash">
                  {" · "}
                  {ROLE_LABELS[m.role]}
                  {!m.active && " · inaktiv"}
                </span>
              </p>
              <span className="grid grid-cols-[1fr_1fr_1fr_auto] gap-1" role="radiogroup" aria-label={`Anwesenheit ${m.label}`}>
                {options.map((status) => (
                  <label
                    key={status || "none"}
                    className={cn(
                      "cursor-pointer rounded-md border border-line/70 px-1.5 py-1 text-center text-xs text-ash transition-colors hover:text-bone",
                      "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-blood-bright",
                      CHECKED[status],
                    )}
                  >
                    <input type="radio" name={`att_${m.id}`} value={status} defaultChecked={current === status} className="sr-only" />
                    {status ? ATTENDANCE_LABELS[status] : <span title="Nicht erfasst">–</span>}
                  </label>
                ))}
              </span>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap items-center gap-2">
        <SubmitButton>Anwesenheit speichern</SubmitButton>
        <AttendanceQuickFill />
      </div>
    </ActionForm>
  );
}
