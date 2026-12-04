'use client';

import { notFound, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { NavigationTabs } from '@/components/navigation/NavigationTab';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Mail, Phone, Building2, UserCircle2, Download, ArrowLeft } from 'lucide-react';
import gsap from 'gsap';
import { useGetUserById } from '@/api/employee';
import { IUser } from '@/types/employee';
import PreviewPhoto from '@/components/ui/preview-photo';
import AboutPanel from './sections/component-nav/about/Admin';
import AddressPanel from './sections/component-nav/address';
import ContactPanel from './sections/component-nav/contact';
import EducationPanel from './sections/component-nav/education';
import FamilyPanel from './sections/component-nav/family';
import DocumentPanel from './sections/component-nav/document';
import StatusPanel from './sections/component-nav/status';
import ContractPanel from './sections/component-nav/contract';

interface Props {
  DataId: string;
}

export default function PusatDataDynamic({ DataId }: Props) {
  const router = useRouter();
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const photoRef = useRef<HTMLDivElement | null>(null);
  const [activeTab, setActiveTab] = useState('about');

  const tabs = [
    { key: 'about', label: 'About' },
    { key: 'address', label: 'Alamat' },
    { key: 'contact', label: 'Kontak' },
    { key: 'document', label: 'Document' },
    { key: 'family', label: 'Keluarga' },
    { key: 'education', label: 'Edukasi' },
    { key: 'status', label: 'Status' },
    { key: 'contract', label: 'Kontrak' },
  ];

  const {
    user: data,
    userLoading,
    userError,
  } = useGetUserById(DataId) as {
    user: IUser | null;
    userLoading: boolean;
    userError: boolean;
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return;

    if (photoRef.current) {
      gsap.fromTo(
        photoRef.current,
        { opacity: 0, scale: 0.94, y: 8 },
        { opacity: 1, scale: 1, y: 0, duration: 0.28, ease: 'power2.out' }
      );
    }

    if (rootRef.current) {
      const cards = Array.from(rootRef.current.querySelectorAll<HTMLElement>('[data-anim="card"]'));
      if (cards.length) {
        gsap.fromTo(
          cards,
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: 0.28, ease: 'power2.out', stagger: 0.06 }
        );
      }
    }
  }, []);

  if (userLoading) {
    return <div className="p-6 text-center text-gray-500">Memuat data...</div>;
  }

  if (userError || !data) {
    return notFound();
  }

  const fullName = [data.first_name, data.last_name].filter(Boolean).join(' ') || '—';

  return (
    <div className="space-y-6" ref={rootRef}>
      <div className="rounded-2xl border border-gray-200/70 bg-white shadow-sm ring-1 ring-black/5">
        <div className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <div ref={photoRef}>
              <Avatar
                src={data.photo_url || '/images/avatar.svg'}
                alt={fullName}
                className="cursor-pointer transition hover:scale-105"
                onClick={() => setPhotoModalOpen(true)}
              />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl leading-tight font-semibold">{fullName}</h1>
                {data.nip && (
                  <span className="rounded-md bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700 ring-1 ring-gray-300 ring-inset">
                    NIP: {data.nip}
                  </span>
                )}
                <Badge className="capitalize">{data.contract?.status ?? 'Active'}</Badge>
              </div>
              <p className="mt-1 text-sm text-gray-600">
                {[data.position?.name, data.department?.name, data.office?.name]
                  .filter(Boolean)
                  .join(' • ') || '—'}
              </p>
              <div className="mt-2 flex flex-wrap gap-3 text-sm text-gray-700">
                {data.contacts?.primary_mail && (
                  <Line icon={<Mail className="h-4 w-4" />} text={data.contacts.primary_mail} />
                )}
                {data.contacts?.primary_phone && (
                  <Line icon={<Phone className="h-4 w-4" />} text={data.contacts.primary_phone} />
                )}
                {data.office?.name && (
                  <Line icon={<Building2 className="h-4 w-4" />} text={data.office.name} />
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline-general" onClick={() => router.back()}>
              <ArrowLeft className="h-5 w-5" />
              Kembali
            </Button>

            <Button variant="black" onClick={() => window.open(`/pusat-data/${DataId}/pdf`)}>
              <Download className="h-5 w-5" />
              Download Profil
            </Button>
          </div>
        </div>

        <div className="mx-4">
          <NavigationTabs tabs={tabs} onTabChange={setActiveTab} />
        </div>

        <div className="mt-4">
          {activeTab === 'about' && <AboutPanel dataId={DataId} />}
          {activeTab === 'address' && <AddressPanel userId={DataId} />}
          {activeTab === 'contact' && <ContactPanel userId={DataId} />}
          {activeTab === 'education' && <EducationPanel userId={DataId} />}
          {activeTab === 'family' && <FamilyPanel userId={DataId} />}
          {activeTab === 'document' && <DocumentPanel userId={DataId} />}
          {activeTab === 'status' && <StatusPanel userId={DataId} />}
          {activeTab === 'contract' && <ContractPanel userId={DataId} />}
        </div>
      </div>

      <PreviewPhoto
        isOpen={photoModalOpen}
        onClose={() => setPhotoModalOpen(false)}
        src={data.photo_url || '/images/avatar.svg'}
        alt={fullName}
      />
    </div>
  );
}

/* ===== Utility Components ===== */
function Avatar({
  src,
  alt,
  onClick,
  className = '',
}: {
  src?: string;
  alt: string;
  onClick?: () => void;
  className?: string;
}) {
  if (!src)
    return (
      <div
        onClick={onClick}
        className={`grid h-16 w-16 cursor-pointer place-items-center rounded-full border bg-gray-50 text-gray-400 ${className}`}
      >
        <UserCircle2 className="h-8 w-8" />
      </div>
    );

  const isSvg = src.toLowerCase().endsWith('.svg');

  return (
    <Image
      src={src}
      alt={alt}
      width={64}
      height={64}
      onClick={onClick}
      className={`h-16 w-16 cursor-pointer rounded-full border object-cover transition ${className}`}
      unoptimized={isSvg}
    />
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
