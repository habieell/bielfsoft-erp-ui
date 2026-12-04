import React from 'react';
import { View, Text, Image, StyleSheet } from '@react-pdf/renderer';

const LOGO_LEFT = '/branding/jkerp-mark.png';
const LOGO_RIGHT = '/branding/jkerp-mark.png';

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    paddingBottom: 8,
    borderBottomWidth: 1.5,
    borderBottomColor: '#142333',
  },

  left: {
    width: '15%',
    alignItems: 'flex-start',
  },

  center: {
    width: '70%',
    textAlign: 'center',
  },

  right: {
    width: '15%',
    alignItems: 'flex-end',
  },

  logo: {
    height: 30,
    objectFit: 'contain',
  },

  eyebrow: {
    fontSize: 7.5,
    fontFamily: 'Helvetica-Bold',
    color: '#0F766E',
    letterSpacing: 1.2,
    marginBottom: 2,
  },

  title: {
    fontSize: 12.5,
    fontFamily: 'Helvetica-Bold',
    color: '#142333',
    letterSpacing: 0.5,
  },

  subtitle: {
    fontSize: 8,
    color: '#475569',
    marginTop: 2,
  },
});

export default function Header() {
  return (
    <View style={styles.header}>
      <View style={styles.left}>
        <Image src={LOGO_LEFT} style={styles.logo} />
      </View>

      <View style={styles.center}>
        <Text style={styles.eyebrow}>JKERP ENTERPRISE RESOURCE PLANNING</Text>
        <Text style={styles.title}>PT NUSANTARA TEKNOLOGI & DISTRIBUSI TBK</Text>
        <Text style={styles.subtitle}>
          Menara Nusantara Lt. 28, SCBD Lot 9, Jl. Jend. Sudirman Kav. 52-53, Jakarta Selatan
        </Text>
      </View>

      <View style={styles.right}>
        <Image src={LOGO_RIGHT} style={styles.logo} />
      </View>
    </View>
  );
}
