'use client';
import { BackLink, PageTitle } from '@/features/erp/components';
import { Mail, ShieldCheck } from 'lucide-react';
export default function ContactPage() {
  return (
    <div className="erp-page">
      <BackLink href="/">Ringkasan workspace</BackLink>
      <PageTitle
        title="Bantuan workspace"
        description="Hubungi administrator perusahaan untuk bantuan akses dan operasional."
      />
      <section className="erp-panel erp-planned">
        <Mail size={24} />
        <h2>Kontak bantuan belum dikonfigurasi</h2>
        <p>
          Administrator dapat menetapkan kanal dukungan perusahaan sebelum aplikasi digunakan
          bersama tim.
        </p>
        <div className="erp-panel-note">
          <ShieldCheck size={16} />
          Tidak ada pesan yang dikirim dari halaman ini.
        </div>
      </section>
    </div>
  );
}
