import type { VehicleType } from "@/generated/prisma/enums";

// Beispielbilder für bekannte GTA-V/Online-Fahrzeugmodelle (aus dem GTA Wiki auf Fandom,
// static.wikia.nocookie.net). Sie erscheinen, wenn beim Fahrzeug kein eigenes Foto eingetragen ist.
// Eigene Foto-URLs haben immer Vorrang. Neue Modelle einfach hier ergänzen.

export type CatalogEntry = {
  /** Name wie im Spiel, mit Hersteller */
  model: string;
  /** Erkennungswort im eingetragenen Modellnamen (ohne Hersteller, klein geschrieben) */
  match: string;
  type: VehicleType;
  image: string;
};

export const VEHICLE_CATALOG: CatalogEntry[] = [
  { model: "Western Daemon", match: "daemon", type: "MOTORCYCLE", image: "https://static.wikia.nocookie.net/gtawiki/images/f/f7/Daemon-GTAV-front.png/revision/latest/scale-to-width-down/640?cb=20160208212049" },
  { model: "Western Zombie Chopper", match: "zombie chopper", type: "MOTORCYCLE", image: "https://static.wikia.nocookie.net/gtawiki/images/7/70/ZombieChopper-GTAO-front.png/revision/latest/scale-to-width-down/640?cb=20161004181804" },
  { model: "Western Zombie Bobber", match: "zombie bobber", type: "MOTORCYCLE", image: "https://static.wikia.nocookie.net/gtawiki/images/a/af/ZombieBobber-GTAO-front.png/revision/latest/scale-to-width-down/640?cb=20161004181721" },
  { model: "Western Nightblade", match: "nightblade", type: "MOTORCYCLE", image: "https://static.wikia.nocookie.net/gtawiki/images/6/6b/Nightblade-GTAO-front.png/revision/latest/scale-to-width-down/640?cb=20161014165516" },
  { model: "LCC Avarus", match: "avarus", type: "MOTORCYCLE", image: "https://static.wikia.nocookie.net/gtawiki/images/1/1a/Avarus-GTAO-front.png/revision/latest/scale-to-width-down/640?cb=20161014164948" },
  { model: "Western Gargoyle", match: "gargoyle", type: "MOTORCYCLE", image: "https://static.wikia.nocookie.net/gtawiki/images/e/ea/Gargoyle-GTAO-front.png/revision/latest/scale-to-width-down/640?cb=20161014164757" },
  { model: "Western Wolfsbane", match: "wolfsbane", type: "MOTORCYCLE", image: "https://static.wikia.nocookie.net/gtawiki/images/f/ff/Wolfsbane-GTAO-front.png/revision/latest/scale-to-width-down/640?cb=20161014165611" },
  { model: "Western Bagger", match: "bagger", type: "MOTORCYCLE", image: "https://static.wikia.nocookie.net/gtawiki/images/1/10/Bagger-GTAV-front.png/revision/latest/scale-to-width-down/640?cb=20160121202520" },
  { model: "Western Cliffhanger", match: "cliffhanger", type: "MOTORCYCLE", image: "https://static.wikia.nocookie.net/gtawiki/images/7/78/Cliffhanger-GTAO-front.png/revision/latest/scale-to-width-down/640?cb=20161014164545" },
  { model: "Western Rat Bike", match: "rat bike", type: "MOTORCYCLE", image: "https://static.wikia.nocookie.net/gtawiki/images/b/b5/RatBike-GTAO-front.png/revision/latest/scale-to-width-down/640?cb=20161004182129" },
  { model: "LCC Hexer", match: "hexer", type: "MOTORCYCLE", image: "https://static.wikia.nocookie.net/gtawiki/images/6/64/Hexer-GTAV-front.png/revision/latest/scale-to-width-down/640?cb=20160211212015" },
  { model: "LCC Innovation", match: "innovation", type: "MOTORCYCLE", image: "https://static.wikia.nocookie.net/gtawiki/images/1/13/Innovation-GTAV-front.png/revision/latest/scale-to-width-down/640?cb=20160302173556" },
  { model: "Western Sovereign", match: "sovereign", type: "MOTORCYCLE", image: "https://static.wikia.nocookie.net/gtawiki/images/9/98/Sovereign-GTAV-front.png/revision/latest/scale-to-width-down/640?cb=20160302172751" },
  { model: "Pegassi Esskey", match: "esskey", type: "MOTORCYCLE", image: "https://static.wikia.nocookie.net/gtawiki/images/4/4e/Esskey-GTAO-front.png/revision/latest/scale-to-width-down/640?cb=20161014165149" },
  { model: "Maibatsu Manchez", match: "manchez", type: "MOTORCYCLE", image: "https://static.wikia.nocookie.net/gtawiki/images/c/c6/Manchez-GTAO-front.png/revision/latest/scale-to-width-down/640?cb=20161014165403" },
  { model: "Shitzu Hakuchou", match: "hakuchou", type: "MOTORCYCLE", image: "https://static.wikia.nocookie.net/gtawiki/images/a/ab/Hakuchou-GTAV-front.png/revision/latest/scale-to-width-down/640?cb=20160302173513" },
  { model: "Pegassi Bati 801", match: "bati 801", type: "MOTORCYCLE", image: "https://static.wikia.nocookie.net/gtawiki/images/d/d9/Bati801-GTAV-front.png/revision/latest/scale-to-width-down/640?cb=20160127211358" },
  { model: "Dinka Akuma", match: "akuma", type: "MOTORCYCLE", image: "https://static.wikia.nocookie.net/gtawiki/images/9/9a/Akuma-GTAV-front.png/revision/latest/scale-to-width-down/640?cb=20160127214020" },
  { model: "Shitzu PCJ 600", match: "pcj 600", type: "MOTORCYCLE", image: "https://static.wikia.nocookie.net/gtawiki/images/7/74/PCJ600-GTAV-front.png/revision/latest/scale-to-width-down/640?cb=20160121201111" },
  { model: "Nagasaki BF400", match: "bf400", type: "MOTORCYCLE", image: "https://static.wikia.nocookie.net/gtawiki/images/0/00/BF400-GTAO-front.png/revision/latest/scale-to-width-down/640?cb=20161014164436" },
  { model: "Vapid Sandking XL", match: "sandking", type: "CAR", image: "https://static.wikia.nocookie.net/gtawiki/images/f/f0/SandkingXL-GTAVe-front.png/revision/latest/scale-to-width-down/640?cb=20240123172315" },
  { model: "Declasse Burrito", match: "burrito", type: "CAR", image: "https://static.wikia.nocookie.net/gtawiki/images/8/80/Burrito3-GTAV-front.png/revision/latest/scale-to-width-down/640?cb=20160929164143" },
  { model: "Nagasaki Blazer", match: "blazer", type: "OTHER", image: "https://static.wikia.nocookie.net/gtawiki/images/3/35/Blazer-GTAV-front.png/revision/latest/scale-to-width-down/640?cb=20161018175627" },
];

const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "");

// Längere Erkennungswörter zuerst, damit z. B. "zombie bobber" nicht an einem kürzeren Treffer hängen bleibt.
const BY_MATCH = [...VEHICLE_CATALOG].sort((a, b) => b.match.length - a.match.length);

/** Katalogeintrag zu einem frei eingetragenen Modellnamen, z. B. "Daemon" oder "Western Daemon (Club)". */
export function findCatalogEntry(model: string): CatalogEntry | null {
  const name = normalize(model);
  if (!name) return null;
  return BY_MATCH.find((entry) => name.includes(normalize(entry.match))) ?? null;
}
