import { parseIsoDateUtc } from "./interest";
import { roundHalfUp } from "./money";

export interface ItAdditionInput {
  amount: number;
  putToUseDate: string;
}

export interface ItDepreciationRow {
  year: number;
  fyLabel: string;
  openingWdv: number;
  additionsFullRate: number;
  additionsHalfRate: number;
  deletions: number;
  depreciation: number;
  closingWdv: number;
}

const MS_PER_DAY = 86_400_000;

/** Determine Indian FY end date (March 31) for a given put-to-use date. */
export function isLessThan180DaysInFy(putToUseDateStr: string, fyStartYear: number): boolean {
  const putDate = parseIsoDateUtc(putToUseDateStr);
  if (!putDate) return false;
  const fyEnd = new Date(Date.UTC(fyStartYear + 1, 2, 31));
  const daysUsed = Math.floor((fyEnd.getTime() - putDate.getTime()) / MS_PER_DAY) + 1;
  return daysUsed < 180;
}

export function calculateItDepreciationSchedule(params: {
  openingWdv: number;
  ratePercent: number;
  fyStartYear: number;
  additions: ItAdditionInput[];
  deletions: number;
  years: number;
  applyHalfRateRule?: boolean;
}): ItDepreciationRow[] {
  const { ratePercent, fyStartYear, years, applyHalfRateRule = true } = params;
  const rows: ItDepreciationRow[] = [];
  let opening = Math.max(0, params.openingWdv || 0);
  const totalYears = Math.max(1, Math.min(25, Math.floor(years || 1)));

  for (let i = 0; i < totalYears; i++) {
    const yr = fyStartYear + i;
    const fyLabel = `FY ${yr}-${String((yr + 1) % 100).padStart(2, "0")}`;

    let addFull = 0;
    let addHalf = 0;
    let del = 0;

    if (i === 0) {
      for (const a of params.additions) {
        const amt = Math.max(0, a.amount || 0);
        if (amt <= 0) continue;
        if (applyHalfRateRule && isLessThan180DaysInFy(a.putToUseDate, yr)) {
          addHalf += amt;
        } else {
          addFull += amt;
        }
      }
      del = Math.max(0, params.deletions || 0);
    }

    // Deletions reduce full-rate pool first, then half-rate pool; block WDV never goes below 0.
    const poolBeforeDel = opening + addFull + addHalf;
    const effectiveDel = Math.min(del, poolBeforeDel);

    let fullBase = opening + addFull - effectiveDel;
    let halfBase = addHalf;
    if (fullBase < 0) {
      halfBase = Math.max(0, halfBase + fullBase);
      fullBase = 0;
    }

    const depFull = roundHalfUp((fullBase * ratePercent) / 100, 2);
    const depHalf = roundHalfUp((halfBase * (ratePercent / 2)) / 100, 2);
    const depreciation = Math.min(fullBase + halfBase, roundHalfUp(depFull + depHalf, 2));
    const closingWdv = Math.max(0, roundHalfUp(fullBase + halfBase - depreciation, 2));

    rows.push({
      year: i + 1,
      fyLabel,
      openingWdv: opening,
      additionsFullRate: addFull,
      additionsHalfRate: addHalf,
      deletions: effectiveDel,
      depreciation,
      closingWdv,
    });

    opening = closingWdv;
  }

  return rows;
}

export interface CompaniesActRow {
  year: number;
  fyLabel: string;
  daysInPeriod: number;
  openingNbv: number;
  depreciation: number;
  accumulatedDepreciation: number;
  closingNbv: number;
}

function getIndianFyBounds(date: Date): { fyStartYear: number; fyEnd: Date; daysInFy: number } {
  const m = date.getUTCMonth() + 1;
  const y = date.getUTCFullYear();
  const fyStartYear = m >= 4 ? y : y - 1;
  const fyStart = new Date(Date.UTC(fyStartYear, 3, 1));
  const fyEnd = new Date(Date.UTC(fyStartYear + 1, 2, 31));
  const daysInFy = Math.round((fyEnd.getTime() - fyStart.getTime()) / MS_PER_DAY) + 1;
  return { fyStartYear, fyEnd, daysInFy };
}

export function calculateCompaniesActSchedule(params: {
  cost: number;
  residualPercent: number;
  usefulLifeYears: number;
  purchaseDate: string;
  method: "SLM" | "WDV";
}): CompaniesActRow[] {
  const cost = Math.max(0, params.cost || 0);
  const residualPercent = Math.max(0, Math.min(99, params.residualPercent ?? 5));
  const life = Math.max(1, Math.min(100, params.usefulLifeYears || 1));
  const purchase = parseIsoDateUtc(params.purchaseDate);
  if (cost <= 0 || !purchase) return [];

  const residualValue = roundHalfUp((cost * residualPercent) / 100, 2);
  const depreciableAmount = Math.max(0, roundHalfUp(cost - residualValue, 2));
  const annualSlm = depreciableAmount / life;
  const wdvRate = residualValue > 0 ? 1 - Math.pow(residualValue / cost, 1 / life) : 1;

  const { fyStartYear, fyEnd, daysInFy } = getIndianFyBounds(purchase);
  const year1Days = Math.max(1, Math.round((fyEnd.getTime() - purchase.getTime()) / MS_PER_DAY) + 1);

  const rows: CompaniesActRow[] = [];
  let openingNbv = cost;
  let accumulated = 0;

  // Run up to life + 1 years (if mid-year purchase spills into final partial year)
  for (let i = 0; i <= life + 1; i++) {
    if (openingNbv <= residualValue + 0.005) break;
    const yr = fyStartYear + i;
    const fyStart = new Date(Date.UTC(yr, 3, 1));
    const fyEndCurr = new Date(Date.UTC(yr + 1, 2, 31));
    const totalDays = Math.round((fyEndCurr.getTime() - fyStart.getTime()) / MS_PER_DAY) + 1;
    // The life of an asset bought mid-year also ends mid-year
    const days = i === 0 ? year1Days : i === life && params.method === "SLM" ? totalDays - year1Days : totalDays;
    const proRata = i === 0 ? year1Days / daysInFy : 1;

    let dep =
      params.method === "SLM"
        ? roundHalfUp(annualSlm * proRata, 2)
        : roundHalfUp(openingNbv * wdvRate * proRata, 2);

    const maxAllowed = roundHalfUp(openingNbv - residualValue, 2);
    // Less than a rupee left over is rounding, not another year of depreciation
    if (dep > maxAllowed - 1 || (i === life && params.method === "SLM")) {
      dep = maxAllowed;
    }

    accumulated = roundHalfUp(accumulated + dep, 2);
    const closingNbv = roundHalfUp(openingNbv - dep, 2);

    rows.push({
      year: i + 1,
      fyLabel: `FY ${yr}-${String((yr + 1) % 100).padStart(2, "0")}`,
      daysInPeriod: days,
      openingNbv,
      depreciation: dep,
      accumulatedDepreciation: accumulated,
      closingNbv,
    });

    openingNbv = closingNbv;
  }

  return rows;
}
