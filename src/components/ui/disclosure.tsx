import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Aufklappbarer Bereich ohne JavaScript (details/summary), z. B. für Formulare zum Eintragen. */
export function Disclosure({ summary, children, className, open }: { summary: ReactNode; children: ReactNode; className?: string; open?: boolean }) {
  return (
    <details className={cn("group", className)} open={open}>
      <summary className="flex cursor-pointer list-none items-center gap-1.5 text-sm font-medium text-bone hover:text-red-300 [&::-webkit-details-marker]:hidden">
        <ChevronRight className="size-4 text-ash transition-transform group-open:rotate-90" aria-hidden />
        {summary}
      </summary>
      <div className="pt-4">{children}</div>
    </details>
  );
}
