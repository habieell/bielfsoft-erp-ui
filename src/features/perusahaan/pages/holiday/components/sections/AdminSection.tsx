'use client';

import { useMemo, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { LayoutGrid, LayoutList, Search, Plus, Pencil, Trash } from 'lucide-react';
import { createHoliday, editHoliday, useGetAllHoliday, deleteHoliday } from '@/api/company';
import HolidaySkeleton from '../HolidaySkeleton';
import { useDebounce } from '@/hooks/useDebounce';
import { DataCardGrid } from '@/components/ui/data-card-view';
import ModalForm from '@/components/ui/modal-form';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@/components/ui/table';
import AddHolidayForm from './form/AddHoliday';
import EditHolidayForm from './form/EditHoliday';
import { CreateHoliday, EditHoliday } from '@/types/company';
import { useAlert } from '@/components/providers/alert-dialog-global';

type ViewMode = 'table' | 'cards';

export default function AdminSectionHoliday() {
  const [page, _] = useState(1);
  const perPage = 10;
  const [search, setSearch] = useState('');
  const [view, setView] = useState<ViewMode>('table');
  const alert = useAlert();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const [addFormData, setAddFormData] = useState<CreateHoliday | null>(null);
  const [editFormData, setEditFormData] = useState<EditHoliday | null>(null);

  const debouncedSearch = useDebounce(search, 500);
  const {
    holiday = [],
    meta,
    holidayLoading,
    holidayError,
  } = useGetAllHoliday({
    page,
    perPage,
    search: debouncedSearch,
  });

  const prefersReduced = useReducedMotion();

  // ---------- HANDLE TAMBAH ----------
  const handleAddSubmit = async () => {
    if (!addFormData?.name || !addFormData.date)
      return alert.error('Nama dan tanggal wajib diisi!');

    alert.confirm('Yakin ingin menambahkan hari libur ini?', async () => {
      try {
        const payload: CreateHoliday = { ...addFormData };
        const res = await createHoliday(payload);

        if (!res || res.success === false)
          throw new Error(res?.message || 'Gagal menambahkan hari libur.');

        alert.success('Hari libur berhasil ditambahkan!');
        setAddFormData(null);
        setIsAddModalOpen(false);
      } catch (err) {
        console.error(err);
        alert.error((err as Error).message || 'Terjadi kesalahan. Coba lagi.');
      }
    });
  };

  // ---------- HANDLE EDIT ----------
  const handleEditSubmit = async () => {
    if (!editFormData?.name) return alert.error('Nama hari libur tidak boleh kosong!');

    alert.confirm('Yakin ingin menyimpan perubahan hari libur ini?', async () => {
      try {
        const payload: Partial<EditHoliday> = {
          name: editFormData.name,
          date: editFormData.date,
          scope: editFormData.scope,
          is_official: editFormData.is_official,
        };
        const res = await editHoliday(editFormData.id!, payload);

        if (!res || res.success === false)
          throw new Error(res?.message || 'Gagal mengedit hari libur.');

        alert.success('Hari libur berhasil diperbarui!');
        setEditFormData(null);
        setIsEditModalOpen(false);
      } catch (err) {
        console.error(err);
        alert.error((err as Error).message || 'Terjadi kesalahan. Coba lagi.');
      }
    });
  };

  // ---------- HANDLE DELETE ----------
  const handleDelete = async (id: string, name: string) => {
    alert.confirm(`Yakin ingin menghapus "${name}"?`, async () => {
      const res = await deleteHoliday(id);
      if (res.success) {
        alert.success('Hari libur berhasil dihapus!');
      } else {
        alert.error(res.message || 'Terjadi kesalahan saat menghapus.');
      }
    });
  };

  // ---------- FILTER ----------
  const filtered = useMemo(() => {
    if (!holiday) return [];
    const q = search.trim().toLowerCase();
    if (!q) return holiday;
    return holiday.filter((item: any) => item.name?.toLowerCase().includes(q));
  }, [holiday, search]);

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

  if (!holiday && holidayLoading) return <HolidaySkeleton />;
  if (holidayError) return <div className="p-6 text-red-500">Gagal memuat data.</div>;

  return (
    <div className="space-y-4">
      {/* ---------- HEADER ---------- */}
      <div className="flex flex-col items-start justify-between gap-3 md:flex-row md:items-center">
        <h2 className="text-2xl font-semibold">Hari Libur</h2>
        <Button onClick={() => setIsAddModalOpen(true)} size="small">
          <Plus size={14} className="mr-1" />
          Tambah Hari Libur
        </Button>
      </div>

      {/* ---------- SEARCH + TOGGLE ---------- */}
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div className="flex w-full items-center gap-2 md:max-w-[420px]">
          <label className="flex w-full items-center gap-2 rounded-md border border-gray-300 bg-white px-3 py-2">
            <Search className="h-4 w-4 text-gray-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari hari libur…"
              className="w-full bg-transparent text-sm outline-none placeholder:text-gray-400"
            />
          </label>
        </div>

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

      {/* ---------- DATA VIEW ---------- */}
      {filtered.length === 0 ? (
        <div className="p-6 text-center text-gray-500">Tidak ada hari libur ditemukan</div>
      ) : (
        <>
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
                    <TableHead>Tanggal</TableHead>
                    <TableHead>Nama</TableHead>
                    <TableHead>Lingkup</TableHead>
                    <TableHead>Resmi</TableHead>
                    <TableHead className="w-[180px] text-center">Aksi</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  <AnimatePresence initial={false}>
                    {filtered.map((item: EditHoliday) => (
                      <motion.tr
                        key={item.id}
                        variants={row}
                        initial="hidden"
                        animate="visible"
                        exit={{ opacity: 0 }}
                        className="border-t border-gray-200 transition-colors hover:bg-gray-50"
                      >
                        <TableCell>
                          {item.date ? new Date(item.date).toLocaleDateString() : '—'}
                        </TableCell>
                        <TableCell>{item.name ?? '—'}</TableCell>
                        <TableCell>{item.scope ?? '—'}</TableCell>
                        <TableCell>{item.is_official ? 'Ya' : 'Tidak'}</TableCell>
                        <TableCell className="text-center">
                          <div className="flex justify-center gap-2">
                            <Button
                              size="small"
                              variant="outline"
                              className="flex items-center gap-1 border-blue-300 text-blue-600 hover:bg-blue-50"
                              onClick={() => {
                                setEditFormData({
                                  id: item.id,
                                  name: item.name,
                                  date: item.date,
                                  scope: item.scope,
                                  is_official: item.is_official,
                                });
                                setIsEditModalOpen(true);
                              }}
                            >
                              <Pencil size={14} /> Edit
                            </Button>
                            <Button
                              size="small"
                              variant="outline"
                              onClick={() => handleDelete(item.id!, item.name!)}
                            >
                              <Trash size={14} />
                              Hapus
                            </Button>
                          </div>
                        </TableCell>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </TableBody>
              </Table>
            </motion.div>
          )}
          {view === 'cards' && (
            <DataCardGrid
              data={filtered}
              getTitle={(item) => item.name}
              onEdit={(item) => {
                setEditFormData({
                  id: item.id,
                  name: item.name,
                  date: item.date,
                  scope: item.scope,
                  is_official: item.is_official,
                });
                setIsEditModalOpen(true);
              }}
              onDelete={(item) => {
                alert.confirm(`Yakin ingin menghapus "${item.name}"?`, async () => {
                  const res = await deleteHoliday(item.id);
                  if (res.success) alert.success('Hari libur dihapus!');
                  else alert.error(res.message);
                });
              }}
            />
          )}
        </>
      )}

      {/* ---------- FOOTER ---------- */}
      <div className="text-sm text-gray-500">
        Menampilkan {filtered.length} dari {meta?.total ?? holiday.length} hari libur
      </div>

      {/* ---------- MODAL TAMBAH ---------- */}
      <ModalForm
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleAddSubmit}
        title="Tambah Hari Libur"
      >
        <AddHolidayForm
          formData={addFormData ?? undefined}
          onChange={(data) =>
            setAddFormData((prev) => (JSON.stringify(prev) !== JSON.stringify(data) ? data : prev))
          }
        />
      </ModalForm>

      {/* ---------- MODAL EDIT ---------- */}
      <ModalForm
        open={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSubmit={handleEditSubmit}
        title="Edit Hari Libur"
      >
        {editFormData && (
          <EditHolidayForm
            formData={editFormData}
            onChange={(data: EditHoliday) =>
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
