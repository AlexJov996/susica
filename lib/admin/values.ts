import { specsFor, TABLE_KEYS, type ScalarSpec, type Spec } from "./schema";

/** A scalar the form sent, as the wiki stores it; empty is null; one that reads as the file's value keeps it (and its type). */
function scalar(spec: ScalarSpec, v: unknown, orig?: unknown): unknown {
  if (spec.defaultOn && v === true && orig === undefined) return null; // the default: leave the key out
  if (orig !== undefined && orig !== null && v !== null && v !== undefined && String(orig) === String(v).trim()) return orig;
  if (v === null || v === undefined || v === "") return null;
  switch (spec.kind) {
    case "bool":
      return v === true || v === "true";
    case "number":
      return Number.isFinite(Number(v)) ? Number(v) : null;
    case "year": {
      const s = String(v).trim();
      return /^\d{1,4}$/.test(s) ? Number(s) : s;
    }
    case "select": {
      const hit = spec.options.find(([o]) => String(o) === String(v));
      return hit ? hit[0] : null;
    }
    default:
      return String(v).trim() || null;
  }
}

/** A record with only its spec's fields; empty optional fields are left out (the wiki omits them). */
function record(fields: ScalarSpec[], v: unknown, orig?: unknown): Record<string, unknown> {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const was = (orig && typeof orig === "object" ? orig : {}) as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    const x = scalar(f, o[f.key], was[f.key]);
    if (x !== null) out[f.key] = x;
  }
  return out;
}

function value(spec: Spec, v: unknown, orig: unknown): unknown {
  const was = Array.isArray(orig) ? orig : [];
  switch (spec.kind) {
    case "list":
      return Array.isArray(v) ? v.map((x, i) => scalar(spec.item, x, was[i])).filter((x) => x !== null) : [];
    case "records":
      return Array.isArray(v) ? v.map((x, i) => record(spec.fields, x, was[i])).filter((r) => Object.keys(r).length) : [];
    case "coords":
      return Array.isArray(v) && v.length === 2 ? v.map((x) => Number(x)) : null;
    case "table": {
      const t = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
      return Object.fromEntries(TABLE_KEYS.filter((k) => k in t).map((k) => [k, t[k]]));
    }
    default:
      return scalar(spec, v, orig);
  }
}

/**
 * The form's values as sent by the browser, kept only for the keys this file's schema allows (the server derives
 * the schema from the file itself) and coerced to the types the wiki stores.
 */
export function valuesFromClient(path: string, data: Record<string, unknown>, json: string): Record<string, unknown> {
  const sent = JSON.parse(json || "{}") as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const spec of specsFor(path, data)) if (spec.key in sent) out[spec.key] = value(spec, sent[spec.key], data[spec.key]);
  return out;
}
