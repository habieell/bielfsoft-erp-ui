'use client';

import React, { useState } from 'react';
import { upsertAnnualLeave } from '@/api/attendance';
import { editAnnualLeave } from '@/api/attendance';
import { ICreateAnnualLeaveBalance, IUpdateAnnualLeaveBalance } from '@/types/attendance';
import OneStep from '../part/OneStep';
import TwoStep from '../part/TwoStep';
import ThreeStep from '../part/ThreeStep';
import { useAlert } from '@/components/providers/alert-dialog-global';
import ModalForm from '@/components/ui/modal-form';
import EditAnnualLeaveForm from '../form/EditForm';
import FullScreenLoading from '@/components/loading/FullScreenLoading';

export default function AdminSection() {
  const alert = useAlert();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [submitting, setSubmitting] = useState(false);
  // ===== STEP 1
  const [year, setYear] = useState<number | null>(null);
  const [editFormData, setEditFormData] = useState<IUpdateAnnualLeaveBalance | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const [initialData, setInitialData] = useState<IUpdateAnnualLeaveBalance | null>(null);

  const getChangedFields = <T extends Record<string, any>>(newData: T, oldData: T) => {
    const changed: Partial<T> = {};
    for (const key in newData) {
      if (newData[key] !== oldData[key]) {
        changed[key] = newData[key];
      }
    }
    return changed;
  };

  const cleanPayload = (obj: Record<string, any>) =>
    Object.fromEntries(
      Object.entries(obj).filter(([_, v]) => v !== '' && v !== null && v !== undefined)
    );

  // ===== STEP 2
  const [period, setPeriod] = useState({
    validFrom: '',
    validUntil: '',
    note: '',
  });

  // ===== STEP 3
  const [mode, setMode] = useState<'all' | 'manual'>('all');
  const [baseQuota, setBaseQuota] = useState(6);
  const [extraQuota, setExtraQuota] = useState(0);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);

  const toggleUser = (id: string) => {
    setSelectedUserIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const totalQuota = baseQuota + extraQuota;

  const handleSubmit = async () => {
    if (!year) return;

    if (!period.validFrom || !period.validUntil) {
      alert.error('Periode cuti wajib diisi');
      return;
    }

    if (mode === 'manual' && selectedUserIds.length === 0) {
      alert.error('Pilih minimal 1 user');
      return;
    }

    alert.confirm(
      `Yakin ingin membuat / memperbarui alokasi cuti untuk ${
        mode === 'all' ? 'semua user terpilih' : `${selectedUserIds.length} user`
      }?`,
      async () => {
        setSubmitting(true);

        const result = {
          created: [] as string[],
          updated: [] as string[],
          skipped: [] as string[],
          failed: [] as string[],
        };

        try {
          for (const userId of selectedUserIds) {
            try {
              const payload: ICreateAnnualLeaveBalance = {
                user_id: userId, // <- dari user.id
                year,
                valid_from: period.validFrom,
                valid_until: period.validUntil,
                quota_days: totalQuota,
                remaining_days: totalQuota,
                note: period.note || undefined,
              };

              const res = await upsertAnnualLeave(payload);

              if (res.action === 'created') result.created.push(userId);
              if (res.action === 'updated') result.updated.push(userId);
              if (res.action === 'skipped') result.skipped.push(userId);
            } catch (e: any) {
              result.failed.push(userId);
              alert.error(e?.response?.data?.message || `Gagal memproses user (${userId})`);
            }
          }

          alert.success(
            `Alokasi selesai\n` +
              `Baru: ${result.created.length}\n` +
              `Update: ${result.updated.length}\n` +
              `Skip: ${result.skipped.length}\n` +
              `Gagal: ${result.failed.length}`
          );

          setStep(1);
        } finally {
          setSubmitting(false);
        }
      }
    );
  };

  const handleEditSubmit = async () => {
    if (!editFormData?.quota_days) {
      return alert.error('Nama department wajib diisi!');
    }

    if (!initialData) {
      return alert.error('Data awal tidak tersedia.');
    }

    alert.confirm('Yakin ingin menyimpan perubahan ini?', async () => {
      try {
        const changedOnly = getChangedFields(editFormData, initialData);

        const payload: Partial<IUpdateAnnualLeaveBalance> = cleanPayload({
          year: changedOnly.year,
          valid_from: changedOnly.valid_from,
          valid_until: changedOnly.valid_until,
          quota_days: changedOnly.quota_days,
          remaining_days: changedOnly.remaining_days,
          note: changedOnly.note,
        });

        if (Object.keys(payload).length === 0) {
          alert.info('Tidak ada perubahan data.');
          return;
        }

        const res = await editAnnualLeave(editFormData.id!, payload);
        if (!res) throw new Error('Gagal mengedit');

        alert.success('Berhasil diperbarui!');
        setEditFormData(null);
        setInitialData(null);
        setIsEditModalOpen(false);
      } catch (err) {
        alert.error((err as Error).message || 'Terjadi kesalahan. Coba lagi.');
      }
    });
  };
  return (
    <>
      {/* ================= STEP 1 ================= */}
      {step === 1 && (
        <OneStep
          onNext={({ year }) => {
            setYear(year);
            setStep(2);
          }}
          onEdit={(data) => {
            setEditFormData({
              id: data.id,
              user_id: data.user_id,
              first_name: data.first_name,
              last_name: data.last_name,
              year: data.year,
              quota_days: data.quota_days,
              remaining_days: data.remaining_days,
              valid_from: data.valid_from,
              valid_until: data.valid_until,
              note: data.note,
            });

            setInitialData({
              id: data.id,
              user_id: data.user_id,
              first_name: data.first_name,
              last_name: data.last_name,
              year: data.year,
              quota_days: data.quota_days,
              remaining_days: data.remaining_days,
              valid_from: data.valid_from,
              valid_until: data.valid_until,
              note: data.note,
            });

            setIsEditModalOpen(true);
          }}
        />
      )}

      {/* ================= STEP 2 ================= */}
      {step === 2 && year && (
        <TwoStep
          year={year}
          validFrom={period.validFrom}
          validUntil={period.validUntil}
          note={period.note}
          onChange={setPeriod}
          onBack={() => setStep(1)}
          onNext={() => setStep(3)}
        />
      )}

      {/* ================= STEP 3 ================= */}
      {step === 3 && year && (
        <ThreeStep
          year={year}
          mode={mode}
          baseQuota={baseQuota}
          extraQuota={extraQuota}
          totalQuota={totalQuota}
          selectedUserIds={selectedUserIds}
          onToggleUser={toggleUser}
          onChangeMode={setMode}
          onChangeBaseQuota={setBaseQuota}
          onChangeExtraQuota={setExtraQuota}
          onBack={() => setStep(2)}
          onSubmit={handleSubmit}
          submitting={submitting}
        />
      )}

      <ModalForm
        open={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSubmit={handleEditSubmit}
        title="Edit"
      >
        {editFormData && (
          <EditAnnualLeaveForm
            key={editFormData.id}
            onChange={(data) =>
              setEditFormData((prev) =>
                JSON.stringify(prev) !== JSON.stringify(data) ? data : prev
              )
            }
            formData={editFormData}
          />
        )}
      </ModalForm>
      <FullScreenLoading show={submitting} text="Menyimpan alokasi cuti..." />
    </>
  );
}
