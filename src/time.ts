/** Utilitários de horário no fuso configurado (padrão America/Sao_Paulo). */

export function localParts(date: Date, timeZone: string) {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const parts = Object.fromEntries(fmt.formatToParts(date).map((p) => [p.type, p.value]));
  return {
    day: `${parts.year}-${parts.month}-${parts.day}`,
    hour: Number(parts.hour),
    minute: Number(parts.minute),
  };
}

export function localDay(date: Date, timeZone: string): string {
  return localParts(date, timeZone).day;
}

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** true se o horário local estiver dentro da janela (suporta janela que cruza a meia-noite). */
export function inWindow(date: Date, timeZone: string, start: string, end: string): boolean {
  const { hour, minute } = localParts(date, timeZone);
  const now = hour * 60 + minute;
  const s = toMinutes(start);
  const e = toMinutes(end);
  if (s === e) return true;
  return s < e ? now >= s && now < e : now >= s || now < e;
}

export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60_000);
}

export function hoursSince(iso: string | null, now: Date): number {
  if (!iso) return Infinity;
  return (now.getTime() - new Date(iso).getTime()) / 3_600_000;
}
