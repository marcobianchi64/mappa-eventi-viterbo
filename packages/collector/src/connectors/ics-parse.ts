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

/** Interpreta DTSTART/DTEND; default Italia ≈ Europe/Rome (+01:00) se senza Z. */
export function parseIcsDateValue(raw: string, params = ""): Date | null {
  const v = raw.trim();
  const tzidMatch = params.match(/TZID=([^;:]+)/i);
  const tzRome = /^(Europe\/Rome|W\.?Europe\.?Standard\.?Time)$/i.test(tzidMatch?.[1] ?? "");

  if (/^\d{8}$/.test(v)) {
    const y = Number(v.slice(0, 4));
    const m = Number(v.slice(4, 6)) - 1;
    const d = Number(v.slice(6, 8));
    return new Date(Date.UTC(y, m, d, 12, 0, 0));
  }

  if (/^\d{8}T\d{6}Z$/i.test(v)) {
    const iso = `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}T${v.slice(9, 11)}:${v.slice(11, 13)}:${v.slice(13, 15)}Z`;
    const t = new Date(iso);
    return Number.isNaN(t.getTime()) ? null : t;
  }

  if (/^\d{8}T\d{6}$/.test(v)) {
    const iso = `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}T${v.slice(9, 11)}:${v.slice(11, 13)}:${v.slice(13, 15)}`;
    const suffix = v.endsWith("Z") || tzRome || !tzidMatch ? (v.endsWith("Z") ? "Z" : "+01:00") : "+01:00";
    const t = new Date(`${iso}${suffix === "Z" ? "Z" : suffix}`);
    return Number.isNaN(t.getTime()) ? null : t;
  }

  const t = Date.parse(v);
  return Number.isNaN(t) ? null : new Date(t);
}

/** DTEND giornaliero iCal è esclusivo → ultimo giorno inclusivo per Atlas. */
export function normalizeInclusiveEndDate(start: Date, end: Date | null, endRaw: string): Date | null {
  if (!end) return null;
  if (/^\d{8}$/.test(endRaw.trim())) {
    const adj = new Date(end.getTime());
    adj.setUTCDate(adj.getUTCDate() - 1);
    if (adj.getTime() < start.getTime()) return start;
    return adj;
  }
  return end;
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