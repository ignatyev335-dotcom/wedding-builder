/** Reject JS Date's implicit rollover (e.g. February 31) while editing. */
export function invitationDay(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const day = new Date(value + "T12:00:00Z");
  return Number.isFinite(day.getTime()) && day.toISOString().slice(0, 10) === value
    ? day : null;
}

// The public RSVP endpoint also closes at the following midnight in Moscow.
export function ceremonyStart(date: string, time: string) {
  if (!invitationDay(date)) return 0;
  const clock = time || "00:00";
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(clock)) return 0;
  return Date.parse(date + "T" + clock + "+03:00");
}

export function afterWedding(date: string, now = Date.now()) {
  const midnight = ceremonyStart(date, "00:00");
  return midnight !== 0 && now >= midnight + 86_400_000;
}
