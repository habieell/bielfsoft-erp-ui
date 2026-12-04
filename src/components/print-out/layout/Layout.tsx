import React from 'react';
import { Document, Page, View, StyleSheet } from '@react-pdf/renderer';

import Header from './Header';
import Footer from './Footer';

interface LayoutProps {
  children: React.ReactNode;
}

const styles = StyleSheet.create({
  page: {
    paddingTop: 18,
    paddingBottom: 18,
    paddingHorizontal: 24,
    fontSize: 9.5,
    lineHeight: 1.35,
    fontFamily: 'Helvetica',
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },

  content: {
    flexGrow: 1,
  },
});

export default function Layout({ children }: LayoutProps) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* HEADER — WAJIB fixed */}
        <View fixed>
          <Header />
        </View>

        {/* CONTENT */}
        <View style={styles.content}>{children}</View>

        {/* FOOTER — WAJIB fixed */}
        <View fixed>
          <Footer />
        </View>
      </Page>
    </Document>
  );
}
