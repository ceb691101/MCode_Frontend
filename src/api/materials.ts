import { apiGet } from "./client";

export interface MaterialSummary {
  matCd: string;
  matNm: string;
  uom: string | null;
}

export interface Material {
  matCd: string;
  matNm: string;
  uom: string | null;
  /** null when the server is configured not to show prices */
  unitPrice: number | null;
}

export interface RegionStock {
  region: string;
  qtyOnHand: number;
}

export interface ProvinceStock {
  province: string;
  qtyOnHand: number;
}

export interface StockBalance {
  region: string | null;
  province: string | null;
  costCentre: string | null;
  gradeCd: string | null;
  /** null when the server is configured not to show prices */
  unitPrice: number | null;
  qtyOnHand: number;
  reorderQty: number;
  uom: string | null;
}

export interface MaterialDetailsReport {
  material: Material;
  unitPriceShown: boolean;
  regions: RegionStock[];
  provinces: ProvinceStock[];
  balances: StockBalance[];
  generatedAt: string;
}

export interface MaterialPage {
  items: MaterialSummary[];
  page: number;
  size: number;
  total: number;
}

/** One page of materials sorted by code. Empty q lists all; otherwise code starts with / name contains q. */
export function listMaterials(q: string, page: number, size: number, signal?: AbortSignal): Promise<MaterialPage> {
  const params = new URLSearchParams({ q, page: String(page), size: String(size) });
  return apiGet<MaterialPage>(`/reports/materials?${params}`, { signal });
}

export function getMaterialDetails(matCd: string, signal?: AbortSignal): Promise<MaterialDetailsReport> {
  return apiGet<MaterialDetailsReport>(`/reports/material-details/${encodeURIComponent(matCd)}`, { signal });
}
