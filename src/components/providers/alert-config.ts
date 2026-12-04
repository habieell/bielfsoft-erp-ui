// src/components/providers/alert-config.ts
import { CheckCircle2, XCircle, Info, HelpCircle } from 'lucide-react';

export type AlertType = 'success' | 'error' | 'confirm' | 'info';

export const alertConfig: Record<
  AlertType,
  {
    title: string;
    icon: any;
    style: {
      backgroundColor: string;
      borderColor: string;
      iconColor: string;
    };
  }
> = {
  success: {
    title: 'Berhasil!',
    icon: CheckCircle2,
    style: {
      backgroundColor: '#ECFDF5', // green-50
      borderColor: '#A7F3D0', // green-200
      iconColor: '#16A34A', // green-600
    },
  },
  error: {
    title: 'Gagal!',
    icon: XCircle,
    style: {
      backgroundColor: '#FEF2F2',
      borderColor: '#FECACA',
      iconColor: '#DC2626',
    },
  },
  info: {
    title: 'Informasi',
    icon: Info,
    style: {
      backgroundColor: '#EFF6FF',
      borderColor: '#BFDBFE',
      iconColor: '#2563EB',
    },
  },
  confirm: {
    title: 'Konfirmasi',
    icon: HelpCircle,
    style: {
      backgroundColor: '#FFFBEB',
      borderColor: '#FDE68A',
      iconColor: '#D97706',
    },
  },
};
