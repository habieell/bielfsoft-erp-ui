'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Badge } from '@/components/ui/badge';
import { Building, Loader2, Table, Upload, X } from 'lucide-react';
import gsap from 'gsap';
import { UpdateMe, useGetMe } from '@/api/employee';
import { NavigationTabs } from '@/components/navigation/NavigationTab';
import { MobileNavigationAccordion } from '@/components/navigation/MobileNavigationAccordion';
import ProfilePanel from '../sections/component-nav/profile/';
import AttendancePanel from '../sections/component-nav/attendance/';
import AboutPanel from './component-nav/profile/components/AboutPanel';
import ContactPanel from './component-nav/profile/components/ContactPanel';
import AddressPanel from './component-nav/profile/components/AddressPanel';
import EducationPanel from './component-nav/profile/components/EducationPanel';
import FamilyPanel from './component-nav/profile/components/FamilyPanel';
import DocumentPanel from './component-nav/profile/components/DocumentPanel';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useAlert } from '@/components/providers/alert-dialog-global';
import Avatar from '@/components/ui/Avatar';

const tabs = [
  { key: 'profile', label: 'Profile' },
  { key: 'attendance', label: 'Attendance' },
  { key: 'payroll', label: 'Payroll' },
  { key: 'performance', label: 'Performance' },
];

const mobileNavItems = [
  { key: 'identitas', label: 'IDENTITAS', content: <AboutPanel /> },
  { key: 'alamat', label: 'ALAMAT', content: <AddressPanel /> },
  { key: 'contact', label: 'KONTAK', content: <ContactPanel /> },
  { key: 'edukasi', label: 'PENDIDIKAN', content: <EducationPanel /> },
  { key: 'keluarga', label: 'KELUARGA', content: <FamilyPanel /> },
  { key: 'document', label: 'DOKUMEN', content: <DocumentPanel /> },
];

