/**
 * Shared date defaults for catalog intake scripts.
 *
 *   --added YYYY-MM-DD          listing added day (default: today UTC)
 *   --created-before ISO        repo age hold (default: now minus 7 days)
 *   --age-hold-days N           used when --created-before is omitted
 */
export function argValue(argv, flag, fallback = "") {
  const index = argv.indexOf(flag);
  if (index < 0 || index + 1 >= argv.length) return fallback;
  const value = argv[index + 1];
  if (!value || value.startsWith("--")) return fallback;
  return value;
}

export function utcDay(ms = Date.now()) {
  return new Date(ms).toISOString().slice(0, 10);
}

export function intakeDates(argv = process.argv) {
  const added = argValue(argv, "--added", utcDay());
  const holdDaysRaw = Number(argValue(argv, "--age-hold-days", "7"));
  const holdDays = Number.isFinite(holdDaysRaw) && holdDaysRaw >= 0 ? holdDaysRaw : 7;
  const createdBeforeRaw = argValue(argv, "--created-before", "");
  const createdBefore = createdBeforeRaw
    ? Date.parse(createdBeforeRaw)
    : Date.now() - holdDays * 24 * 60 * 60 * 1000;
  if (!Number.isFinite(createdBefore)) {
    throw new Error(`Invalid --created-before value: ${createdBeforeRaw}`);
  }
  const pushedAfter = Date.now() - 366 * 24 * 60 * 60 * 1000;
  return {
    added,
    createdBefore,
    createdBeforeIso: new Date(createdBefore).toISOString(),
    pushedAfter,
    pushedAfterDay: utcDay(pushedAfter),
    holdDays,
  };
}
