import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const exports = {};
vm.runInNewContext(
  ts.transpileModule(
    fs.readFileSync(new URL('../src/features/erp/workflow.ts', import.meta.url), 'utf8'),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }
  ).outputText,
  { exports }
);
const { canDecide, nextApproval, requestStatus, normalizeRequest, safeReturnPath, dateLabel } =
  exports;
const pending = {
  id: 'synthetic',
  status: 'SUBMITTED',
  approvals: [
    { approver_id: 'hr', approver_level: 'HR', status: 'PENDING', step_order: 2 },
    { approver_id: 'manager', approver_level: 'MANAGER', status: 'PENDING', step_order: 1 },
  ],
};
test('only the current actor can decide; admin role alone does not bypass ordering', () => {
  assert.equal(canDecide(pending, 'manager'), true);
  for (const actor of ['hr', 'admin', 'unrelated', undefined])
    assert.equal(canDecide(pending, actor), false);
  assert.equal(nextApproval(pending).step_order, 1);
});
test('HR task remains visible after manager approval, regardless of overall SUBMITTED status', () => {
  const row = {
    ...pending,
    approvals: pending.approvals.map((a) =>
      a.approver_id === 'manager' ? { ...a, status: 'APPROVE' } : a
    ),
  };
  assert.equal(canDecide(row, 'hr'), true);
  assert.equal(canDecide(row, 'manager'), false);
  assert.equal(requestStatus(row).label, 'Menunggu HR');
});
test('terminal records never offer another approval even if later steps remain pending', () => {
  for (const status of ['APPROVED', 'REJECTED', 'CANCELED', 'CANCELLED']) {
    assert.equal(canDecide({ ...pending, status }, 'manager'), false);
    assert.equal(nextApproval({ ...pending, status }), undefined);
  }
});
test('missing approval chain denies action instead of inferring permissions', () => {
  assert.equal(canDecide({ id: 'x', status: 'SUBMITTED' }, 'manager'), false);
});
test('permit type_info and leave type normalize to the same display contract', () => {
  assert.equal(
    normalizeRequest({ id: 'a', status: 'SUBMITTED', type_info: { name: 'Izin' } }).type.name,
    'Izin'
  );
  assert.equal(
    normalizeRequest({ id: 'b', status: 'SUBMITTED', type: { name: 'Cuti' } }).type.name,
    'Cuti'
  );
});
test('return destination must stay within the application', () => {
  assert.equal(
    safeReturnPath('/workspace/approvals?kind=leave'),
    '/workspace/approvals?kind=leave'
  );
  for (const path of [
    'https://example.com',
    '//example.com',
    '/\\example.com',
    '/\n/example.com',
    null,
  ])
    assert.equal(safeReturnPath(path), '/');
});
test('calendar dates do not shift into another day when rendered', () => {
  assert.match(dateLabel('2026-11-11T00:00:00Z'), /^11 /);
  assert.equal(dateLabel('invalid'), '—');
});
