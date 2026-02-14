import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { gradients, palette } from '@/theme/theme';

const GradientBackdrop = ({ children }: { children: React.ReactNode }) => {
  return (
    <LinearGradient colors={gradients.hero} style={styles.container}>
      <View style={styles.blobTop} />
      <View style={styles.blobBottom} />
      <View style={styles.blobMiddle} />
      {children}
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  blobTop: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 170,
    top: -110,
    right: -80,
    backgroundColor: 'rgba(254, 250, 224, 0.5)',
  },
  blobBottom: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 140,
    bottom: -80,
    left: -80,
    backgroundColor: 'rgba(250, 237, 205, 0.65)',
  },
  blobMiddle: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    top: '35%',
    left: -50,
    backgroundColor: `${palette.sage}55`,
  },
});

export default GradientBackdrop;
