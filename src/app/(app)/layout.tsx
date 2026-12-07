import { AppShell, type NavItem } from "@/components/layout/app-shell";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { casinoAccess } from "@/features/casino/access";
import { getCasinoSettings } from "@/features/casino/settings";
import { ROLE_LABELS } from "@/lib/labels";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  const clubAccess = can(user, "club.view");
  // Spielhalle: vor der Freigabe nur für den Treasurer sichtbar
  const casino = casinoAccess(user, (await getCasinoSettings()).released);
  const nav: NavItem[] = [
    { href: "/", label: "Dashboard", icon: "dashboard" },
    { href: "/schwarzes-brett", label: "Schwarzes Brett", icon: "board" },
    ...(clubAccess
      ? ([
          { href: "/fahrzeuge", label: "Fahrzeuge", icon: "vehicles" },
          ...(can(user, "treasury.view") ? ([{ href: "/kasse", label: "Kasse", icon: "treasury" }] satisfies NavItem[]) : []),
          ...(can(user, "weapons.view") ? ([{ href: "/waffenlager", label: "Waffenlager", icon: "weapons" }] satisfies NavItem[]) : []),
          { href: "/rezepte", label: "Rezepte", icon: "recipes" },
          { href: "/schliessfaecher", label: "Schließfächer", icon: "lockers" },
          { href: "/mitglieder", label: "Mitglieder", icon: "members" },
          { href: "/notfall", label: "Notfallkontakte", icon: "emergency" },
        ] satisfies NavItem[])
      : []),
    ...(can(user, "church.view") ? ([{ href: "/church", label: "Church", icon: "church" }] satisfies NavItem[]) : []),
    ...(can(user, "dues.view") ? ([{ href: "/beitraege", label: "Beiträge", icon: "dues" }] satisfies NavItem[]) : []),
    ...(can(user, "warnings.view") ? ([{ href: "/verwarnungen", label: "Verwarnungen", icon: "warnings" }] satisfies NavItem[]) : []),
    ...(can(user, "intel.view") ? ([{ href: "/akte", label: "Akte", icon: "intel" }] satisfies NavItem[]) : []),
    ...(casino.visible ? ([{ href: "/spielhalle", label: "Spielhalle", icon: "casino" }] satisfies NavItem[]) : []),
    // Die Preisliste sehen alle ab Fullpatch; bearbeiten nur der Vorstand.
    ...(can(user, "prices.view") ? ([{ href: "/preisliste", label: "Preisliste", icon: "prices" }] satisfies NavItem[]) : []),
    { href: "/clubregeln", label: "Clubregeln", icon: "rules" },
  ];
  if (can(user, "log.view")) nav.push({ href: "/log", label: "Log", icon: "log" });

  return (
    <AppShell nav={nav} user={{ name: user.name, roadName: user.roadName, roleLabel: `${ROLE_LABELS[user.role]}${user.isAdmin ? " · Admin" : ""}` }}>
      {children}
    </AppShell>
  );
}
