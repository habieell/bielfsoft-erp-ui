import React from 'react';
import { View, Text, StyleSheet } from '@react-pdf/renderer';

const styles = StyleSheet.create({
  footer: {
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#CBD5E1',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: 7.5,
    color: '#64748B',
  },

  text: {
    lineHeight: 1.2,
  },
});

export default function Footer() {
  return (
    <View style={styles.footer}>
      <Text style={styles.text}>
        Dokumen Resmi Korporat • PT Nusantara Teknologi & Distribusi Tbk (JKerp Enterprise)
      </Text>
      <Text
        style={styles.text}
        render={({ pageNumber, totalPages }) => `Halaman ${pageNumber} dari ${totalPages}`}
      />
    </View>
  );
}
