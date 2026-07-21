import { useQuery } from '@tanstack/react-query';
import { Link, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AdminCard, AdminScreen, Feedback, adminStyles } from '@/components/admin/admin-ui';
import { useAuth } from '@/providers/auth-provider';
import { adminApi } from '@/services/admin/admin-api';
import { colors, radius, spacing, typography } from '@/theme/tokens';

export default function AdminDashboardScreen() {
  const auth = useAuth();
  const dashboard = useQuery({ queryKey: ['admin', 'dashboard'], queryFn: adminApi.dashboard, staleTime: 30_000 });
  const data = dashboard.data;
  return (
    <AdminScreen title="Tableau de bord" subtitle={`Connecté en tant que ${auth.user?.email ?? 'administrateur'}`}>
      <Feedback error={dashboard.error instanceof Error ? dashboard.error.message : null} />
      <View style={styles.metrics}>
        <Metric value={data?.songs ?? 0} label="Chants" detail={`${data?.publishedSongs ?? 0} publiés`} />
        <Metric value={data?.categories ?? 0} label="Catégories" detail={`${data?.activeCategories ?? 0} actives`} />
        <Metric value={data?.events ?? 0} label="Événements" detail={`${data?.upcomingEvents ?? 0} à venir`} />
      </View>
      <Text style={adminStyles.sectionTitle}>Gestion du contenu</Text>
      <View style={styles.actions}>
        <NavCard href="/admin/songs" title="Répertoire" description="Créer, publier et enrichir les chants avec leurs médias." />
        <NavCard href="/admin/categories" title="Catégories" description="Organiser le répertoire et contrôler l’ordre d’affichage." />
        <NavCard href="/admin/events" title="Agenda" description="Planifier répétitions, messes, concerts et réunions." />
      </View>
      <Pressable onPress={() => void auth.logout()} style={styles.logout}><Text style={styles.logoutText}>Se déconnecter</Text></Pressable>
    </AdminScreen>
  );
}

function Metric({ value, label, detail }: { value: number; label: string; detail: string }) {
  return <View style={styles.metric}><Text style={styles.metricValue}>{value}</Text><Text style={styles.metricLabel}>{label}</Text><Text style={styles.metricDetail}>{detail}</Text></View>;
}
function NavCard({ href, title, description }: { href: string; title: string; description: string }) {
  return <AdminCard><Text style={adminStyles.cardTitle}>{title}</Text><Text style={[adminStyles.cardText, styles.cardDescription]}>{description}</Text><Link href={href as Href} asChild><Pressable style={styles.open}><Text style={styles.openText}>Ouvrir</Text></Pressable></Link></AdminCard>;
}
const styles = StyleSheet.create({
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  metric: { backgroundColor: colors.primary900, borderRadius: radius.lg, flexGrow: 1, minWidth: 180, padding: spacing.lg },
  metricValue: { color: colors.accent400, fontSize: 36, fontWeight: '900' },
  metricLabel: { color: colors.onPrimary, fontSize: typography.body, fontWeight: '900' },
  metricDetail: { color: colors.primary100, fontSize: typography.small, marginTop: spacing.xs },
  actions: { gap: spacing.sm },
  cardDescription: { marginBottom: spacing.md, marginTop: spacing.xs },
  open: { alignSelf: 'flex-start', backgroundColor: colors.accent100, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  openText: { color: colors.accent700, fontWeight: '900' },
  logout: { alignSelf: 'flex-start', marginTop: spacing.lg, paddingVertical: spacing.sm },
  logoutText: { color: colors.error, fontSize: typography.small, fontWeight: '800' },
});
