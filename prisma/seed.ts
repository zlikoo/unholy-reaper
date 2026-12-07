// Beispieldaten zum Testen. Alle Namen und Daten sind frei erfunden (In-Game-Daten).
//
//   npm run db:seed            füllt eine leere Datenbank
//   npm run db:seed -- --force löscht vorhandene Daten und füllt neu
//
// Alle Demo-Konten haben das Passwort aus DEMO_PASSWORD.

import "dotenv/config";
import bcrypt from "bcryptjs";
import { createPrismaClient } from "../src/lib/prisma-client";
import { encryptSecret } from "../src/lib/crypto";
import { addCalendarDays, zonedTimeToDate } from "../src/lib/dates";
import type { Role } from "../src/generated/prisma/enums";
import { DEFAULT_RULES } from "../src/features/rules/default-rules";
import { DEFAULT_PRICE_LIST } from "../src/features/prices/default-prices";
import { DEFAULT_RECIPES } from "../src/features/recipes/default-recipes";
import { guessWeaponKind } from "../src/features/weapons/kind";

const DEMO_PASSWORD = "reaper123";
const db = createPrismaClient();

const DAY = 24 * 60 * 60 * 1000;
const now = Date.now();
/** Zeitpunkt vor `days` Tagen, optional mit Stunde (UTC) */
const daysAgo = (days: number, hour = 19) => {
  const d = new Date(now - days * DAY);
  d.setUTCHours(hour, (days * 7) % 60, 0, 0);
  // Nie in der Zukunft (sonst stünde im Log "in 3 Stunden")
  return d.getTime() > now ? new Date(now - Math.max(days * DAY, 10 * 60 * 1000)) : d;
};
/** Termin in `days` Tagen zur vollen Stunde (Ortszeit APP_TIMEZONE) */
const daysAhead = (days: number, hour = 19) => {
  const d = new Date(now + days * DAY);
  const local = new Intl.DateTimeFormat("en-CA", { timeZone: process.env.APP_TIMEZONE || "Europe/Berlin" }).format(d);
  const [y, m, day] = local.split("-").map(Number);
  return zonedTimeToDate(y, m, day, hour, 0);
};

async function wipe() {
  await db.activityLog.deleteMany();
  await db.priceItem.deleteMany();
  await db.priceCategory.deleteMany();
  await db.recipe.deleteMany();
  await db.duesPayment.deleteMany();
  await db.meetingAttendance.deleteMany();
  await db.meetingResolution.deleteMany();
  await db.meeting.deleteMany();
  await db.warning.deleteMany();
  await db.postRsvp.deleteMany();
  await db.mapPlace.deleteMany();
  await db.turf.deleteMany();
  await db.intelGroup.deleteMany();
  await db.mapTile.deleteMany();
  await db.weaponMovement.deleteMany();
  await db.weapon.deleteMany();
  await db.lockerAccess.deleteMany();
  await db.locker.deleteMany();
  await db.transaction.deleteMany();
  await db.vehicle.deleteMany();
  await db.post.deleteMany();
  await db.clubRule.deleteMany();
  await db.session.deleteMany();
  await db.user.updateMany({ data: { sponsorId: null } });
  await db.user.deleteMany();
  await db.setting.deleteMany();
}

