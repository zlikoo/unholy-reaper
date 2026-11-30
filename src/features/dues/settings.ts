import "server-only";
import { db } from "@/lib/db";

export const DUES_AMOUNT_KEY = "dues.weeklyAmount";
export const DEFAULT_DUES_AMOUNT = 500;

/** Wochenbeitrag in $ */
export async function getDuesAmount() {
  const setting = await db.setting.findUnique({ where: { key: DUES_AMOUNT_KEY } });
  const value = Number.parseInt(setting?.value ?? "", 10);
  return Number.isFinite(value) && value > 0 ? value : DEFAULT_DUES_AMOUNT;
}
