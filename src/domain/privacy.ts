import type { NotificationPreferences } from "./models.ts";
export function notificationsAllowed(
  p: NotificationPreferences,
  date = new Date(),
) {
  if (!p.enabled) return false;
  if (!p.quiet) return true;
  const minutes = (v: string) => {
    const [h, m] = v.split(":").map(Number);
    return h * 60 + m;
  };
  const now = date.getHours() * 60 + date.getMinutes();
  const from = minutes(p.from);
  const to = minutes(p.to);
  return !(
    from === to ||
    (from < to ? now >= from && now < to : now >= from || now < to)
  );
}