/* =================================================================== */
export default function EmployeeSectionPusatData() {
  const alert = useAlert();
  const [tab, setTab] = useState<string>('about');
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('profile');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);
  const [savingPhoto, setSavingPhoto] = useState(false);
  const [modalPhotoLoaded, setModalPhotoLoaded] = useState(false);

  const { me: fetchedUser } = useGetMe();

  // animasi
  const rootRef = useRef<HTMLDivElement | null>(null);
  const photoRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;

    if (photoRef.current) {
      gsap.fromTo(
        photoRef.current,
        { opacity: 0, scale: 0.94, y: 8 },
        {
          opacity: 1,
          scale: 1,
          y: 0,
          duration: 0.28,
          ease: 'power2.out',
        }
      );
    }
    if (!rootRef.current) return;
    const cards = Array.from(rootRef.current.querySelectorAll<HTMLElement>('[data-anim="card"]'));
    if (cards.length) {
      gsap.fromTo(
        cards,
        { opacity: 0, y: 8 },
        {
          opacity: 1,
          y: 0,
          duration: 0.28,
          ease: 'power2.out',
          stagger: 0.06,
        }
      );
    }
  }, [tab]);

  useEffect(() => {
    const url = new URL(window.location.href);
    const t = url.searchParams.get('tab');
    if (t) setTab(t);
  }, []);

  useEffect(() => {
    setModalPhotoLoaded(false);
  }, [previewPhoto, photoModalOpen]);

  if (!fetchedUser) {
    return (
      <div className="space-y-2">
        <h2 className="text-xl font-semibold">Data karyawan tidak ditemukan</h2>
      </div>
    );
  }

  const fullName = [fetchedUser.first_name, fetchedUser.last_name].filter(Boolean).join(' ') || '—';

  // photo
  const openPhotoModal = () => {
    setPreviewPhoto(fetchedUser.photo_url || null);
    setPhotoFile(null);
    setModalPhotoLoaded(false);
    setPhotoModalOpen(true);
  };

  const closePhotoModal = () => {
    if (savingPhoto) return;
    setPhotoModalOpen(false);
    setPhotoFile(null);
    setPreviewPhoto(fetchedUser.photo_url || null);
    setModalPhotoLoaded(false);
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhotoFile(file);
      setPreviewPhoto(URL.createObjectURL(file));
      setModalPhotoLoaded(false);
    }
  };

  const handleSavePhoto = async () => {
    if (!photoFile) {
      alert.info('Pilih foto terlebih dahulu.');
      return;
    }

    alert.confirm('Yakin ingin memperbarui photo profile?', async () => {
      try {
        setSavingPhoto(true);

        const result = await UpdateMe(fetchedUser.id, {
          photoFile,
        });

        if (result?.status === 200 || result?.status === 'success') {
          alert.success(result.message || 'Photo profile berhasil diperbarui.');
          setPhotoModalOpen(false);
          setPhotoFile(null);
        } else {
          throw new Error(result?.message || 'Gagal memperbarui photo profile.');
        }
      } catch (err: any) {
        alert.error(err?.message || 'Terjadi kesalahan. Coba lagi.');
      } finally {
        setSavingPhoto(false);
      }
    });
  };

  return (
    <div className="space-y-6" ref={rootRef}>
      {/* ===== Header ===== */}
      <div className="p-2 sm:p-4 md:px-4">
        <div className="flex flex-col items-center gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex w-full flex-col items-center gap-4 md:w-auto md:flex-row md:items-center md:gap-5">
            {/* Avatar */}
            <div ref={photoRef} className="shrink-0">
              <div className="group relative">
                <Avatar
                  src={fetchedUser.photo_url || '/images/avatar.svg'}
                  alt={fullName}
                  onClick={openPhotoModal}
                  size={128}
                  className="border-4 border-white shadow-[0_10px_30px_rgba(0,0,0,0.12)] ring-1 ring-black/5"
                />

                <button
                  type="button"
                  onClick={openPhotoModal}
                  className="absolute right-1 bottom-1 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/80 bg-black text-white shadow-lg transition hover:scale-105"
                >
                  <Upload className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Info */}
            <div className="w-full text-center md:text-left">
              <div className="flex flex-col items-center md:items-start">
                {/* Baris 1: Nama + Badge */}
                <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
                  <h1 className="text-xl leading-tight font-semibold md:text-2xl">
                    {[fetchedUser.first_name, fetchedUser.last_name].filter(Boolean).join(' ')}
                  </h1>

                  {(() => {
                    const latestContract = fetchedUser?.contracts
                      ?.slice()
                      .sort(
                        (a, b) =>
                          new Date(b.start_date).getTime() - new Date(a.start_date).getTime()
                      )[0];

                    if (!latestContract) return null;

                    return <Badge className="capitalize">{latestContract.contract_type}</Badge>;
                  })()}
                </div>

                {/* Baris 2: NIP */}
                {fetchedUser.nip && (
                  <span className="mt-1 rounded-md bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700 ring-1 ring-gray-300 ring-inset">
                    NIP: {fetchedUser.nip}
                  </span>
                )}
              </div>

              <p className="mt-1 text-sm text-gray-600">
                {[fetchedUser?.department?.name, fetchedUser?.position?.name]
                  .filter(Boolean)
                  .join(' • ')}
              </p>

              {/* Contact */}
              <div className="mt-3 flex w-full flex-wrap items-center justify-center gap-3 text-sm text-gray-700 md:justify-start md:gap-4">
                {fetchedUser.company?.name && (
                  <Line icon={<Building className="h-4 w-4" />} text={fetchedUser.company.name} />
                )}

                {fetchedUser.office?.name && (
                  <Line icon={<Table className="h-4 w-4" />} text={fetchedUser.office.name} />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-4 hidden lg:block">
        <NavigationTabs tabs={tabs} onTabChange={setActiveTab} />
        <div className="mt-4">
          {activeTab === 'profile' && <ProfilePanel />}
          {activeTab === 'attendance' && <AttendancePanel />}
        </div>
      </div>

      <MobileNavigationAccordion items={mobileNavItems} />

      {photoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-4">
          <div className="w-full max-w-md overflow-hidden rounded-3xl border border-white/60 bg-white shadow-[0_20px_80px_rgba(0,0,0,0.25)]">
            <div className="flex items-center justify-between border-b border-gray-100 px-4 py-4 sm:px-5">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Ubah Photo Profile</h3>
              </div>

              <button
                type="button"
                onClick={closePhotoModal}
                disabled={savingPhoto}
                className="rounded-full p-2 text-gray-500 transition hover:bg-gray-100 hover:text-black disabled:cursor-not-allowed disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 px-4 py-5 sm:px-6 sm:py-6">
              <div className="flex justify-center">
                <div className="relative">
                  <label
                    htmlFor="employee_photo_modal"
                    className="group relative block cursor-pointer rounded-full"
                  >
                    <div className="relative h-40 w-40 overflow-hidden rounded-full border-4 border-white bg-gray-100 shadow-[0_12px_40px_rgba(0,0,0,0.14)] ring-1 ring-black/5 transition duration-300 group-hover:scale-[1.02] sm:h-44 sm:w-44">
                      <Image
                        src={previewPhoto || '/images/avatar.svg'}
                        alt={fullName}
                        width={600}
                        height={600}
                        className="h-full w-full rounded-full object-cover"
                        onLoadingComplete={() => setModalPhotoLoaded(true)}
                        unoptimized={Boolean(previewPhoto?.toLowerCase().endsWith('.svg'))}
                      />

                      {!modalPhotoLoaded && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/5 backdrop-blur-[1px]">
                          <Loader2 className="h-6 w-6 animate-spin text-white drop-shadow" />
                        </div>
                      )}

                      <div className="pointer-events-none absolute inset-0 rounded-full bg-black/0 transition group-hover:bg-black/10" />
                    </div>
                  </label>

                  <button
                    type="button"
                    onClick={() => document.getElementById('employee_photo_modal')?.click()}
                    className="absolute right-2 bottom-2 flex h-10 w-10 items-center justify-center rounded-full border border-white/80 bg-white text-black shadow-lg transition hover:scale-105"
                  >
                    <Upload className="h-4 w-4" />
                  </button>

                  <Input
                    id="employee_photo_modal"
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    className="hidden"
                  />
                </div>
              </div>

              <div className="rounded-2xl bg-gray-50 px-4 py-3 text-center text-sm text-gray-600">
                Gunakan foto yang jelas agar profile terlihat lebih profesional.
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-gray-100 px-4 py-4 sm:flex-row sm:justify-end sm:px-6">
              <Button
                type="button"
                variant="outline-general"
                onClick={closePhotoModal}
                disabled={savingPhoto}
                className="w-full sm:w-auto"
              >
                Batal
              </Button>

              <Button
                type="button"
                onClick={handleSavePhoto}
                disabled={savingPhoto}
                className="w-full bg-black text-white sm:w-auto"
              >
                {savingPhoto ? (
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Menyimpan...
                  </span>
                ) : (
                  'Simpan'
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Line({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {icon}
      <span className="text-sm">{text}</span>
    </span>
  );
}
