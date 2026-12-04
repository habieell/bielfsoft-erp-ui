// ui-hris/src/features/dinas/finance/pembayaran/utils/user-enrich.ts
export type AnyObj = Record<string, any>;

function safeText(v: any) {
  return String(v ?? '').trim();
}
function norm(v: any) {
  return safeText(v);
}

export function keyFromUser(u: any) {
  return norm(u?.employee_id) || norm(u?.employeeId) || norm(u?.nip) || norm(u?.nik) || norm(u?.id);
}

export function keyFromEnriched(u: any) {
  return norm(u?.employee_id) || norm(u?.employeeId) || norm(u?.nip) || norm(u?.nik) || norm(u?.id);
}

export function buildUserMap(enrichedList: AnyObj[]) {
  const map: Record<string, AnyObj> = {};

  (enrichedList || []).forEach((u) => {
    const keys = new Set<string>();

    const k1 = keyFromEnriched(u);
    if (k1) keys.add(k1);

    // tambahan alias: kadang BE kasih nested user/core
    const core = (u as any)?.user || (u as any)?.profile || null;
    const k2 = core ? keyFromEnriched(core) : '';
    if (k2) keys.add(k2);

    keys.forEach((k) => {
      if (!map[k]) map[k] = u;
    });
  });

  return map;
}

/* ===================== enrich ===================== */

export function enrichLiteUser(lite: any, userMap: Record<string, AnyObj>) {
  if (!lite) return null;
  const k = keyFromUser(lite);
  if (!k) return null;

  const full = userMap?.[k] || null;
  if (!full) return null;

  // merge: prioritaskan data "lite" untuk field identitas yang sudah ada
  return { ...full, ...lite };
}

/* ===================== display helpers ===================== */

export function fullName(u: any) {
  const fn = safeText(u?.first_name);
  const ln = safeText(u?.last_name);
  const full = `${fn} ${ln}`.trim();

  return (
    full ||
    safeText(u?.full_name) ||
    safeText(u?.name) ||
    safeText(u?.email) ||
    safeText(u?.nip) ||
    safeText(u?.employee_id) ||
    safeText(u?.id) ||
    '-'
  );
}

/* ===================== robust pickers ===================== */

function firstContract(u: any) {
  return (
    (Array.isArray(u?.contracts) ? u.contracts[0] : null) ||
    u?.contract ||
    u?.current_contract ||
    null
  );
}

export function pickDepartment(u: any) {
  const c0 = firstContract(u);
  return (
    safeText(u?.department?.name) ||
    safeText(u?.division?.name) ||
    safeText(u?.department_name) ||
    safeText(u?.division_name) ||
    safeText(c0?.department?.name) ||
    safeText(c0?.division?.name) ||
    safeText(c0?.department_name) ||
    safeText(c0?.division_name) ||
    '-'
  );
}

export function pickPosition(u: any) {
  const c0 = firstContract(u);
  return (
    safeText(u?.position?.name) ||
    safeText(u?.job_title) ||
    safeText(u?.position_name) ||
    safeText(c0?.position?.name) ||
    safeText(c0?.job_title) ||
    safeText(c0?.position_name) ||
    '-'
  );
}

export function pickCompany(u: any) {
  const c0 = firstContract(u);
  return (
    safeText(u?.company?.name) ||
    safeText(u?.business_unit?.name) ||
    safeText(u?.business_unit_name) ||
    safeText(u?.company_name) ||
    safeText(c0?.company?.name) ||
    safeText(c0?.business_unit?.name) ||
    safeText(c0?.business_unit_name) ||
    safeText(c0?.company_name) ||
    '-'
  );
}
