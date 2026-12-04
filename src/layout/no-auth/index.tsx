import { Command, ArrowUpRight, Layers3, CheckCheck } from 'lucide-react';
import { ReactNode } from 'react';
export default function NoAuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="erp-login">
      <section className="erp-login-story">
        <div className="erp-brand">
          <span className="erp-brand-icon">
            <Command size={23} />
          </span>
          <span>
            JKerp<span className="erp-brand-tag">ERP WORKSPACE</span>
          </span>
        </div>
        <div className="erp-login-intro">
          <p>ONE CONNECTED WORKSPACE</p>
          <h1>
            Bisnis bergerak.
            <br />
            Tim tetap terhubung.
          </h1>
          <p>Ruang kerja yang menyatukan orang, proses, dan operasional perusahaan.</p>
          <div className="erp-login-illustration">
            <div>
              <Layers3 size={22} />
              <span>Ruang kerja perusahaan</span>
              <ArrowUpRight size={17} />
            </div>
            {[
              'Sumber daya manusia',
              'Keuangan & operasional',
              'Pembelian, persediaan & penjualan',
            ].map((title, i) => (
              <div key={title}>
                <span>0{i + 1}</span>
                <strong>{title}</strong>
                <CheckCheck size={17} />
              </div>
            ))}
          </div>
        </div>
        <footer>JKerp · Fondasi untuk bisnis yang berkembang</footer>
      </section>
      <section className="erp-login-form">
        {children}
        <p className="erp-login-footer">Akses diberikan sesuai peran dan tanggung jawab Anda.</p>
      </section>
    </div>
  );
}
