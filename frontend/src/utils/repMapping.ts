export interface RepInfo {
  repId: string;
  role: 'internal' | 'external';
}

export const emailToRepInfoMap: Record<string, RepInfo> = {
  "Aaron.Strong@mann-hummel.com": { repId: "ALL", role: "internal" },
  "Caroline.Whitaker@mann-hummel.com": { repId: "ALL", role: "internal" },
  "Cristina.Elliott@mann-hummel.com": { repId: "ALL", role: "internal" },
  "David.Parker@mann-hummel.com": { repId: "ALL", role: "internal" },
  "Thiago.Sega@mann-hummel.com": { repId: "ALL", role: "internal" },
  "Timothy.Robinson2@mann-hummel.com": { repId: "ALL", role: "internal" },
  "graham.macdonald@mann-hummel.com": { repId: "ALL", role: "internal" },
  "nichole.brunson@mann-hummel.com": { repId: "ALL", role: "internal" },
  "Ryan.Kwiatkowski@mann-hummel.com": { repId: "ALL", role: "internal" },
  "john@mayberrysales.com": { repId: "MAYBERRY", role: "external" },
  "joshua.martinez@mann-hummel.com": { repId: "ALL", role: "internal"}
};

export function getRepInfoFromEmail(email: string | null | undefined): RepInfo | null {
  if (!email) return null;

  const normalizedEmail = email.toLowerCase().trim();
  const value = emailToRepInfoMap[normalizedEmail];

  if (!value) return null;

  return value;
}