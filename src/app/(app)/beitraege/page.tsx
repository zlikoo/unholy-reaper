import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck, CircleDollarSign, HandCoins, Plus, UsersRound } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ActionButton, ActionForm, Field, Input, SubmitButton } from "@/components/ui/form";
import { AccessDenied, EmptyState } from "@/components/ui/misc";
import { PageHeader } from "@/components/ui/page-header";
import { RankBadge } from "@/components/ui/rank-badge";
import { Stat } from "@/components/ui/stat";
import { Table, TD, TH, TR } from "@/components/ui/table";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { recordDuesPaymentAction, recordOneWeekAction, updateDuesAmountAction } from "@/features/dues/actions";
import { DuesBadge } from "@/features/dues/components/dues-badge";
import { DuesPaymentForm } from "@/features/dues/components/dues-payment-form";
import { DUES_ROLES, getDuesOverview } from "@/features/dues/queries";
import { getDuesAmount } from "@/features/dues/settings";
import { getMemberOptions } from "@/features/members/queries";
import { formatDate, formatMoney } from "@/lib/format";
import { memberDisplayName } from "@/lib/labels";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Beiträge" };

export default async function DuesPage() {
  const user = await requireUser();
  if (!can(user, "dues.view")) {
    return (
      <AccessDenied message="Die Beitragsliste sehen nur President, Vice President und Secretary/Treasurer. Deinen eigenen Stand findest du im Profil." />
    );
  }
  const canManage = can(user, "dues.manage");

  const [rows, weeklyAmount, members] = await Promise.all([
    getDuesOverview(),
    getDuesAmount(),
    canManage ? getMemberOptions({ roles: DUES_ROLES }) : Promise.resolve([]),
  ]);

  const paid = rows.filter((r) => r.status.state === "ok" || r.status.state === "soon").length;
  const overdue = rows.filter((r) => r.status.state === "overdue");
  const never = rows.filter((r) => r.status.state === "never").length;
  const openWeeks = overdue.reduce((sum, r) => sum + r.status.weeksOwed, 0);

  return (
    <>
      <PageHeader
        title="Beiträge"
        description={`Wöchentlicher Clubbeitrag von ${formatMoney(weeklyAmount)}. Jede Zahlung wird automatisch als Einzahlung in der Kasse gebucht. Diese Liste sehen nur President, Vice President und Secretary/Treasurer${canManage ? "" : "; buchen dürfen President und Secretary/Treasurer"}.`}
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Wochenbeitrag" value={formatMoney(weeklyAmount)} accent icon={<CircleDollarSign className="size-5" />} />
        <Stat
          label="Bezahlt"
          value={`${paid} / ${rows.length}`}
          icon={<CalendarCheck className="size-5" />}
          sub="Mitglieder mit laufendem Beitrag"
        />
        <Stat
          label="Überfällig"
          value={overdue.length}
          icon={<UsersRound className="size-5" />}
          sub={never > 0 ? `dazu ${never} noch nie bezahlt` : "Mitglieder im Rückstand"}
        />
        <Stat
          label="Offen"
          value={formatMoney(openWeeks * weeklyAmount)}
          icon={<HandCoins className="size-5" />}
          sub={`${openWeeks} ${openWeeks === 1 ? "Woche" : "Wochen"} Rückstand`}
        />
      </div>

      <div className={canManage ? "grid gap-6 xl:grid-cols-3" : undefined}>
        <Card className="xl:col-span-2">
          <CardHeader
            title="Mitglieder"
            description={canManage ? "Überfällige zuerst. „+1 Woche“ bucht eine Woche mit heutigem Datum." : "Überfällige zuerst."}
          />
          {rows.length === 0 ? (
            <CardBody>
              <EmptyState title="Keine beitragspflichtigen Mitglieder" />
            </CardBody>
          ) : (
            <>
              {/* Handy */}
              <ul className="divide-y divide-line/60 md:hidden">
                {rows.map((r) => (
                  <li key={r.id} className={cn("space-y-2 px-4 py-3", r.status.state === "overdue" && "bg-blood/5")}>
                    <div className="flex items-start justify-between gap-2">
                      <Link href={`/beitraege/${r.id}`} className="min-w-0 text-sm text-bone hover:text-red-300">
                        {memberDisplayName(r)}
                      </Link>
                      <RankBadge role={r.role} isAdmin={r.isAdmin} />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <DuesBadge coversUntil={r.status.coversUntil} weeklyAmount={weeklyAmount} />
                      {canManage && <OneWeekButton memberId={r.id} name={memberDisplayName(r)} amount={weeklyAmount} />}
                    </div>
                  </li>
                ))}
              </ul>

              {/* Desktop */}
              <div className="hidden md:block">
                <Table>
                  <thead>
                    <tr>
                      <TH>Mitglied</TH>
                      <TH>Rang</TH>
                      <TH>Status</TH>
                      <TH>Letzte Zahlung</TH>
                      {canManage && <TH className="w-28" />}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <TR key={r.id} className={r.status.state === "overdue" ? "bg-blood/5" : undefined}>
                        <TD>
                          <Link href={`/beitraege/${r.id}`} className="text-bone hover:text-red-300">
                            {memberDisplayName(r)}
                          </Link>
                        </TD>
                        <TD>
                          <RankBadge role={r.role} isAdmin={r.isAdmin} />
                        </TD>
                        <TD>
                          <DuesBadge coversUntil={r.status.coversUntil} weeklyAmount={weeklyAmount} />
                        </TD>
                        <TD className="whitespace-nowrap text-ash">{r.lastPaidAt ? formatDate(r.lastPaidAt) : "–"}</TD>
                        {canManage && (
                          <TD className="text-right">
                            <OneWeekButton memberId={r.id} name={memberDisplayName(r)} amount={weeklyAmount} />
                          </TD>
                        )}
                      </TR>
                    ))}
                  </tbody>
                </Table>
              </div>
            </>
          )}
        </Card>

        {canManage && (
          <div className="space-y-6">
            <Card>
              <CardHeader title="Beitrag buchen" description="Mehrere Wochen, Nachzahlung oder anderes Datum." />
              <CardBody>
                <DuesPaymentForm action={recordDuesPaymentAction} members={members} weeklyAmount={weeklyAmount} />
              </CardBody>
            </Card>

            <Card>
              <CardHeader title="Wochenbeitrag" description="Gilt für neue Buchungen. Bereits gebuchte Beiträge bleiben unverändert." />
              <CardBody>
                <ActionForm action={updateDuesAmountAction} className="flex flex-wrap items-start gap-3">
                  <Field name="amount" label="Betrag in $" className="min-w-36 flex-1">
                    <Input name="amount" inputMode="numeric" defaultValue={weeklyAmount} required />
                  </Field>
                  <SubmitButton variant="secondary" className="sm:mt-5">
                    Speichern
                  </SubmitButton>
                </ActionForm>
              </CardBody>
            </Card>
          </div>
        )}
      </div>
    </>
  );
}

function OneWeekButton({ memberId, name, amount }: { memberId: string; name: string; amount: number }) {
  return (
    <ActionButton
      action={recordOneWeekAction.bind(null, memberId)}
      confirmMessage={`Eine Woche Clubbeitrag (${formatMoney(amount)}) für ${name} mit heutigem Datum buchen?`}
      title="Eine Woche bezahlt, heute"
    >
      <Plus className="size-3.5" /> 1 Woche
    </ActionButton>
  );
}
