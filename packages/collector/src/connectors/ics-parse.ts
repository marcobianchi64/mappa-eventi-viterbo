/** Utilità iCalendar condivise (Radar probe + collector). */

export function unfoldIcs(text: string): string {
  const lines = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  const out: string[] = [];
  for (const line of lines) {
    if (line.startsWith(" ") || line.startsWith("\t")) {
      if (out.length) out[out.length - 1] += line.slice(1);
      else out.push(line.trimStart());
    } else {
      out.push(line);
    }
  }
  return out.join("\n");
}

export function readIcsField(block: string, name: string): { value: string; params: string } | null {
  const re = new RegExp(`^${name}((?:;[^:]*)?):(.*)$`, "im");
  const match = block.match(re);
  if (!match) return null;
  return { params: match[1] ?? "", value: match[2].trim() };
}

/** Interpreta DTSTART/DTEND; orari locali Roma (DST) se senza Z. */
export function parseIcsDateValue(raw: string, params = ""): Date | null {
  const v = raw.trim();
  const tzidMatch = params.match(/TZID=([^;:]+)/i);
  const useRome =
    /^(Europe\/Rome|W\.?Europe\.?Standard\.?Time)$/i.test(tzidMatch?.[1] ?? "") || !v.endsWith("Z");

  if (/^\d{8}$/.test(v)) {
    const y = Number(v.slice(0, 4));
    const m = Number(v.slice(4, 6)) - 1;
    const d = Number(v.slice(6, 8));
    return parseRomeLocalDateTime(y, m, d, 12, 0, 0);
  }

  if (/^\d{8}T\d{6}Z$/i.test(v)) {
    const iso = `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}T${v.slice(9, 11)}:${v.slice(11, 13)}:${v.slice(13, 15)}Z`;
    const t = new Date(iso);
    return Number.isNaN(t.getTime()) ? null : t;
  }

  if (/^\d{8}T\d{6}$/.test(v)) {
    const y = Number(v.slice(0, 4));
    const m = Number(v.slice(4, 6)) - 1;
    const d = Number(v.slice(6, 8));
    const h = Number(v.slice(9, 11));
    const mi = Number(v.slice(11, 13));
    const s = Number(v.slice(13, 15));
    return useRome ? parseRomeLocalDateTime(y, m, d, h, mi, s) : null;
  }

  const t = Date.parse(v);
  return Number.isNaN(t) ? null : new Date(t);
}

/** DTEND giornaliero iCal è esclusivo → ultimo istante dell’ultimo giorno inclusivo. */
export function normalizeInclusiveEndDate(start: Date, end: Date | null, endRaw: string): Date | null {
  if (!end) return null;
  const raw = endRaw.trim();
  if (/^\d{8}$/.test(raw)) {
    const ey = Number(raw.slice(0, 4));
    const em = Number(raw.slice(4, 6)) - 1;
    const ed = Number(raw.slice(6, 8));
    const exclusiveStart = parseRomeLocalDateTime(ey, em, ed, 0, 0, 0);
    if (!exclusiveStart) return end;
    const last = new Date(exclusiveStart.getTime() - 1000);
    if (last.getTime() < start.getTime()) {
      const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/Rome",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour12: false,
      }).formatToParts(start);
      const pick = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? "0");
      return (
        parseRomeLocalDateTime(pick("year"), pick("month") - 1, pick("day"), 23, 59, 59) ?? start
      );
    }
    return last;
  }
  return end;
}

/** Converte un istante locale Europe/Rome in UTC (gestisce CET/CEST). */
export function parseRomeLocalDateTime(
  year: number,
  monthIndex: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
): Date | null {
  const utcMs = Date.UTC(year, monthIndex, day, hour, minute, second);
  for (const offsetHours of [1, 2]) {
    const candidate = new Date(utcMs - offsetHours * 60 * 60 * 1000);
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Rome",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).formatToParts(candidate);
    const pick = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? "0");
    if (
      pick("year") === year &&
      pick("month") === monthIndex + 1 &&
      pick("day") === day &&
      pick("hour") === hour &&
      pick("minute") === minute &&
      pick("second") === second
    ) {
      return candidate;
    }
  }
  return null;
}

export function normalizeFeedUrl(url: string): string {
  try {
    const u = new URL(url.trim());
    u.hash = "";
    const path = u.pathname.replace(/\/+$/, "") || "/";
    return `${u.protocol}//${u.host.toLowerCase()}${path}${u.search}`;
  } catch {
    return url.trim();
  }
}