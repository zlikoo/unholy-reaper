"use client";

import { buttonClasses } from "@/components/ui/button";

/** Setzt alle noch nicht erfassten Mitglieder auf "Anwesend". */
export function AttendanceQuickFill() {
  function fill(event: React.MouseEvent<HTMLButtonElement>) {
    const form = event.currentTarget.closest("form");
    if (!form) return;
    const groups = new Set(Array.from(form.querySelectorAll<HTMLInputElement>('input[type="radio"][name^="att_"]')).map((i) => i.name));
    for (const name of groups) {
      const checked = form.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`);
      if (!checked || checked.value === "") {
        const present = form.querySelector<HTMLInputElement>(`input[name="${name}"][value="PRESENT"]`);
        if (present) present.checked = true;
      }
    }
  }
  return (
    <button type="button" onClick={fill} className={buttonClasses("ghost", "sm")}>
      Rest auf anwesend
    </button>
  );
}
