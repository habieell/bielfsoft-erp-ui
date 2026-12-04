'use client';

import { useMemo, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { LayoutGrid, LayoutList, Search } from 'lucide-react';
import {
  useGetAllPositionLevels,
  CreatePositionLevel,
  editPositionLevel,
  deletePositionLevel,
} from '@/api/company';
import PositionlevelSkeleton from '../PositionLevelSkeleton';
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
import AddPositionLevelForm from './form/AddPositionLevel';
import EditPositionLevelForm from './form/EditPositionLevel';
import { CreatePositionLevelForm, EditPositionLevel } from '@/types/company';
import { useAlert } from '@/components/providers/alert-dialog-global';
import { usePermission } from '@/auth/permission/use-permission';

type ViewMode = 'table' | 'cards';

export default function AdminSectionPositionLevel() {
  const [page, setPage] = useState(1);
  const { canCreate, canEdit, canDelete } = usePermission();
  const perPage = 10;
  const [search, setSearch] = useState('');
  const [view, setView] = useState<ViewMode>('table');
  const alert = useAlert();

  const canCreateLevel = canCreate('POSITION_LEVEL');
  const canEditLevel = canEdit('POSITION_LEVEL');
  const canDeleteLevel = canDelete('POSITION_LEVEL');

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Form state
  const [addFormData, setAddFormData] = useState<CreatePositionLevelForm | null>(null);
  const [editFormData, setEditFormData] = useState<EditPositionLevel | null>(null);

  const debouncedSearch = useDebounce(search, 500);
  const {
    positionLevel = [],
    meta,
    positionLevelLoading,
    positionLevelError,
  } = useGetAllPositionLevels({
    page,
    perPage,
    search: debouncedSearch,
  });

  const prefersReduced = useReducedMotion();

  // Tambah Position Level
  const handleAddSubmit = async () => {
    if (!addFormData?.name) return alert.error('Naman Level Posisi wajib diisi!');

    alert.confirm('Yakin ingin menambahkan level posisi ini?', async () => {
      try {
        const payload: CreatePositionLevelForm = { ...addFormData };
        const res = await CreatePositionLevel(payload);

        if (!res || res.success === false)
          throw new Error(res?.message || 'Gagal menambahkan level posisi.');

        alert.success('level posisi berhasil ditambahkan!');
        setAddFormData(null);
        setIsAddModalOpen(false);
      } catch (err) {
        console.error(err);
        alert.error((err as Error).message || 'Terjadi kesalahan. Coba lagi.');
      }
    });
  };

  // Edit Position Level
  const handleEditSubmit = async () => {
    if (!editFormData?.name) return alert.error('Nama level posisi jangan kosong!');
    alert.confirm('Yakin ingin menyimpan perubahan level posisi ini?', async () => {
      try {
        const payload: Partial<EditPositionLevel> = { name: editFormData.name };
        const res = await editPositionLevel(editFormData.id!, payload);

        if (!res || res.success === false)
          throw new Error(res?.message || 'Gagal mengedit level posisi.');

        alert.success('Level Posisi berhasil diperbarui!');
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
      const res = await deletePositionLevel(id);
      if (res.success) {
        alert.success('Jadwal kerja berhasil dihapus!');
      } else {
        alert.error(res.message || 'Terjadi kesalahan saat menghapus.');
      }
    });
  };

  const filtered = useMemo(() => {
    if (!positionLevel) return [];
    const q = search.trim().toLowerCase();
    if (!q) return positionLevel;
    return positionLevel.filter((item) => item.name?.toLowerCase().includes(q));
  }, [positionLevel, search]);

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

  if (!positionLevel && positionLevelLoading) return <PositionlevelSkeleton />;
  if (positionLevelError) return <div className="p-6 text-red-500">Gagal memuat data.</div>;

  return (
    <div className="space-y-4">
      {/* ---------- HEADER ---------- */}
      <div className="flex flex-col items-start justify-between gap-3 md:flex-row md:items-center">
        <h2 className="text-2xl font-semibold">Level Posisi</h2>
        {canCreateLevel && (
          <Button onClick={() => setIsAddModalOpen(true)} size="small" variant="black">
            <Plus size={14} className="mr-1" />
            Tambah Position Level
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
        <div className="p-6 text-center text-gray-500">Tidak ada posisi level ditemukan</div>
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
                    <TableHead className="font-medium">Deskripsi</TableHead>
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
                        <TableCell>{item.description ?? '—'}</TableCell>
                        <TableCell className="text-center">
                          <div className="flex justify-center gap-2">
                            {canEditLevel && (
                              <Button
                                size="small"
                                variant="ghost"
                                className="flex items-center gap-1 border-blue-300 text-blue-600 hover:bg-blue-50"
                                onClick={() => {
                                  setEditFormData({
                                    id: item.id,
                                    name: item.name,
                                    description: item.description,
                                  });
                                  setIsEditModalOpen(true);
                                }}
                              >
                                <Pencil size={14} />
                              </Button>
                            )}

                            {canDeleteLevel && (
                              <Button
                                size="small"
                                variant="ghost"
                                onClick={() => handleDelete(item.id, item.name)}
                              >
                                <Trash size={14} />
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
              getTitle={(item) => item.name}
              onEdit={
                canEditLevel
                  ? (item) => {
                      setEditFormData({ id: item.id, name: item.name });
                      setIsEditModalOpen(true);
                    }
                  : undefined
              }
              onDelete={
                canDeleteLevel
                  ? (item) => {
                      alert.confirm(`Yakin ingin menghapus "${item.name}"?`, async () => {
                        const res = await deletePositionLevel(item.id);
                        if (res.success) alert.success('Level Posisi dihapus!');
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
        Menampilkan {filtered.length} dari {meta?.total ?? positionLevel.length} jadwal
      </div>

      {/* Pagination */}
      {meta && meta.total_pages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-2">
          <Button
            variant="outline"
            size="small"
            disabled={page <= 1 || positionLevelLoading}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Prev
          </Button>

          <span className="text-sm text-gray-600">
            {positionLevelLoading ? 'Loading...' : `Page ${meta.page} of ${meta.total_pages}`}
          </span>

          <Button
            variant="outline"
            size="small"
            disabled={page >= meta.total_pages || positionLevelLoading}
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
        title="Tambah Posisi Level"
      >
        <AddPositionLevelForm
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
        title="Edit Posisi Level"
      >
        {editFormData && (
          <EditPositionLevelForm
            formData={editFormData}
            onChange={(data: EditPositionLevel) =>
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
