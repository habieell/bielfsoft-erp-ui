// ui-hris/src/features/dinas/finance/pengajuan/utils/trip-signer.ts
export function safeText(v: any) {
  return String(v ?? '').trim();
}
export function up(v: any) {
  return safeText(v).toUpperCase();
}

export function fullNameSimple(u: any) {
  const fn = safeText(u?.first_name);
  const ln = safeText(u?.last_name);
  const full = `${fn} ${ln}`.trim();
  return full || safeText(u?.full_name) || safeText(u?.name) || safeText(u?.email) || '-';
}

export function pickDept(u: any) {
  return safeText(u?.department?.name || u?.department_name || u?.departmentName || '-');
}
export function pickPos(u: any) {
  return safeText(u?.position?.name || u?.position_name || u?.positionName || '-');
}
export function pickCompany(u: any) {
  return safeText(
    u?.company?.name ||
      u?.business_unit?.name ||
      u?.businessUnit?.name ||
      u?.company_name ||
      u?.business_unit_name ||
      '-'
  );
}

type RoleKey = 'finance' | 'hc' | 'manager' | 'requester';

function roleAliases(roleKey: RoleKey) {
  const map: Record<RoleKey, string[]> = {
    requester: ['requester', 'pengaju', 'employee', 'karyawan', 'user'],
    manager: ['manager', 'atasan', 'superior', 'spv', 'supervisor', 'leader'],
    hc: ['hc', 'hr', 'human_capital', 'human capital'],
    finance: ['finance', 'keuangan'],
  };
  return map[roleKey] || [roleKey];
}

function matchRole(s: any, aliases: string[]) {
  const a = (v: any) =>
    String(v ?? '')
      .trim()
      .toLowerCase();
  const role = a(s?.role);
  const key = a(s?.key);
  const label = a(s?.label);
  const name = a(s?.name);
  return aliases.some((x) => [role, key, label, name].includes(x));
}

/**
 * Patch draft SURAT TUGAS biar kompatibel dengan berbagai struktur draft:
 * - draft.signers[] / draft.signers{}
 * - draft.signatures{}
 * - draft.approvals{}
 */
export function patchSignerBox(draft: any, roleKey: RoleKey, payload: any) {
  if (!draft || typeof draft !== 'object') return draft;
  const aliases = roleAliases(roleKey);

  if (Array.isArray(draft?.signers)) {
    const next = { ...draft, signers: [...draft.signers] };
    const idx = next.signers.findIndex((s: any) => matchRole(s, aliases));
    if (idx >= 0) next.signers[idx] = { ...next.signers[idx], ...payload };
    return next;
  }

  if (draft?.signers && typeof draft.signers === 'object') {
    const next = { ...draft, signers: { ...draft.signers } };

    for (const k of aliases) {
      if (k in next.signers) {
        next.signers[k] = { ...(next.signers[k] || {}), ...payload };
        return next;
      }
    }

    next.signers[roleKey] = { ...(next.signers[roleKey] || {}), ...payload };
    return next;
  }

  if (draft?.signatures && typeof draft.signatures === 'object') {
    return {
      ...draft,
      signatures: {
        ...draft.signatures,
        [roleKey]: { ...(draft.signatures?.[roleKey] || {}), ...payload },
      },
    };
  }

  if (draft?.approvals && typeof draft.approvals === 'object') {
    return {
      ...draft,
      approvals: {
        ...draft.approvals,
        [roleKey]: { ...(draft.approvals?.[roleKey] || {}), ...payload },
      },
    };
  }

  return draft;
}
