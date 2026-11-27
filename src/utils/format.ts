const qty = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatQty(value: number | null | undefined): string {
  return typeof value === "number" ? qty.format(value) : "-";
}

export function formatLkr(value: number | null | undefined): string {
  return typeof value === "number" ? `LKR ${qty.format(value)}` : "-";
}

/** Which division (DD1-DD4) each province belongs to, as in MIS. */
export const REGION_TO_PROVINCES: Record<string, string[]> = {
  DD1: ["NCP", "NWP", "PDR1", "NWP 2", "CC", "PROC", "PHMR1", "NP"],
  DD2: ["PDR2", "PHMR2", "CP2", "WPN", "EP", "CCR2", "CP"],
  DD3: ["PHMR3", "CCR3", "SABP", "WPSII", "UVAP"],
  DD4: ["LSSEP", "LSHP", "SP", "PHMR4", "SP2", "WPS1", "DGMPH"],
};

export function regionOfProvince(province: string): string {
  return Object.entries(REGION_TO_PROVINCES).find(([, list]) => list.includes(province))?.[0] ?? "Unknown";
}
