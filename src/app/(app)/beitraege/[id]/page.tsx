import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ActionButton } from "@/components/ui/form";
import { AccessDenied, Alert, BackLink, EmptyState } from "@/components/ui/misc";
import { PageHeader } from "@/components/ui/page-header";
import { RankBadge } from "@/components/ui/rank-badge";
import { Table, TD, TH, TR } from "@/components/ui/table";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { deleteDuesPaymentAction, recordDuesPaymentAction } from "@/features/dues/actions";
import { DuesBadge } from "@/features/dues/components/dues-badge";
import { DuesPaymentForm } from "@/features/dues/components/dues-payment-form";
import { isDuesMember } from "@/features/dues/queries";
import { getDuesAmount } from "@/features/dues/settings";
import { db } from "@/lib/db";
import { formatDate, formatMoney } from "@/lib/format";
import { memberDisplayName } from "@/lib/labels";

export const metadata: Metadata = { title: "Beiträge" };

export default async function MemberDuesPage({ params }: PageProps<"/beitraege/[id]">) {
  const user = await requireUser();
  if (!can(user, "dues.view")) return <AccessDenied />;
  const canManage = can(user, "dues.manage");
  const { id } = await params;

  const [member, weeklyAmount] = await Promise.all([
    db.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        roadName: true,
        role: true,
        isAdmin: true,
        active: true,
        duesPayments: {
          orderBy: [{ coversUntil: "desc" }, { createdAt: "desc" }],
          include: { recordedBy: { select: { name: true, roadName: true } } },
        },
      },
    }),
    getDuesAmount(),
  ]);
  if (!member) notFound();

  const payments = member.duesPayments;
  const total = payments.reduce((sum, p) => sum + p.amount, 0);
  const weeks = payments.reduce((sum, p) => sum + p.weeks, 0);
  const coveredUntil = payments[0]?.coversUntil ?? null;
  const owesDues = isDuesMember(member);
  const name = memberDisplayName(member);

  return (
    <>
      <PageHeader
        title={`Beiträge: ${member.roadName ?? member.name}`}
        description={`${payments.length} Zahlung${payments.length === 1 ? "" : "en"} · ${weeks} Wochen · insgesamt ${formatMoney(total)}`}
        back={<BackLink href="/beitraege">Alle Beiträge</BackLink>}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <RankBadge role={member.role} isAdmin={member.isAdmin} />
            {owesDues && <DuesBadge coversUntil={coveredUntil} weeklyAmount={weeklyAmount} />}
          </div>
        }
      />

      <div className={canManage ? "grid gap-6 xl:grid-cols-3" : "max-w-4xl"}>
        <Card className="xl:col-span-2">
          <CardHeader
            title="Zahlungen"
            description={canManage ? "Nur die letzte Zahlung lässt sich löschen; die Kassenbuchung wird mit gelöscht." : undefined}
          />
          {payments.length === 0 ? (
            <CardBody>
              <EmptyState title="Noch keine Zahlungen" />
            </CardBody>
          ) : (
            <Table>
              <thead>
                <tr>
                  <TH>Bezahlt am</TH>
                  <TH>Zeitraum</TH>
                  <TH className="text-right">Betrag</TH>
                  <TH>Erfasst von</TH>
                  <TH className="w-10" />
                </tr>
              </thead>
              <tbody>
                {payments.map((p, index) => (
                  <TR key={p.id}>
                    <TD className="whitespace-nowrap text-ash">{formatDate(p.paidAt)}</TD>
                    <TD>
                      <span className="whitespace-nowrap text-bone">
                        {formatDate(p.coversFrom)} – {formatDate(p.coversUntil)}
                      </span>
                      <span className="block text-xs text-ash">
                        {p.weeks} {p.weeks === 1 ? "Woche" : "Wochen"}
                        {p.note && ` · ${p.note}`}
                      </span>
                    </TD>
                    <TD className="whitespace-nowrap text-right text-emerald-300">+ {formatMoney(p.amount)}</TD>
                    <TD className="text-xs text-ash">{p.recordedBy ? memberDisplayName(p.recordedBy) : "–"}</TD>
                    <TD>
                      {index === 0 && canManage && (
                        <ActionButton
                          action={deleteDuesPaymentAction.bind(null, p.id)}
                          confirmMessage={`Zahlung über ${formatMoney(p.amount)} von ${name} löschen? Die Kassenbuchung wird ebenfalls gelöscht.`}
                          variant="ghost"
                          title="Löschen"
                        >
                          <Trash2 className="size-3.5" />
                          <span className="sr-only">Löschen</span>
                        </ActionButton>
                      )}
                    </TD>
                  </TR>
                ))}
              </tbody>
            </Table>
          )}
        </Card>

        {canManage && (
          <Card>
            <CardHeader title="Beitrag buchen" description={`Für ${name}.`} />
            <CardBody>
              {owesDues ? (
                <DuesPaymentForm action={recordDuesPaymentAction} members={[]} weeklyAmount={weeklyAmount} memberId={member.id} />
              ) : (
                <Alert tone="info">
                  {member.active ? "Hangarounds zahlen keinen Clubbeitrag." : "Das Mitglied ist inaktiv, es werden keine Beiträge gebucht."}
                </Alert>
              )}
            </CardBody>
          </Card>
        )}
      </div>
    </>
  );
}
