import type { Metadata } from "next";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { AccessDenied, BackLink, DetailItem } from "@/components/ui/misc";
import { PageHeader } from "@/components/ui/page-header";
import { can } from "@/features/auth/permissions";
import { requireUser } from "@/features/auth/session";
import { MapUpload } from "@/features/intel/components/map-upload";
import { getMapInfo } from "@/features/intel/map-settings";
import { formatDateTime, formatNumber } from "@/lib/format";

export const metadata: Metadata = { title: "Karte" };

export default async function MapPage() {
  const user = await requireUser();
  if (!can(user, "intel.manage")) return <AccessDenied message="Die Karte hochladen dürfen Sergeant at Arms, Enforcer, Vice President und President." />;
  const map = await getMapInfo();

  return (
    <>
      <PageHeader
        title="Karte"
        description="Die Server-Karte für die Akte. Die App zerlegt sie in Kacheln, damit man flüssig bis auf Straßenebene zoomen kann."
        back={<BackLink href="/akte">Zur Akte</BackLink>}
      />
      <div className="grid max-w-5xl gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Aktuelle Karte" />
          <CardBody>
            {map ? (
              <dl className="grid grid-cols-2 gap-4 text-sm">
                <DetailItem label="Größe">
                  {formatNumber(map.width)} × {formatNumber(map.height)} Pixel
                </DetailItem>
                <DetailItem label="Zoomstufen">{map.maxZoom + 1}</DetailItem>
                <DetailItem label="Hochgeladen">{formatDateTime(new Date(map.uploadedAt))}</DetailItem>
                <DetailItem label="Von">{map.uploadedBy ?? "–"}</DetailItem>
              </dl>
            ) : (
              <p className="text-sm text-ash">Noch keine Karte hochgeladen.</p>
            )}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title={map ? "Neue Karte hochladen" : "Karte hochladen"} />
          <CardBody className="space-y-4">
            <p className="text-sm leading-relaxed text-ash">
              Ein Bild der ganzen Insel, je größer desto schärfer (bis 16.384 Pixel pro Seite). Die Turfs sind relativ zum Bild gespeichert: Eine neue
              Karte muss den gleichen Ausschnitt zeigen, sonst verrutschen sie. Das Hochladen dauert je nach Bild ein bis zwei Minuten.
            </p>
            <MapUpload />
          </CardBody>
        </Card>
      </div>
    </>
  );
}