async function main() {
  const force = process.argv.includes("--force");
  const existingUsers = await db.user.count();
  if (existingUsers > 0 && !force) {
    console.log(
      `Die Datenbank enthält bereits ${existingUsers} Mitglieder. Seed abgebrochen.\n` +
        "Zum Überschreiben: npm run db:seed -- --force (löscht ALLE Daten!)",
    );
    return;
  }
  if (force) {
    console.log("Lösche vorhandene Daten …");
    await wipe();
  }

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  // ---------------------------------------------------------------- Mitglieder
  const memberData: Array<{
    key: string;
    username: string;
    /** Telefonnummer (Notfallkontakte) */
    phone?: string;
    name: string;
    roadName: string;
    role: Role;
    joinedDaysAgo: number;
    active?: boolean;
    notes?: string;
    sponsor?: string;
    isAdmin?: boolean;
  }> = [
    { key: "grim", username: "grim", phone: "555-0101", name: "Elias Voss", roadName: "Grim", role: "PRESIDENT", joinedDaysAgo: 420, notes: "Gründungsmitglied. Hat das Chapter in Blaine County aufgebaut." },
    { key: "hatchet", username: "hatchet", phone: "555-0102", name: "Marcus Kane", roadName: "Hatchet", role: "VICE_PRESIDENT", joinedDaysAgo: 400 },
    { key: "bones", username: "bones", phone: "555-0113", name: "Dante Ruiz", roadName: "Bones", role: "SERGEANT_AT_ARMS", joinedDaysAgo: 310, notes: "Zuständig für Sicherheit und das Waffenlager." },
    { key: "ledger", username: "ledger", phone: "555-0144", name: "Lena Hartmann", roadName: "Ledger", role: "TREASURER", joinedDaysAgo: 250, notes: "Führt die Clubkasse." },
    { key: "wheels", username: "wheels", phone: "555-0177", name: "Ray Castillo", roadName: "Wheels", role: "ROAD_CAPTAIN", joinedDaysAgo: 280, notes: "Plant die Ausfahrten und hält die Club-Bikes in Schuss." },
    { key: "tank", username: "tank", phone: "555-0166", name: "Boris Kowalski", roadName: "Tank", role: "ENFORCER", joinedDaysAgo: 210, notes: "Sorgt bei Treffen und Ausfahrten für Ordnung." },
    { key: "byte", username: "byte", phone: "555-0128", name: "Mia Novak", roadName: "Byte", role: "MEMBER", isAdmin: true, joinedDaysAgo: 120, notes: "Fullpatch, kümmert sich als Admin um das Verwaltungstool." },
    { key: "spoke", username: "spoke", phone: "555-0190", name: "Tommy Walsh", roadName: "Spoke", role: "MEMBER", joinedDaysAgo: 160, notes: "Mechaniker, kümmert sich um die Bikes." },
    { key: "rust", username: "rust", phone: "555-0135", name: "Viktor Petrov", roadName: "Rust", role: "MEMBER", joinedDaysAgo: 95 },
    { key: "smoke", username: "smoke", phone: "555-0150", name: "Jesse Carter", roadName: "Smoke", role: "MEMBER", joinedDaysAgo: 200, active: false, notes: "Seit Oktober inaktiv (Charakter pausiert)." },
    { key: "rookie", username: "rookie", name: "Kid Morales", roadName: "Rookie", role: "PROSPECT", joinedDaysAgo: 21, notes: "Prospect seit drei Wochen.", sponsor: "spoke" },
    { key: "dust", username: "dust", phone: "555-0199", name: "Danny Reyes", roadName: "Dust", role: "HANGAROUND", joinedDaysAgo: 6, notes: "Hilft in der Werkstatt aus.", sponsor: "rust" },
    { key: "unity", username: "unity", name: "Sam Becker", roadName: "Unity", role: "UNITY", joinedDaysAgo: 2, notes: "Server-Team (Unity): sieht alles wie der President, ändert nichts." },
  ];

  const users: Record<string, { id: string; name: string }> = {};
  for (const m of memberData) {
    const user = await db.user.create({
      data: {
        username: m.username,
        passwordHash,
        name: m.name,
        roadName: m.roadName,
        phone: m.phone ?? null,
        role: m.role,
        active: m.active ?? true,
        isAdmin: m.isAdmin ?? false,
        joinedAt: daysAgo(m.joinedDaysAgo, 12),
        notes: m.notes,
      },
    });
    users[m.key] = user;
  }
  const u = (key: string) => users[key].id;
  for (const m of memberData) {
    if (m.sponsor) await db.user.update({ where: { id: u(m.key) }, data: { sponsorId: u(m.sponsor) } });
  }

  // ---------------------------------------------------------------- Clubregeln
  await db.clubRule.createMany({
    data: DEFAULT_RULES.map((rule, index) => ({ ...rule, sortOrder: index })),
  });

  // ---------------------------------------------------------------- Einstellungen
  await db.setting.create({ data: { key: "treasury.approvalThreshold", value: "10000" } });
  await db.setting.create({ data: { key: "dues.weeklyAmount", value: "500" } });
  await db.setting.create({
    data: { key: "radio.channels", value: JSON.stringify({ primary: "312", secondary: "487", auto: "205", updatedById: u("bones") }) },
  });

  // ---------------------------------------------------------------- Fahrzeuge
  await db.vehicle.createMany({
    data: [
      { model: "Western Daemon", plate: "UR 001", type: "MOTORCYCLE", ownerId: null, status: "IN_GARAGE", location: "Clubhaus Sandy Shores", notes: "Club-Bike für Prospects." },
      { model: "Western Zombie Chopper", plate: "GRIM 13", type: "MOTORCYCLE", ownerId: u("grim"), status: "ON_ROAD", location: "Route 68" },
      { model: "Western Nightblade", plate: "HTCHT 66", type: "MOTORCYCLE", ownerId: u("hatchet"), status: "IN_GARAGE", location: "Clubhaus Sandy Shores" },
      { model: "LCC Avarus", plate: "BONES 7", type: "MOTORCYCLE", ownerId: u("bones"), status: "DAMAGED", location: "Werkstatt Paleto Bay", notes: "Getriebeschaden nach Verfolgungsjagd." },
      { model: "Western Gargoyle", plate: "SPOKE 21", type: "MOTORCYCLE", ownerId: u("spoke"), status: "IMPOUNDED", location: "LSPD Impound, Mission Row", notes: "Beschlagnahmt nach Verkehrskontrolle. Auslöse: 2.500 $." },
      { model: "Western Wolfsbane", plate: "RUST 88", type: "MOTORCYCLE", ownerId: u("rust"), status: "IN_GARAGE", location: "Garage Grapeseed" },
      { model: "Vapid Sandking XL", plate: "UR 100", type: "CAR", ownerId: null, status: "IN_GARAGE", location: "Clubhaus Sandy Shores", notes: "Begleitfahrzeug für Ausfahrten." },
      { model: "Declasse Burrito", plate: "UR 200", type: "CAR", ownerId: null, status: "ON_ROAD", location: "Unterwegs nach Los Santos", notes: "Transporter für Ersatzteile." },
      { model: "Nagasaki Blazer (Quad)", plate: "UR 300", type: "OTHER", ownerId: null, status: "IN_GARAGE", location: "Clubhaus Sandy Shores" },
    ],
  });

  // ---------------------------------------------------------------- Kasse
  const tx = (
    days: number,
    type: "DEPOSIT" | "WITHDRAWAL",
    amount: number,
    category: "DONATION" | "SALE" | "WEAPONS" | "VEHICLES" | "OTHER",
    description: string,
    memberKey: string | null,
    createdBy: string,
    status: "APPROVED" | "PENDING" | "REJECTED" = "APPROVED",
    reviewedBy?: string,
  ) => ({
    type,
    amount,
    category,
    description,
    memberId: memberKey ? u(memberKey) : null,
    date: daysAgo(days),
    status,
    createdById: u(createdBy),
    reviewedById: reviewedBy ? u(reviewedBy) : null,
    reviewedAt: reviewedBy ? daysAgo(days - 0.2) : null,
    createdAt: daysAgo(days),
  });

  await db.transaction.createMany({
    data: [
      tx(45, "DEPOSIT", 40000, "OTHER", "Startkapital aus der alten Kasse", null, "ledger"),
      tx(27, "WITHDRAWAL", 3200, "VEHICLES", "Reparatur Avarus (Getriebe)", "bones", "ledger"),
      tx(25, "DEPOSIT", 8500, "SALE", "Verkauf Ersatzteile an Werkstatt Harmony", "spoke", "ledger"),
      tx(23, "WITHDRAWAL", 6000, "WEAPONS", "Ankauf Munition (20 Schachteln)", "bones", "hatchet"),
      tx(21, "DEPOSIT", 1500, "DONATION", "Aufnahmegebühr Prospect", "rookie", "ledger"),
      tx(19, "WITHDRAWAL", 2500, "VEHICLES", "Auslöse Gargoyle beim LSPD", "spoke", "ledger"),
      tx(17, "DEPOSIT", 12000, "SALE", "Verkauf Western Bagger an Händler", null, "grim"),
      tx(15, "WITHDRAWAL", 14000, "WEAPONS", "Ankauf 2x Pump Shotgun", "bones", "hatchet", "APPROVED", "ledger"),
      tx(13, "WITHDRAWAL", 850, "OTHER", "Getränke für die Clubbar", null, "ledger"),
      tx(9, "WITHDRAWAL", 18000, "VEHICLES", "Neuer Transporter", null, "hatchet", "REJECTED", "grim"),
      tx(8, "DEPOSIT", 5400, "SALE", "Verkauf Schrottteile", "rust", "ledger"),
      tx(6, "WITHDRAWAL", 1200, "VEHICLES", "Tankfüllungen Ausfahrt Paleto", null, "ledger"),
      tx(4, "DEPOSIT", 3000, "DONATION", "Spende von Freunden des Clubs", null, "grim"),
      tx(3, "WITHDRAWAL", 4500, "WEAPONS", "Schutzwesten (3 Stück)", "bones", "ledger"),
      tx(1, "DEPOSIT", 7200, "SALE", "Verkauf Teile an Benny's", "spoke", "ledger"),
      tx(0.5, "WITHDRAWAL", 15000, "VEHICLES", "Anzahlung neues Club-Bike (Western Bagger)", null, "hatchet", "PENDING"),
    ],
  });

  // ---------------------------------------------------------------- Preisliste (Beispielpreise)
  // Die Migration legt die Namen ohne Preise an; für die Demo kommen Preise und Details dazu.
  await db.priceItem.deleteMany();
  await db.priceCategory.deleteMany();
  const demoPrices: Record<string, number> = {
    "Tropic Igel": 2500, Billigpistole: 3000, Bretta: 4500, "Bretta Storm": 5500, Klog: 5000, "EM 1911": 6000, "Bretta 92 (MK2)": 8500,
    "Raving Bull": 7000, "Raving Bull (MK2)": 9500, "Western Pisole": 6500, "Piraten Pistole": 4000,
    "Klog A": 14000, Kek9: 12000, Spider: 13000, Scorp: 15000, "Thick Saui MPX": 18000, Otzi: 16000,
    "Double Barrel": 9000, "Abgesägte": 8000, Bamington: 12000, "Bamington MK2": 16000, "Bamington Slug": 14000, Molli: 1500,
    "MP V": 25000, "AMK S 47": 30000, "Thicksauer PDW": 28000, "EM 4": 35000, "EM 16": 38000, "AMK 47": 40000, "SCUR H": 45000, PFAL: 42000,
    L95A2: 60000,
    "25 ACP": 100, "38 ACP": 120, "45 ACP": 150, "50 ACP": 200, "65 SCHROT": 180, "76 SCHROT": 220, "556 NATO": 300, "762 NATO": 350, "12,7 NATO": 600, "44 ACP": 160, Slug: 250,
  };
  const demoDetails: Record<string, { ammo: string; rounds: number; joule: number; range: number }> = {
    "Bretta Storm": { ammo: "38 ACP", rounds: 12, joule: 30, range: 80 },
    Bretta: { ammo: "25 ACP", rounds: 12, joule: 25, range: 60 },
    "EM 1911": { ammo: "45 ACP", rounds: 7, joule: 40, range: 80 },
    "AMK 47": { ammo: "762 NATO", rounds: 30, joule: 55, range: 200 },
    L95A2: { ammo: "12,7 NATO", rounds: 5, joule: 150, range: 800 },
  };
  // Demo: ein paar Pistolen und Schrotflinten sind im Spiel legal, der Rest gilt als illegal
  const demoLegal = new Set(["Bretta", "EM 1911", "Western Pisole", "Double Barrel"]);
  for (const [ci, category] of DEFAULT_PRICE_LIST.entries()) {
    await db.priceCategory.create({
      data: {
        name: category.name,
        sortOrder: ci,
        showLegal: category.showLegal ?? false,
        items: {
          create: category.items.map((item, ii) => ({
            name: item.name,
            price: demoPrices[item.name] ?? null,
            legal: demoLegal.has(item.name),
            sortOrder: ii,
            ...demoDetails[item.name],
          })),
        },
      },
    });
  }

  // ---------------------------------------------------------------- Rezepte (legt auch die Migration an)
  await db.recipe.deleteMany();
  await db.recipe.createMany({ data: DEFAULT_RECIPES.map((r, i) => ({ ...r, sortOrder: i })) });

  // ---------------------------------------------------------------- Clubbeiträge (wöchentlich 500 $)
  // [vor wie vielen Tagen bezahlt, Wochen]. Rust hat noch nie gezahlt, Bones und Wheels sind im Rückstand.
  const duesData: Record<string, Array<[number, number]>> = {
    grim: [[21, 2], [7, 2]],
    hatchet: [[25, 4]],
    bones: [[20, 1]],
    ledger: [[13, 2]],
    wheels: [[10, 1]],
    tank: [[9, 2]],
    byte: [[14, 3]],
    spoke: [[11, 2]],
    rookie: [[6, 1]],
  };
  for (const [key, payments] of Object.entries(duesData)) {
    let coveredUntil: Date | null = null;
    for (const [days, weeks] of payments) {
      const paidAt = daysAgo(days);
      const coversFrom: Date = coveredUntil ?? addCalendarDays(paidAt, 0);
      const coversUntil = addCalendarDays(coversFrom, weeks * 7);
      coveredUntil = coversUntil;
      const amount = weeks * 500;
      const transaction = await db.transaction.create({
        data: {
          ...tx(days, "DEPOSIT", amount, "OTHER", `Clubbeitrag ${weeks} ${weeks === 1 ? "Woche" : "Wochen"} (bis ${coversUntil.toLocaleDateString("de-DE", { timeZone: process.env.APP_TIMEZONE || "Europe/Berlin", day: "2-digit", month: "2-digit", year: "numeric" })})`, key, "ledger"),
          category: "DUES",
        },
      });
      await db.duesPayment.create({
        data: { memberId: u(key), weeks, amount, paidAt, coversFrom, coversUntil, transactionId: transaction.id, recordedById: u("ledger") },
      });
    }
  }

  // ---------------------------------------------------------------- Church
  type Att = "PRESENT" | "EXCUSED" | "ABSENT";
  const churchData: Array<{
    days: number;
    location: string;
    minutes: string;
    attendance: Record<string, Att>;
    resolutions: Array<{ title: string; description?: string; majority: "SIMPLE" | "TWO_THIRDS"; yes: number; no: number; abstain: number }>;
  }> = [
    {
      days: 22,
      location: "Clubhaus Sandy Shores",
      minutes: "**Themen**\n- Aufnahme von Kid Morales als Prospect (Sponsor: Spoke)\n- Bericht Sergeant at Arms: Ärger mit den Lost Souls am Highway 68\n\n**Aufgaben**\n- Bones kümmert sich um neue Schutzwesten\n- Wheels plant die nächste Ausfahrt nach Paleto",
      attendance: { grim: "PRESENT", hatchet: "PRESENT", bones: "PRESENT", ledger: "PRESENT", wheels: "PRESENT", tank: "PRESENT", byte: "PRESENT", spoke: "PRESENT", rust: "EXCUSED", smoke: "ABSENT" },
      resolutions: [{ title: "Kid Morales „Rookie“ wird Prospect", description: "Sponsor: Spoke. Prospect-Zeit mindestens 8 Wochen.", majority: "TWO_THIRDS", yes: 8, no: 0, abstain: 0 }],
    },
    {
      days: 15,
      location: "Clubhaus Sandy Shores",
      minutes: "**Kassenbericht** (Ledger): Kasse stabil, Ausgaben für Waffen über Plan.\n\n**Themen**\n1. Umstellung auf wöchentlichen Clubbeitrag\n2. Vorschlag zweites Clubhaus in Paleto Bay\n\nSmoke ist auf eigenen Wunsch ausgetreten.",
      attendance: { grim: "PRESENT", hatchet: "PRESENT", bones: "PRESENT", ledger: "PRESENT", wheels: "EXCUSED", tank: "PRESENT", byte: "PRESENT", spoke: "PRESENT", rust: "ABSENT" },
      resolutions: [
        { title: "Clubbeitrag: 500 $ pro Woche", description: "Gilt ab sofort für alle Mitglieder ab Prospect. Zahlung beim Secretary/Treasurer.", majority: "SIMPLE", yes: 6, no: 1, abstain: 0 },
        { title: "Zweites Clubhaus in Paleto Bay", majority: "TWO_THIRDS", yes: 4, no: 3, abstain: 0 },
      ],
    },
    {
      days: 8,
      location: "Clubhaus Sandy Shores",
      minutes: "**Themen**\n- Anschaffung eines neuen Club-Bikes\n- Dust möchte Hangaround werden (Sponsor: Rust)\n- Ausfahrt Paleto: Treffpunkt Clubhaus, 20 Uhr",
      attendance: { grim: "PRESENT", hatchet: "PRESENT", bones: "PRESENT", ledger: "PRESENT", wheels: "PRESENT", tank: "PRESENT", byte: "PRESENT", spoke: "PRESENT", rust: "PRESENT" },
      resolutions: [
        { title: "Western Bagger als Club-Bike anschaffen (bis 30.000 $)", majority: "SIMPLE", yes: 7, no: 1, abstain: 1 },
        { title: "Dust wird Hangaround", description: "Sponsor: Rust.", majority: "SIMPLE", yes: 9, no: 0, abstain: 0 },
      ],
    },
  ];
  for (const c of churchData) {
    await db.meeting.create({
      data: {
        title: "Church",
        date: daysAhead(-c.days, 20),
        location: c.location,
        minutes: c.minutes,
        createdById: u("ledger"),
        createdAt: daysAgo(c.days),
        attendance: { create: Object.entries(c.attendance).map(([key, status]) => ({ memberId: u(key), status })) },
        resolutions: {
          create: c.resolutions.map((r, i) => ({
            title: r.title,
            description: r.description ?? null,
            majority: r.majority,
            votesYes: r.yes,
            votesNo: r.no,
            votesAbstain: r.abstain,
            sortOrder: i,
          })),
        },
      },
    });
  }

  // ---------------------------------------------------------------- Verwarnungen
  await db.warning.createMany({
    data: [
      {
        memberId: u("rust"),
        type: "STRIKE",
        status: "OPEN",
        date: daysAgo(15, 12),
        rule: "Church Is Sacred",
        incident: "Unentschuldigt bei der Church gefehlt, obwohl die Teilnahme zugesagt war. Zweites Mal in Folge ohne Abmeldung.",
        statement: "War kurzfristig in Los Santos festgehalten, hat aber nicht Bescheid gegeben.",
        sanction: "500 $ in die Clubkasse, nächste Church Pflicht.",
        createdById: u("bones"),
        createdAt: daysAgo(14),
      },
      {
        memberId: u("rookie"),
        type: "WARNING",
        status: "OPEN",
        date: daysAgo(4, 12),
        rule: "Pflichten eines Prospects",
        incident: "Club-Bike UR 001 ohne Absprache genutzt und mit leerem Tank zurückgebracht.",
        statement: "Dachte, das Bike sei für Prospects freigegeben.",
        sanction: "Eine Woche Garagendienst.",
        createdById: u("bones"),
        createdAt: daysAgo(3),
      },
      {
        memberId: u("spoke"),
        type: "WARNING",
        status: "RESOLVED",
        date: daysAgo(19, 12),
        rule: "Respect The Chain Of Command",
        incident: "Bei einer Verkehrskontrolle gegen die Absprache Widerstand geleistet; der Gargoyle wurde beschlagnahmt und die Kasse musste die Auslöse zahlen.",
        sanction: "Auslöse von 2.500 $ an die Kasse zurückgezahlt.",
        createdById: u("hatchet"),
        resolvedAt: daysAgo(11),
        createdAt: daysAgo(18),
      },
    ],
  });

  // ---------------------------------------------------------------- Schließfächer
  // Hangarounds bekommen nie Zugriff auf Schließfächer.
  const allRoles: Role[] = ["PRESIDENT", "VICE_PRESIDENT", "SERGEANT_AT_ARMS", "TREASURER", "ROAD_CAPTAIN", "ENFORCER", "MEMBER", "PROSPECT"];
  const fullMembers = allRoles.filter((r) => r !== "PROSPECT");
  const lockerData: Array<{
    key: string;
    name: string;
    number: string;
    location: string | null;
    code: string;
    /** Mitglied (Schlüssel), auf das das Fach läuft; null = noch keiner eingetragen */
    owner: string | null;
    paidAt: Date | null;
    roles: Role[];
    notes: string | null;
  }> = [
    // Die beiden ersten echten Fächer aus der Club-Liste
    { key: "ezekiel", name: "Moonshine", number: "84043155", location: null, code: "0000", owner: "spoke", paidAt: daysAgo(16, 12), roles: fullMembers, notes: null },
    { key: "adjovi", name: "Hasch / Muffins", number: "73925557", location: null, code: "0000", owner: "rust", paidAt: daysAgo(12, 12), roles: fullMembers, notes: null },
    // Beispiel-Fächer für das Waffenlager
    { key: "keller", name: "Clubhaus Keller", number: "01", location: "Clubhaus Sandy Shores, Keller", code: "4471", owner: "bones", paidAt: daysAgo(3, 12), roles: fullMembers, notes: "Standardfach für ausgabefähige Waffen." },
    { key: "kammer", name: "Waffenkammer", number: "02", location: "Clubhaus Sandy Shores, Hinterzimmer", code: "9013", owner: "bones", paidAt: daysAgo(6, 12), roles: ["PRESIDENT", "VICE_PRESIDENT", "SERGEANT_AT_ARMS"], notes: "Nur für Officers mit Waffenverantwortung." },
    { key: "werkstatt", name: "Werkstatt-Spind", number: "03", location: "Clubhaus Sandy Shores, Werkstatt", code: "1234", owner: null, paidAt: null, roles: allRoles, notes: "Auch für Prospects." },
    { key: "reserve", name: "Notreserve Paleto", number: "07", location: "Paleto Bay, Lagerhalle 4", code: "666", owner: "grim", paidAt: daysAgo(14, 12), roles: ["PRESIDENT", "VICE_PRESIDENT"], notes: "Nur im Ernstfall öffnen." },
  ];
  const lockers: Record<string, { id: string; name: string }> = {};
  for (const l of lockerData) {
    const locker = await db.locker.create({
      data: {
        name: l.name,
        number: l.number,
        location: l.location,
        ownerId: l.owner ? u(l.owner) : null,
        paidAt: l.paidAt,
        codeEncrypted: encryptSecret(l.code),
        notes: l.notes,
        access: { create: l.roles.map((role) => ({ role })) },
      },
    });
    lockers[l.key] = locker;
  }

  // ---------------------------------------------------------------- Waffen
  type WeaponSeed = {
    name: string;
    serialNumber?: string;
    quantity: number;
    status: "IN_STOCK" | "ISSUED" | "LOST";
    locker?: string;
    holder?: string;
    issuedDaysAgo?: number;
    fromLocker?: string;
    notes?: string;
  };
  const weaponData: WeaponSeed[] = [
    { name: "Pistole .50", quantity: 1, status: "IN_STOCK", locker: "keller" },
    { name: "Pistole .50", quantity: 1, status: "ISSUED", holder: "bones", issuedDaysAgo: 12, fromLocker: "keller" },
    { name: "Combat Pistol", quantity: 1, status: "ISSUED", holder: "grim", issuedDaysAgo: 30, fromLocker: "kammer" },
    { name: "Micro SMG", quantity: 1, status: "IN_STOCK", locker: "kammer" },
    { name: "Pump Shotgun", quantity: 1, status: "ISSUED", holder: "spoke", issuedDaysAgo: 5, fromLocker: "keller" },
    { name: "Pump Shotgun", quantity: 1, status: "IN_STOCK", locker: "kammer" },
    { name: "Sawed-Off Shotgun", quantity: 1, status: "LOST", holder: "smoke", notes: "Bei Polizeikontrolle verloren." },
    { name: "Messer", quantity: 6, status: "IN_STOCK", locker: "werkstatt" },
    { name: "Schlagstock", quantity: 4, status: "IN_STOCK", locker: "werkstatt" },
    { name: "Munition 9mm (Schachtel)", quantity: 30, status: "IN_STOCK", locker: "keller" },
    { name: "Munition 9mm (Schachtel)", quantity: 10, status: "ISSUED", holder: "rust", issuedDaysAgo: 2, fromLocker: "keller" },
    { name: "Schutzweste", quantity: 5, status: "IN_STOCK", locker: "keller" },
    { name: "Schutzweste", quantity: 2, status: "ISSUED", holder: "hatchet", issuedDaysAgo: 3, fromLocker: "keller" },
    { name: "Assault Rifle", quantity: 2, status: "IN_STOCK", locker: "reserve", notes: "Nur auf Anweisung des Presidents." },
    { name: "45 ACP", quantity: 120, status: "IN_STOCK", locker: "kammer" },
    { name: "556 NATO", quantity: 200, status: "IN_STOCK", locker: "kammer" },
    { name: "65 SCHROT", quantity: 48, status: "IN_STOCK", locker: "kammer" },
    { name: "Molotov", quantity: 6, status: "IN_STOCK", locker: "keller" },
    { name: "Nagelband", quantity: 2, status: "IN_STOCK", locker: "werkstatt" },
  ];

  for (const w of weaponData) {
    const locker = w.locker ? lockers[w.locker] : null;
    const weapon = await db.weapon.create({
      data: {
        name: w.name,
        kind: guessWeaponKind(w.name) ?? "WEAPON",
        serialNumber: w.serialNumber ?? null,
        quantity: w.quantity,
        status: w.status,
        lockerId: locker?.id ?? null,
        holderId: w.holder ? u(w.holder) : null,
        issuedAt: w.issuedDaysAgo !== undefined ? daysAgo(w.issuedDaysAgo) : null,
        notes: w.notes ?? null,
        createdAt: daysAgo(40),
      },
    });
    const base = { weaponId: weapon.id, weaponName: w.name, serialNumber: w.serialNumber ?? null };
    const stockLocker = locker ?? (w.fromLocker ? lockers[w.fromLocker] : lockers.keller);
    await db.weaponMovement.create({
      data: {
        ...base,
        type: "STOCK_IN",
        quantity: w.quantity,
        date: daysAgo(40),
        performedById: u("bones"),
        lockerId: stockLocker.id,
        lockerName: stockLocker.name,
      },
    });
    if (w.status === "ISSUED" && w.holder) {
      const from = lockers[w.fromLocker ?? "keller"];
      await db.weaponMovement.create({
        data: {
          ...base,
          type: "ISSUE",
          quantity: w.quantity,
          memberId: u(w.holder),
          date: daysAgo(w.issuedDaysAgo ?? 1),
          performedById: u("bones"),
          lockerId: from.id,
          lockerName: from.name,
        },
      });
    }
    if (w.status === "LOST" && w.holder) {
      await db.weaponMovement.create({
        data: { ...base, type: "ISSUE", quantity: w.quantity, memberId: u(w.holder), date: daysAgo(25), performedById: u("bones"), lockerId: lockers.keller.id, lockerName: lockers.keller.name },
      });
      await db.weaponMovement.create({
        data: { ...base, type: "LOST", quantity: w.quantity, memberId: u(w.holder), date: daysAgo(18), performedById: u("bones"), note: w.notes },
      });
    }
  }

  // ---------------------------------------------------------------- Schwarzes Brett
  await db.post.createMany({
    data: [
      {
        title: "Hausregeln im Clubhaus",
        content:
          "1. Keine Fremden im Hinterzimmer.\n2. Waffen werden nur über Bones ausgegeben und sofort im Tool eingetragen.\n3. Club-Fahrzeuge nach jeder Fahrt wieder einlagern.\n4. Was im Club besprochen wird, bleibt im Club.",
        category: "IMPORTANT",
        audience: "PROSPECTS",
        pinned: true,
        authorId: u("grim"),
        createdAt: daysAgo(30),
      },
      {
        title: "Church am Sonntag",
        content: "Pflichttermin für alle Members. Themen: neue Prospects, Kasse, Ausfahrt nach Paleto.",
        category: "EVENT",
        audience: "MEMBERS",
        pinned: true,
        eventAt: daysAhead(4, 19),
        authorId: u("hatchet"),
        createdAt: daysAgo(2),
      },
      {
        title: "Ausfahrt nach Paleto Bay",
        content: "Treffpunkt Clubhaus Sandy Shores. Wer kein eigenes Bike hat, meldet sich bei Spoke wegen der Daemon.",
        category: "RIDE",
        audience: "PROSPECTS",
        eventAt: daysAhead(2, 18),
        authorId: u("spoke"),
        createdAt: daysAgo(1),
      },
      {
        title: "Officer-Meeting: Kasse und Waffenkammer",
        content: "Die Anzahlung für das neue Club-Bike steht zur Freigabe an. Bitte vorher den Kassenstand ansehen.",
        category: "INFO",
        audience: "OFFICERS",
        authorId: u("ledger"),
        createdAt: daysAgo(0.4),
      },
      {
        title: "Offener Werkstatt-Abend",
        content: "Freitag ab 20 Uhr ist die Werkstatt am Clubhaus offen. Hangarounds und Gäste sind willkommen, Clubräume bleiben geschlossen.",
        category: "EVENT",
        audience: "ALL",
        eventAt: daysAhead(3, 20),
        authorId: u("spoke"),
        createdAt: daysAgo(0.8),
      },
      {
        title: "Willkommen, Rookie",
        content: "Kid „Rookie“ Morales ist seit drei Wochen Prospect. Sein Sponsor ist Spoke.",
        category: "INFO",
        audience: "PROSPECTS",
        authorId: u("grim"),
        createdAt: daysAgo(20),
      },
    ],
  });

  // ---------------------------------------------------------------- Zusagen zu Terminen
  const rsvpData: Record<string, Record<string, "YES" | "MAYBE" | "NO">> = {
    "Church am Sonntag": { grim: "YES", hatchet: "YES", bones: "YES", ledger: "YES", wheels: "MAYBE", spoke: "YES", rust: "NO" },
    "Ausfahrt nach Paleto Bay": { grim: "YES", wheels: "YES", spoke: "YES", rookie: "YES", bones: "MAYBE" },
    "Offener Werkstatt-Abend": { spoke: "YES", dust: "YES", rust: "MAYBE" },
  };
  for (const [title, answers] of Object.entries(rsvpData)) {
    const post = await db.post.findFirstOrThrow({ where: { title } });
    await db.postRsvp.createMany({
      data: Object.entries(answers).map(([key, status]) => ({ postId: post.id, memberId: u(key), status })),
    });
  }

  // ---------------------------------------------------------------- Aktivitätslog
  await db.activityLog.createMany({
    data: [
      { userId: u("grim"), action: "member.create", entityType: "MEMBER", summary: "Mitglied „Kid Morales“ als Prospect aufgenommen", createdAt: daysAgo(21) },
      { userId: u("ledger"), action: "transaction.create", entityType: "TRANSACTION", summary: "Einzahlung 7.200 $ gebucht: Verkauf Teile an Benny's", createdAt: daysAgo(1) },
      { userId: u("bones"), action: "weapon.issue", entityType: "WEAPON", summary: "10× Munition 9mm (Schachtel) an Viktor Petrov ausgegeben", createdAt: daysAgo(2) },
      { userId: u("spoke"), action: "vehicle.update", entityType: "VEHICLE", summary: "Fahrzeug Western Gargoyle (SPOKE 21) bearbeitet: Status: Unterwegs → Beschlagnahmt", details: JSON.stringify({ Status: ["Unterwegs", "Beschlagnahmt"] }), createdAt: daysAgo(19) },
      { userId: u("hatchet"), action: "transaction.create", entityType: "TRANSACTION", summary: "Auszahlung 15.000 $ angelegt, wartet auf Freigabe: Anzahlung neues Club-Bike (Western Bagger)", createdAt: daysAgo(0.5) },
      { userId: u("grim"), action: "member.update", entityType: "MEMBER", summary: "Mitglied „Jesse Carter“ deaktiviert", details: JSON.stringify({ Status: ["aktiv", "inaktiv"] }), createdAt: daysAgo(15) },
    ],
  });

  // Akte: Beispielgruppen mit Turfs (Koordinaten 0–1 auf der Server-Karte, grob platziert)
  const area = (cx: number, cy: number, w: number, h: number) =>
    JSON.stringify([
      [cx - w, cy - h],
      [cx + w * 0.9, cy - h * 1.1],
      [cx + w, cy + h * 0.8],
      [cx - w * 0.8, cy + h],
    ]);
  const intel = [
    { name: "36th", kind: "GANG", relation: "HOSTILE", color: "#9333ea", leader: "„Big Dre“", area: "Rancho, Davis", ringWeapons: true, turfs: [{ name: "Davis Avenue", points: area(0.5247, 0.7885, 0.012, 0.009) }] },
    { name: "Grove", kind: "GANG", relation: "NEUTRAL", color: "#16a34a", area: "Grove Street", turfs: [{ name: "Grove Street", points: area(0.4913, 0.811, 0.006, 0.005) }] },
    { name: "Mob", kind: "MAFIA", relation: "TENSE", color: "#dc2626", color2: "#2563eb", area: "Mirror Park", ringDrugs: true, ringFence: true, turfs: [{ name: null, points: area(0.5736, 0.6719, 0.01, 0.008) }] },
    { name: "Lost Souls MC", kind: "MC", relation: "HOSTILE", color: "#71717a", area: "Grapeseed", notes: "Ärger am Highway 68 (siehe Church).", turfs: [{ name: null, points: area(0.6654, 0.2635, 0.014, 0.01) }] },
    { name: "Unholy Reaper MC", kind: "MC", relation: "OWN", color: "#c49a48", area: "Sandy Shores", turfs: [{ name: "Sandy Shores", points: area(0.6508, 0.3602, 0.016, 0.012) }] },
  ] as const;
  for (const g of intel) {
    await db.intelGroup.create({
      data: {
        name: g.name,
        kind: g.kind,
        relation: g.relation,
        color: g.color,
        color2: "color2" in g ? g.color2 : null,
        leader: "leader" in g ? g.leader : null,
        area: g.area,
        notes: "notes" in g ? g.notes : null,
        ringWeapons: "ringWeapons" in g ? g.ringWeapons : false,
        ringDrugs: "ringDrugs" in g ? g.ringDrugs : false,
        ringFence: "ringFence" in g ? g.ringFence : false,
        createdById: u("bones"),
        turfs: { create: g.turfs.map((t) => ({ name: t.name, points: t.points, createdById: u("bones") })) },
      },
    });
  }

  const g36 = (await db.intelGroup.findFirst({ where: { name: "36th" } }))!.id;
  await db.intelPerson.createMany({
    data: [
      { groupId: g36, name: "Andre Wallace", nickname: "Big Dre", role: "OG", phone: "555-0136", vehicles: "lila Buccaneer, LS 3636", danger: "HIGH", createdById: u("bones") },
      { groupId: g36, name: "Marcus Hill", nickname: "Lil M", role: "Member", vehicles: "schwarzer Baller, LS 4421", createdById: u("bones") },
      { groupId: g36, name: "Terrell Price", role: "Dealer", status: "JAILED", danger: "LOW", createdById: u("bones") },
      { groupId: g36, name: "Spitzel „Echo“", role: "Kontakt", notes: "Gibt uns Infos, niemandem erzählen.", confidential: true, createdById: u("bones") },
      ...["Jamal Carter", "Devon Brooks", "Isaiah Reed", "Malik Johnson", "Tyrese Moore", "Andre Simmons", "Keon Davis", "Marcus Bell"].map((name, i) => ({
        groupId: g36,
        name,
        role: i < 2 ? "G" : i < 6 ? "Member" : "Runner",
        status: i === 7 ? ("DEAD" as const) : ("ACTIVE" as const),
        danger: i < 2 ? ("HIGH" as const) : ("MEDIUM" as const),
        createdById: u("bones"),
      })),
    ],
  });
  const gid = async (name: string) => (await db.intelGroup.findFirst({ where: { name } }))!.id;
  const [gMob, gGrove] = [await gid("Mob"), await gid("Grove")];
  await db.intelPurchase.createMany({
    data: [
      { groupId: g36, item: "Plastik", price: 100, date: daysAgo(3), notes: "am Hafen, nur nachts", createdById: u("bones") },
      { groupId: g36, item: "Kupfer", price: 250, date: daysAgo(5), createdById: u("bones") },
      { groupId: gMob, item: "Plastik", price: 120, date: daysAgo(1), notes: "nimmt höchstens 500 Stück", createdById: u("bones") },
      { groupId: gMob, item: "Glas", price: 80, date: daysAgo(8), createdById: u("bones") },
      { groupId: gGrove, item: "Gummi", price: 60, date: daysAgo(4), createdById: u("bones") },
      { groupId: gGrove, item: "Kupfer", price: 230, date: daysAgo(2), confidential: true, notes: "über Spitzel", createdById: u("bones") },
    ],
  });
  await db.intelIncident.createMany({
    data: [
      { groupId: g36, date: daysAgo(6), type: "SHOOTING", title: "Schießerei an der Tanke in Davis", involved: "Big Dre, Lil M / Bones, Spoke", consequences: "Spoke im Krankenhaus", createdById: u("spoke") },
      { groupId: g36, date: daysAgo(12), type: "RELATION", title: "Verhältnis: neutral → feindlich", description: "Überfall auf unseren Prospect am Highway 68", createdById: u("bones") },
    ],
  });

  const gReaper = await gid("Unholy Reaper MC");
  await db.mapPlace.createMany({
    data: [
      { type: "DEALER", name: "Dealer an der Grove Street", x: 0.4935, y: 0.8085, groupId: gGrove, notes: "nur nachts", createdById: u("bones") },
      { type: "DEALER", name: "Dealer am Strand", x: 0.375, y: 0.735, groupId: g36, createdById: u("bones") },
      { type: "STASH", name: "Versteck Scheune", x: 0.655, y: 0.356, groupId: gReaper, notes: "Schlüssel bei Bones", confidential: true, createdById: u("bones") },
      { type: "MEETING", name: "Treffpunkt Tanke Davis", x: 0.52, y: 0.792, createdById: u("bones") },
    ],
  });

  console.log("Seed fertig.");
  console.log(`Demo-Logins (Passwort für alle: ${DEMO_PASSWORD}):`);
  for (const m of memberData) {
    console.log(`  ${m.username.padEnd(8)} ${m.role}${m.active === false ? " (inaktiv)" : ""}`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
