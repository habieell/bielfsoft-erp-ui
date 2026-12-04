'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useAuthContext } from '@/auth/hooks';
import { useAlert } from '@/components/providers/alert-dialog-global';
import { useRouter } from 'next/navigation';
import { paths } from '@/routes/paths';

export default function ChangePassword() {
  const { updatePassword } = useAuthContext();
  const alert = useAlert();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const router = useRouter();

  const handleSubmit = async () => {
    alert.confirm('Yakin ingin mengubah password?', async () => {
      try {
        const res = await updatePassword({
          password: newPassword,
          confirm_password: confirmPassword,
        });

        if (res) {
          alert.success('Password berhasil diubah!');
          // Reset form
          setNewPassword('');
          setConfirmPassword('');
          router.push(paths.universal.home);
        } else {
          alert.error('Gagal mengubah password.');
        }
      } catch (err: any) {
        alert.error(err?.message || 'Terjadi kesalahan saat mengubah password.');
      }
    });
  };

  return (
    <div className="space-y-4">
      <div className="min-h-[calc(100vh-160px)] w-full rounded-lg">
        <Card className="mx-auto max-w-md">
          <CardHeader className="space-y-1.5 rounded-t-lg border-b border-gray-300 bg-gray-100 px-5 py-4">
            <h3 className="text-base/5 font-semibold text-black">Form Ubah Password</h3>
            <p className="text-sm/tight text-gray-700">Masukkan password baru Anda.</p>
          </CardHeader>
          <CardContent className="space-y-4 p-4">
            <div className="space-y-2.5">
              <label className="inline-block leading-tight font-semibold">Password Baru</label>
              <Input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Masukkan password baru"
              />
            </div>

            <div className="space-y-2.5">
              <label className="inline-block leading-tight font-semibold">
                Konfirmasi Password Baru
              </label>
              <Input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Konfirmasi password baru"
              />
            </div>

            <div className="mt-5 flex items-center justify-end gap-3">
              <Button
                variant="outline-general"
                onClick={() => {
                  setNewPassword('');
                  setConfirmPassword('');
                }}
              >
                Batal
              </Button>
              <Button variant="black" onClick={handleSubmit}>
                Ubah Password
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
