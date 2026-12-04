// ui-hris\src\components\providers\alert-dialog-global.tsx

'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from '@/components/ui/alert-dialog';

// 🔹 Tambahkan "info" di sini
type AlertType = 'success' | 'error' | 'confirm' | 'info';

interface AlertState {
  open: boolean;
  type: AlertType;
  title?: string;
  message?: string;
  onConfirm?: () => void;
}

interface AlertContextProps {
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void; // 🔹 Tambahkan fungsi baru
  confirm: (message: string, onConfirm: () => void) => void;
  close: () => void;
}

const AlertContext = createContext<AlertContextProps | undefined>(undefined);

export const AlertProvider = ({ children }: { children: ReactNode }) => {
  const [alert, setAlert] = useState<AlertState>({
    open: false,
    type: 'success',
  });

  const show = (type: AlertType, message: string, onConfirm?: () => void) => {
    setAlert({
      open: true,
      type,
      title:
        type === 'success'
          ? 'Berhasil!'
          : type === 'error'
            ? 'Gagal!'
            : type === 'confirm'
              ? 'Konfirmasi'
              : 'Informasi', // 🔹 Untuk info alert
      message,
      onConfirm,
    });
  };

  const close = () => setAlert((prev) => ({ ...prev, open: false }));

  const success = (message: string) => show('success', message);
  const error = (message: string) => show('error', message);
  const info = (message: string) => show('info', message); // 🔹 Baru
  const confirm = (message: string, onConfirm: () => void) => show('confirm', message, onConfirm);

  return (
    <AlertContext.Provider value={{ success, error, info, confirm, close }}>
      {children}

      <AlertDialog open={alert.open}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{alert.title}</AlertDialogTitle>
            <AlertDialogDescription>{alert.message}</AlertDialogDescription>
          </AlertDialogHeader>

          {alert.type === 'confirm' ? (
            <>
              <AlertDialogAction
                onClick={() => {
                  alert.onConfirm?.();
                  close();
                }}
              >
                Ya
              </AlertDialogAction>
              <AlertDialogCancel onClick={close}>Batal</AlertDialogCancel>
            </>
          ) : (
            <AlertDialogAction onClick={close}>OK</AlertDialogAction>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </AlertContext.Provider>
  );
};

export const useAlert = () => {
  const context = useContext(AlertContext);
  if (!context) throw new Error('useAlert must be used within AlertProvider');
  return context;
};
