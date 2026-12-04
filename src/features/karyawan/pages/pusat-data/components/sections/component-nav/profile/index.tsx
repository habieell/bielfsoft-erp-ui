// src/features/karyawan/pages/pusat-data/components/sections/component-nav/profile/index.tsx

'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useGetUserMe } from '@/api/employee';
import { IUser } from '@/types/employee';
import { Skeleton } from '@/components/ui/skeleton';
import gsap from 'gsap';
import { SideNavigationTabs } from '@/components/navigation/SideNavigationTab';

import AboutPanel from './components/AboutPanel';
import AddressPanel from './components/AddressPanel';
import ContactPanel from './components/ContactPanel';
import EducationPanel from './components/EducationPanel';
import FamilyPanel from './components/FamilyPanel';
import DocumentPanel from './components/DocumentPanel';

export default function ProfilePanel() {
  const photoRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState('about');

  const Tabs = [
    { key: 'about', label: 'About' },
    { key: 'address', label: 'Address' },
    { key: 'contact', label: 'Contact' },
    { key: 'education', label: 'Education' },
    { key: 'family', label: 'Family' },
    { key: 'document', label: 'Documents' },
  ];
  const {
    user: data,
    userLoading,
    userError,
  } = useGetUserMe() as {
    user: IUser | null;
    userLoading: boolean;
    userError: boolean;
  };

  // ================= ANIMASI =================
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

  // ================= GET TAB DARI URL =================
  if (userLoading) return <Skeleton className="h-80 w-full" />;
  if (userError || !data) return <div>Data tidak ditemukan</div>;

  return (
    <div ref={rootRef} className="relative p-2">
      {/* === WRAPPER FLEX KIRI-KANAN === */}
      <div className="flex w-full gap-6">
        {/* === SIDEBAR KIRI === */}
        <SideNavigationTabs tabs={Tabs} defaultKey="about" onTabChange={setActiveTab} />

        {/* === KONTEN KANAN === */}
        <div className="min-w-0 flex-1">
          {activeTab === 'about' && <AboutPanel />}
          {activeTab === 'address' && <AddressPanel />}
          {activeTab === 'contact' && <ContactPanel />}
          {activeTab === 'education' && <EducationPanel />}
          {activeTab === 'family' && <FamilyPanel />}
          {activeTab === 'document' && <DocumentPanel />}
        </div>
      </div>
    </div>
  );
}
