'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { LayoutGrid, LayoutList, Search, Eye } from 'lucide-react';
import { paths } from '@/routes/paths';
import {
  createWorkSchedule,
  editWorkSchedule,
  useGetAllWorkSchedule,
  deleteWorkSchedule,
} from '@/api/company';
import PusatDataSkeleton from '../WorkScheduleSkeleton';
import { useDebounce } from '@/hooks/useDebounce';
import { DataCardGrid } from '@/components/ui/data-card-view';
import ModalForm from '@/components/ui/modal-form';
import { Plus, Pencil, Trash } from 'lucide-react';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@/components/ui/table';
import AddWorkScheduleForm from './form/work-schedule/AddWorkSchedule';
import EditWorkScheduleForm from './form/work-schedule/EditWorkSchedule';
import { CreateWorkSchedule, EditWorkSchedule } from '@/types/company';
import { useAlert } from '@/components/providers/alert-dialog-global';
import { encodeId } from '@/utils/encode';
import { usePermission } from '@/auth/permission/use-permission';

type ViewMode = 'table' | 'cards';

export default function AdminSectionWorkSchedule() {
  const [page, setPage] = useState(1);
  const perPage = 10;
  const [search, setSearch] = useState('');
  const [view, setView] = useState<ViewMode>('table');
  const alert = useAlert();
  const { canCreate, canEdit, canDelete } = usePermission();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const canEditSchedule = canEdit('WORK_SCHEDULE');
  const canDeleteSchedule = canDelete('WORK_SCHEDULE');

  // Form state
  const [addFormData, setAddFormData] = useState<CreateWorkSchedule | null>(null);
  const [editFormData, setEditFormData] = useState<EditWorkSchedule | null>(null);

  const debouncedSearch = useDebounce(search, 500);
  const {
    workSchedules = [],
    meta,
    workScheduleLoading,
    workScheduleError,
  } = useGetAllWorkSchedule({
    page,
    perPage,
    search: debouncedSearch,
  });

  const prefersReduced = useReducedMotion();

  const toDetail = (id: string) => `${paths.perusahaan.jadwalKerja}/${encodeId(id)}`;

  // Tambah Jadwal Kerja
  const handleAddSubmit = async () => {
    if (!addFormData?.name) return alert.error('Naman Jadwal wajib diisi!');

    alert.confirm('Yakin ingin menambahkan jadwal ini?', async () => {
      try {
        const payload: CreateWorkSchedule = { ...addFormData };
        const res = await createWorkSchedule(payload);

        if (!res || res.success === false)
          throw new Error(res?.message || 'Gagal menambahkan jadwal.');

        alert.success('jadwal berhasil ditambahkan!');
        setAddFormData(null);
        setIsAddModalOpen(false);
      } catch (err) {
        console.error(err);
        alert.error((err as Error).message || 'Terjadi kesalahan. Coba lagi.');
      }
    });
  };

  // Edit work schedule
  const handleEditSubmit = async () => {
    if (!editFormData?.name) return alert.error('Nama Jadwal jangan kosong!');
    alert.confirm('Yakin ingin menyimpan perubahan jadwal ini?', async () => {
      try {
        const payload: Partial<EditWorkSchedule> = { name: editFormData.name };
        const res = await editWorkSchedule(editFormData.id!, payload);

        if (!res || res.success === false)
          throw new Error(res?.message || 'Gagal mengedit jadwal.');

        alert.success('Jadwal berhasil diperbarui!');
        setEditFormData(null);
        setIsEditModalOpen(false);
      } catch (err) {
        console.error(err);
        alert.error((err as Error).message || 'Terjadi kesalahan. Coba lagi.');
      }
    });
  };

  //handle delete
  const handleDelete = async (id: string, name: string) => {
    alert.confirm(`Yakin ingin menghapus "${name}"?`, async () => {
      const res = await deleteWorkSchedule(id);
      if (res.success) {
        alert.success('Jadwal kerja berhasil dihapus!');
      } else {
        alert.error(res.message || 'Terjadi kesalahan saat menghapus.');
      }
    });
  };

  const filtered = useMemo(() => {
    if (!workSchedules) return [];
    const q = search.trim().toLowerCase();
    if (!q) return workSchedules;
    return workSchedules.filter((item) => item.name?.toLowerCase().includes(q));
  }, [workSchedules, search]);

  const container = {
    hidden: { opacity: 0, y: prefersReduced ? 0 : 8 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: prefersReduced ? 0 : 0.25,
        when: 'beforeChildren',
        staggerChildren: prefersReduced ? 0 : 0.06,
      },
    },
  };
  const row = {
    hidden: { opacity: 0, y: prefersReduced ? 0 : 6 },
    visible: { opacity: 1, y: 0, transition: { duration: prefersReduced ? 0 : 0.2 } },
  };

  if (!workSchedules && workScheduleLoading) return <PusatDataSkeleton />;
  if (workScheduleError) return <div className="p-6 text-red-500">Gagal memuat data.</div>;

  return (
    <div className="space-y-4">
      {/* ---------- HEADER ---------- */}
      <div className="flex flex-col items-start justify-between gap-3 md:flex-row md:items-center">
        <h2 className="text-2xl font-semibold">Jadwal Kerja</h2>
        {canCreate('WORK_SCHEDULE') && (
          <Button onClick={() => setIsAddModalOpen(true)} size="small" variant="black">
            <Plus size={14} className="mr-1" />
            Tambah Jadwal
          </Button>
        )}
      </div>

      {/* ---------- SEARCH + TOGGLE ---------- */}
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div className="flex w-full items-center gap-2 md:max-w-[420px]">
          <label className="flex w-full items-center gap-2 rounded-md border border-gray-300 bg-white px-3 py-2">
            <Search className="h-4 w-4 text-gray-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name…"
              className="w-full bg-transparent text-sm outline-none placeholder:text-gray-400"
            />
          </label>
        </div>

        {/* Toggle View Button */}
        <div className="inline-flex gap-1.5 rounded-lg border border-gray-300 bg-white p-0.5">
          <Button
            type="button"
            size="small"
            variant={view === 'table' ? 'black' : 'outline'}
            onClick={() => setView('table')}
            className="gap-1 rounded-md"
          >
            <LayoutList className="h-4 w-4" /> Table
          </Button>
          <Button
            type="button"
            size="small"
            variant={view === 'cards' ? 'black' : 'outline'}
            onClick={() => setView('cards')}
            className="gap-1 rounded-md"
          >
            <LayoutGrid className="h-4 w-4" /> Cards
          </Button>
        </div>
      </div>

      {/* ---------- DATA VIEW SECTION ---------- */}
      {filtered.length === 0 ? (
        <div className="p-6 text-center text-gray-500">Tidak ada jadwal ditemukan</div>
      ) : (
        <>
          {/* TABLE VIEW */}
          {view === 'table' && (
            <motion.div
              className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm"
              variants={container}
              initial="hidden"
              animate="visible"
            >
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="font-medium">Name</TableHead>
                    <TableHead className="w-[180px] text-center font-medium">Aksi</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  <AnimatePresence initial={false}>
                    {filtered.map((item) => (
                      <motion.tr
                        key={item.id}
                        variants={row}
                        initial="hidden"
                        animate="visible"
                        exit={{ opacity: 0 }}
                        className="border-t border-gray-200 transition-colors hover:bg-gray-50"
                      >
                        <TableCell>{item.name ?? '—'}</TableCell>
                        <TableCell className="text-center">
                          <div className="flex justify-center gap-2">
                            <Button size="small" variant="outline-black">
                              <Link
                                href={`${paths.perusahaan.jadwalKerja}/${item.id ? encodeId(item.id) : ''}`}
                                prefetch={false}
                                className="flex items-center gap-1"
                              >
                                <Eye className="h-4 w-4" />
                                View
                              </Link>
                            </Button>
                            {canEdit('WORK_SCHEDULE') && (
                              <Button
                                size="small"
                                className="bg-warning flex items-center gap-1"
                                onClick={() => {
                                  setEditFormData({
                                    id: item.id,
                                    name: item.name,
                                  });
                                  setIsEditModalOpen(true);
                                }}
                              >
                                <Pencil size={14} /> Edit
                              </Button>
                            )}
                            {canDelete('WORK_SCHEDULE') && (
                              <Button
                                size="small"
                                variant="destructive"
                                onClick={() => handleDelete(item.id, item.name)}
                              >
                                <Trash size={14} />
                                Hapus
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </TableBody>
              </Table>
            </motion.div>
          )}

          {/* CARD VIEW */}
          {view === 'cards' && (
            <DataCardGrid
              data={filtered}
              toDetail={(id) => toDetail(String(id))}
              getTitle={(item) => item.name}
              onEdit={
                canEditSchedule
                  ? (item) => {
                      setEditFormData({ id: item.id, name: item.name });
                      setIsEditModalOpen(true);
                    }
                  : undefined
              }
              onDelete={
                canDeleteSchedule
                  ? (item) => {
                      alert.confirm(`Yakin ingin menghapus "${item.name}"?`, async () => {
                        const res = await deleteWorkSchedule(item.id);
                        if (res.success) alert.success('Jadwal kerja dihapus!');
                        else alert.error(res.message);
                      });
                    }
                  : undefined
              }
            />
          )}
        </>
      )}

      {/* ---------- FOOTER ---------- */}
      <div className="text-sm text-gray-500">
        Menampilkan {filtered.length} dari {meta?.total ?? workSchedules.length} jadwal
      </div>

      {/* Pagination */}
      {meta && meta.total_pages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-2">
          <Button
            variant="outline"
            size="small"
            disabled={page <= 1 || workScheduleLoading}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Prev
          </Button>

          <span className="text-sm text-gray-600">
            {workScheduleLoading ? 'Loading...' : `Page ${meta.page} of ${meta.total_pages}`}
          </span>

          <Button
            variant="outline"
            size="small"
            disabled={page >= meta.total_pages || workScheduleLoading}
            onClick={() => setPage((p) => Math.min(meta.total_pages, p + 1))}
          >
            Next
          </Button>
        </div>
      )}
      {/* Modal Tambah */}
      <ModalForm
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleAddSubmit}
        title="Tambah Jadwal Kerja"
      >
        <AddWorkScheduleForm
          formData={addFormData ?? undefined}
          onChange={(data) =>
            setAddFormData((prev) => (JSON.stringify(prev) !== JSON.stringify(data) ? data : prev))
          }
        />
      </ModalForm>

      {/* Modal Edit */}
      <ModalForm
        open={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSubmit={handleEditSubmit}
        title="Edit Jadwal"
      >
        {editFormData && (
          <EditWorkScheduleForm
            formData={editFormData}
            onChange={(data: EditWorkSchedule) =>
              setEditFormData((prev) =>
                JSON.stringify(prev) !== JSON.stringify(data) ? data : prev
              )
            }
          />
        )}
      </ModalForm>
    </div>
  );
}
