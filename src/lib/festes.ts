/** Nights when Barcelona lights fireworks, as month and day. Each runs past midnight. */
const NIGHTS: [number, number][] = [[12, 31], [6, 23], [9, 24]];

/** True from eight in the evening until two in the morning, Barcelona time. */
export function isFireworksNight(date: Date): boolean {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Madrid", month: "numeric", day: "numeric", hour: "numeric", hourCycle: "h23" }).formatToParts(
    // Anything before two still belongs to the evening before.
    new Date(date.getTime() - 2 * 3600_000),
  );
  const read = (type: string) => Number(parts.find((p) => p.type === type)!.value);
  return read("hour") >= 18 && NIGHTS.some(([m, d]) => m === read("month") && d === read("day"));
}
