export function parseRange(searchParams: URLSearchParams): { start: Date; end: Date; range: string } {
  const range = searchParams.get("range") || "month";
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  let end = new Date(now);
  end.setHours(23, 59, 59, 999);

  if (range === "custom") {
    const f = searchParams.get("from");
    const t = searchParams.get("to");
    const fd = f ? new Date(`${f}T00:00:00`) : null;
    const td = t ? new Date(`${t}T23:59:59.999`) : null;
    if (fd && !isNaN(fd.getTime())) start.setTime(fd.getTime());
    else start.setDate(1);
    if (td && !isNaN(td.getTime())) end = td;
  } else if (range === "week") {
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  } else if (range === "month") {
    start.setDate(1);
  } else if (range === "all") {
    start.setTime(0);
  }
  return { start, end, range };
}

export const round2 = (n: number) => Math.round(n * 100) / 100;
