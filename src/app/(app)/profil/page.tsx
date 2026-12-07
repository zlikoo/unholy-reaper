import type { Metadata } from "next";
import { RankBadge } from "@/components/ui/rank-badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ActionForm, Field, Input, SubmitButton } from "@/components/ui/form";
import { DetailItem } from "@/components/ui/misc";
import { PageHeader } from "@/components/ui/page-header";
import { changeOwnPasswordAction } from "@/features/auth/actions";
import { PASSWORD_MIN_LENGTH } from "@/features/auth/password";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { updateOwnPhoneAction } from "@/features/members/actions";
import { getAttendanceStats } from "@/features/church/queries";
import { WarningBadges } from "@/features/warnings/components/warning-badges";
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
    include: {
      duesPayments: { orderBy: [{ coversUntil: "desc" }, { createdAt: "desc" }], take: 5 },
      warnings: { orderBy: [{ status: "asc" }, { date: "desc" }] },
    },
  });
  const owesDues = isDuesMember(member);
  const weeklyAmount = owesDues ? await getDuesAmount() : 0;
  const church = can(user, "church.view") ? await getAttendanceStats(10, user.id) : null;
  const myChurch = church?.stats.get(user.id);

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
              <DetailItem label="Telefon">{member.phone ?? "–"}</DetailItem>
              <DetailItem label="Rang">
                <RankBadge role={member.role} isAdmin={member.isAdmin} />
              </DetailItem>
              <DetailItem label="Beigetreten">{formatDate(member.joinedAt)}</DetailItem>
              {church && church.meetingCount > 0 && (
                <DetailItem label={`Church (letzte ${church.meetingCount})`} className="col-span-2">
                  {myChurch ? (
                    <>
                      <span className="text-emerald-300">{myChurch.PRESENT}× anwesend</span>
                      {" · "}
                      <span className="text-amber-200">{myChurch.EXCUSED}× entschuldigt</span>
                      {" · "}
                      <span className="text-red-300">{myChurch.ABSENT}× gefehlt</span>
                    </>
                  ) : (
                    "Nicht erfasst"
                  )}
                </DetailItem>
              )}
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

        {member.warnings.length > 0 && (
          <Card>
            <CardHeader title="Meine Verwarnungen" description="Fragen dazu klärst du mit dem Sergeant at Arms." />
            <ul className="divide-y divide-line/60">
              {member.warnings.map((w) => (
                <li key={w.id} className="space-y-1.5 px-5 py-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-ash">
                      {formatDate(w.date)}
                      {w.rule && ` · ${w.rule}`}
                    </span>
                    <WarningBadges type={w.type} status={w.status} />
                  </div>
                  <p className="whitespace-pre-line text-bone/85">{w.incident}</p>
                  {w.sanction && <p className="text-xs text-ash">Konsequenz: {w.sanction}</p>}
                </li>
              ))}
            </ul>
          </Card>
        )}

        <Card id="telefon" className="scroll-mt-20 self-start">
          <CardHeader
            title="Telefonnummer"
            description={
              member.role === "UNITY"
                ? "Unity-Konten stehen nicht in den Notfallkontakten. Leer lassen und speichern entfernt sie."
                : member.role === "HANGAROUND"
                ? "Kommt in die Notfallkontakte, sobald du Prospect bist. Leer lassen und speichern entfernt sie."
                : "Steht in den Notfallkontakten, die alle ab Prospect sehen. Leer lassen und speichern entfernt sie."
            }
          />
          <CardBody>
            <ActionForm action={updateOwnPhoneAction} className="space-y-4">
              <Field name="phone" label="Nummer">
                <Input name="phone" type="tel" defaultValue={member.phone ?? ""} placeholder="z. B. 555-0142" maxLength={20} />
              </Field>
              <SubmitButton>Nummer speichern</SubmitButton>
            </ActionForm>
          </CardBody>
        </Card>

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
