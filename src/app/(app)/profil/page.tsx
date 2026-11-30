import type { Metadata } from "next";
import { RankBadge } from "@/components/ui/rank-badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ActionForm, Field, Input, SubmitButton } from "@/components/ui/form";
import { DetailItem } from "@/components/ui/misc";
import { PageHeader } from "@/components/ui/page-header";
import { changeOwnPasswordAction } from "@/features/auth/actions";
import { PASSWORD_MIN_LENGTH } from "@/features/auth/password";
import { requireUser } from "@/features/auth/session";
import { DuesBadge } from "@/features/dues/components/dues-badge";
import { isDuesMember } from "@/features/dues/queries";
import { getDuesAmount } from "@/features/dues/settings";
import { db } from "@/lib/db";
import { formatDate, formatMoney } from "@/lib/format";

export const metadata: Metadata = { title: "Profil" };

export default async function ProfilePage() {
  const user = await requireUser();
  const member = await db.user.findUniqueOrThrow({
    where: { id: user.id },
    include: { duesPayments: { orderBy: [{ coversUntil: "desc" }, { createdAt: "desc" }], take: 5 } },
  });
  const owesDues = isDuesMember(member);
  const weeklyAmount = owesDues ? await getDuesAmount() : 0;

  return (
    <>
      <PageHeader title="Mein Profil" description="Deine Daten im Club und dein Passwort." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Mitgliedsdaten" />
          <CardBody>
            <dl className="grid grid-cols-2 gap-4">
              <DetailItem label="Name">{member.name}</DetailItem>
              <DetailItem label="Road Name">{member.roadName ?? "–"}</DetailItem>
              <DetailItem label="Benutzername">{member.username}</DetailItem>
              <DetailItem label="Rang">
                <RankBadge role={member.role} isAdmin={member.isAdmin} />
              </DetailItem>
              <DetailItem label="Beigetreten">{formatDate(member.joinedAt)}</DetailItem>
            </dl>
          </CardBody>
        </Card>

        {owesDues && (
          <Card>
            <CardHeader
              title="Clubbeitrag"
              description={`${formatMoney(weeklyAmount)} pro Woche, zu zahlen beim Secretary/Treasurer oder President.`}
            />
            <CardBody className="space-y-4">
              <DuesBadge coversUntil={member.duesPayments[0]?.coversUntil ?? null} weeklyAmount={weeklyAmount} className="text-sm" />
              {member.duesPayments.length > 0 && (
                <ul className="divide-y divide-line/60 rounded-md border border-line">
                  {member.duesPayments.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                      <span>
                        <span className="text-bone">
                          {p.weeks} {p.weeks === 1 ? "Woche" : "Wochen"}
                        </span>
                        <span className="text-ash">
                          {" "}
                          · bezahlt am {formatDate(p.paidAt)}, bis {formatDate(p.coversUntil)}
                        </span>
                      </span>
                      <span className="whitespace-nowrap text-emerald-300">{formatMoney(p.amount)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        )}

        <Card>
          <CardHeader title="Passwort ändern" description="Andere Geräte werden danach abgemeldet." />
          <CardBody>
            <ActionForm action={changeOwnPasswordAction} resetOnSuccess className="space-y-4">
              <Field name="currentPassword" label="Aktuelles Passwort">
                <Input name="currentPassword" type="password" autoComplete="current-password" required />
              </Field>
              <Field name="newPassword" label="Neues Passwort" hint={`Mindestens ${PASSWORD_MIN_LENGTH} Zeichen.`}>
                <Input name="newPassword" type="password" autoComplete="new-password" minLength={PASSWORD_MIN_LENGTH} required />
              </Field>
              <Field name="confirmPassword" label="Neues Passwort wiederholen">
                <Input name="confirmPassword" type="password" autoComplete="new-password" required />
              </Field>
              <SubmitButton>Passwort speichern</SubmitButton>
            </ActionForm>
          </CardBody>
        </Card>
      </div>
    </>
  );
}
