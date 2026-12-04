'use client';

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User,
  AlertTriangle,
  Calendar,
  Building2,
  Briefcase,
  Skull,
  ArrowLeft,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ComboboxField } from '@/components/ui/comobox-field';
import { useGetUserContract, contractTerminate } from '@/api/contract';
import { useAlert } from '@/components/providers/alert-dialog-global';

/* ============================= */
/* MAIN PAGE */
/* ============================= */

export default function TerminationSection() {
  const alert = useAlert();
  const router = useRouter();
  /** 🔹 SAMA SEPERTI TRANSFER */
  const { users } = useGetUserContract();

  const [userId, setUserId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  /* ============================= */
  /* SELECTED EMPLOYEE */
  /* ============================= */

  const selectedEmployee = useMemo(() => users?.find((u) => u.id === userId), [users, userId]);

  const activeContract = selectedEmployee?.active_contract;

  /* ============================= */
  /* SUBMIT TERMINATE */
  /* ============================= */

  const handleTerminate = () => {
    if (!activeContract?.id) return;

    alert.confirm('Tindakan ini bersifat FINAL dan tidak bisa dibatalkan. Lanjutkan?', async () => {
      try {
        setSubmitting(true);

        await contractTerminate(activeContract.id, {
          status: 'INACTIVE',
        });

        alert.success('Employee berhasil diterminate.');
      } catch (err: any) {
        alert.error(err?.message || 'Gagal melakukan termination.');
      } finally {
        setSubmitting(false);
      }
    });
  };

  /* ============================= */
  /* UI */
  /* ============================= */

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 px-6 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto max-w-3xl"
      >
        {/* HEADER */}
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => router.back()}>
            <ArrowLeft size={18} />
            Kembali
          </Button>
        </div>
        <div className="mb-4 text-center">
          <div className="bg-danger mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full">
            <Skull className="text-red-600" />
          </div>
          <h1 className="text-2xl font-bold">Terminate Employment</h1>
          <p className="mt-2 text-sm text-gray-500">
            End an active employment contract permanently
          </p>
        </div>

        {/* SELECT EMPLOYEE */}
        <Card className="mb-6 p-6">
          <label className="mb-2 flex items-center gap-2 text-sm font-medium">
            <User size={16} /> Select Employee
          </label>
          <ComboboxField
            items={users}
            value={userId}
            placeholder="Pilih karyawan"
            searchPlaceholder="Cari nama / NIP..."
            getValue={(u) => u.id}
            getLabel={(u) => `${u.nip} - ${u.first_name} ${u.last_name ?? ''} (${u.contract_type})`}
            onChange={setUserId}
          />
        </Card>

        {/* ACTIVE CONTRACT */}
        <AnimatePresence>
          {activeContract && selectedEmployee && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <Card className="mb-6 border-red-300 bg-red-50 p-6">
                <div className="mb-4 flex items-center gap-2 text-red-700">
                  <AlertTriangle size={18} />
                  <span className="font-semibold">
                    Active Contract ({selectedEmployee.contract_type})
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <Info
                    icon={<Building2 size={14} />}
                    label="Company"
                    value={activeContract.company?.name}
                  />
                  <Info
                    icon={<Briefcase size={14} />}
                    label="Office"
                    value={activeContract.office?.name}
                  />
                  <Info
                    icon={<Briefcase size={14} />}
                    label="Department"
                    value={activeContract.department?.name}
                  />
                  <Info
                    icon={<Briefcase size={14} />}
                    label="Position"
                    value={activeContract.position?.name}
                  />
                  <Info
                    icon={<Calendar size={14} />}
                    label="Start Date"
                    value={
                      activeContract.start_date
                        ? new Date(activeContract.start_date).toLocaleDateString('id-ID')
                        : '-'
                    }
                  />
                  <Info
                    icon={<Calendar size={14} />}
                    label="End Date"
                    value={
                      activeContract.end_date
                        ? new Date(activeContract.end_date).toLocaleDateString('id-ID')
                        : 'KARTAP'
                    }
                  />
                </div>
              </Card>

              {/* WARNING */}
              <motion.div
                animate={{ opacity: [0.6, 1, 0.6] }}
                transition={{ repeat: Infinity, duration: 2 }}
                className="mb-6 rounded-xl border border-red-300 bg-red-100 p-4 text-sm text-red-700"
              >
                ⚠ Tindakan ini akan mengakhiri kontrak karyawan secara permanen.
              </motion.div>

              {/* ACTION */}
              <Button
                onClick={handleTerminate}
                disabled={submitting}
                className="w-full py-2"
                variant="destructive"
              >
                {submitting ? 'Processing...' : 'Terminate Employment'}
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

/* ============================= */
/* SMALL COMPONENT */
/* ============================= */

function Info({ icon, label, value }: { icon: React.ReactNode; label: string; value?: string }) {
  return (
    <div className="flex items-center gap-2">
      {icon}
      <span className="text-gray-600">{label}:</span>
      <span className="font-medium">{value || '-'}</span>
    </div>
  );
}
