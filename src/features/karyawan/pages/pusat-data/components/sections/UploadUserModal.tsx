'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Upload } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useAlert } from '@/components/providers/alert-dialog-global';
import { importUserFromExcel } from '@/api/importers/ImportUserExcel';

type Props = {
  open: boolean;
  onClose: () => void;
};

export default function UploadUserModal({ open, onClose }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [_, setResult] = useState<any[]>([]);
  const alert = useAlert();

  const handleUpload = async () => {
    if (!file) {
      return alert.error('Silakan pilih file Excel terlebih dahulu.');
    }

    alert.confirm('Apakah kamu yakin ingin mengimpor data karyawan dari file ini?', async () => {
      setLoading(true);

      try {
        const results = await importUserFromExcel(file);
        setResult(results);

        const successRows = results.filter((r) => r.status === 'SUCCESS');
        const failedRows = results.filter((r) => r.status === 'FAILED');

        // ✅ SEMUA BERHASIL
        if (failedRows.length === 0) {
          alert.success(`Import berhasil 🎉\n${successRows.length} data karyawan ditambahkan`);
          onClose();
          return;
        }

        if (successRows.length === 0) {
          const exampleErrors = failedRows
            .slice(0, 3)
            .map((r) => `• Baris ${r.row} (NIP ${r.nip}): ${r.error}`)
            .join('\n');

          alert.error(
            `Import gagal ❌\n` +
              `${failedRows.length} data gagal diproses.\n\n` +
              `Contoh error:\n${exampleErrors}`
          );
          return;
        }

        // ⚠️ SEBAGIAN GAGAL
        const exampleErrors = failedRows
          .slice(0, 3)
          .map((r) => `• Baris ${r.row} (NIP ${r.nip}): ${r.error}`)
          .join('\n');

        alert.error(
          `Import selesai dengan catatan \n\n` +
            `✅ ${successRows.length} berhasil\n` +
            `❌ ${failedRows.length} gagal\n\n` +
            `Contoh error:\n${exampleErrors}`
        );

        onClose();
      } catch (error: any) {
        console.error('IMPORT ERROR:', error);

        alert.error(
          error?.response?.data?.message ||
            error?.message ||
            'Terjadi kesalahan saat mengimpor data.'
        );
      } finally {
        setLoading(false);
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Upload User Excel</DialogTitle>
        </DialogHeader>

        <div className="my-4 space-y-4">
          <Input
            type="file"
            accept=".xlsx,.xls"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
        </div>

        <DialogFooter>
          <Button variant="outline-general" onClick={onClose}>
            Batal
          </Button>
          <Button onClick={handleUpload} disabled={!file || loading} variant="black">
            <Upload className="mr-2 h-4 w-4" />
            {loading ? 'Uploading...' : 'Upload'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
