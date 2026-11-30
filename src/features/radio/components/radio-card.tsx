import { Card } from "@/components/ui/card";
import { formatDateTime, formatRelative } from "@/lib/format";
import type { RadioChannels } from "../channels";
import { RadioPanel } from "./radio-panel";

/** Funkkanäle auf dem Dashboard: Primary, Secondary, Auto, mit letzter Änderung. */
export function RadioCard({
  channels,
  updatedAt,
  updatedBy,
  canEdit,
}: {
  channels: RadioChannels;
  updatedAt: Date | null;
  updatedBy: { name: string; roadName: string | null } | null;
  canEdit: boolean;
}) {
  const hasValues = Object.values(channels).some(Boolean);
  // Auf dem Server formatiert, damit Server und Browser denselben Text anzeigen.
  const updated =
    updatedAt && hasValues
      ? {
          text: `Zuletzt geändert ${formatRelative(updatedAt)}${updatedBy ? ` von ${updatedBy.roadName ?? updatedBy.name}` : ""}`,
          exact: formatDateTime(updatedAt),
        }
      : null;
  return (
    <Card className="border-brass/40">
      <RadioPanel channels={channels} updated={updated} canEdit={canEdit} />
    </Card>
  );
}
