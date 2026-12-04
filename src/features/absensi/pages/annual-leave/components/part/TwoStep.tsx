import React from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Input } from '@/components/ui/input';

type TwoStepProps = {
  year: number;
  validFrom: string;
  validUntil: string;
  note: string;
  onChange: (data: { validFrom: string; validUntil: string; note: string }) => void;
  onBack: () => void;
  onNext: () => void;
};

export default function TwoStep({
  year,
  validFrom,
  validUntil,
  note,
  onChange,
  onBack,
  onNext,
}: TwoStepProps) {
  const yearStart = `${year}-01-01`;

  return (
    <div className="mx-auto max-w-6xl p-6">
      {/* PAGE HEADER */}
      <div className="mb-6 flex items-start justify-between">
        <div>
          <div className="text-xl font-semibold text-black">Alokasi Cuti Tahunan</div>
          <div className="text-sm text-black/45">Step 2 — Set Periode Berlaku</div>
        </div>

        <Button variant="outline-general" onClick={onBack}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Kembali
        </Button>
      </div>

      {/* GRID */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT */}
        <div className="lg:col-span-4">
          <Card className="h-full p-6">
            <div className="space-y-3">
              <div className="text-sm font-semibold text-black">Tahun Dipilih</div>
              <div className="text-4xl font-bold text-black">{year}</div>
              <div className="text-xs text-black/45">Tentukan periode berlaku cuti tahunan.</div>
            </div>
          </Card>
        </div>

        {/* RIGHT */}
        <div className="lg:col-span-8">
          <Card className="p-6">
            <div className="space-y-6">
              <div>
                <div className="text-sm font-semibold text-black">Periode Berlaku</div>
                <div className="text-xs text-black/45">
                  Data ini akan disimpan ke annual leave balance.
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {/* ===== VALID FROM ===== */}
                <div className="space-y-2">
                  <div className="text-sm font-semibold text-black">Valid From</div>
                  <Input
                    type="date"
                    value={validFrom}
                    min={yearStart}
                    onChange={(e) => {
                      const newFrom = e.target.value;

                      onChange({
                        validFrom: newFrom,
                        validUntil: validUntil && validUntil < newFrom ? newFrom : validUntil,
                        note,
                      });
                    }}
                    className="h-11 w-full rounded-2xl border border-black/10 px-3 text-sm"
                  />
                </div>

                {/* ===== VALID UNTIL ===== */}
                <div className="space-y-2">
                  <div className="text-sm font-semibold text-black">Valid Until</div>
                  <Input
                    type="date"
                    value={validUntil}
                    min={validFrom || yearStart}
                    onChange={(e) =>
                      onChange({
                        validFrom,
                        validUntil: e.target.value,
                        note,
                      })
                    }
                    className="h-11 w-full rounded-2xl border border-black/10 px-3 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-sm font-semibold text-black">Catatan (Opsional)</div>
                <Input
                  value={note}
                  onChange={(e) =>
                    onChange({
                      validFrom,
                      validUntil,
                      note: e.target.value,
                    })
                  }
                  placeholder="Contoh: termasuk 6 hari cuti bersama"
                  className="h-11 w-full rounded-2xl border border-black/10 px-3 text-sm placeholder:text-gray-500"
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="text-xs text-black/45">Next: Step 3 — Pilih user & quota</div>

                <Button
                  variant="black"
                  className="h-11 px-6"
                  disabled={!validFrom || !validUntil}
                  onClick={onNext}
                >
                  Lanjut
                  <ArrowRight className="mr-2 h-4 w-4" />
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
