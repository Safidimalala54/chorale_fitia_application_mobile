import { Link, Tabs, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import { TabIcon } from '@/components/navigation/tab-icon';
import { useAuth } from '@/providers/auth-provider';
import { colors, radius, spacing, typography } from '@/theme/tokens';

export default function PublicTabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent600,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarHideOnKeyboard: true,
        tabBarLabelStyle: {
          fontSize: typography.caption,
          fontWeight: '700',
          marginTop: spacing.xs,
        },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopLeftRadius: radius.lg,
          borderTopRightRadius: radius.lg,
          height: 74,
          paddingBottom: spacing.sm,
          paddingTop: spacing.sm,
        },
      }}>
      <Tabs.Screen
        name="songs"
        options={{
          title: 'Chansons',
          tabBarIcon: ({ color }) => <TabIcon color={color} symbol="♫" />,
        }}
      />
      <Tabs.Screen
        name="favorites"
        options={{
          title: 'Favoris',
          tabBarIcon: ({ color }) => <TabIcon color={color} symbol="♡" />,
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: 'Calendrier',
          tabBarIcon: ({ color }) => <TabIcon color={color} symbol="▦" />,
        }}
      />
      <Tabs.Screen
        name="downloads"
        options={{
          title: 'Hors ligne',
          tabBarIcon: ({ color }) => <TabIcon color={color} symbol="↓" />,
        }}
      />
      <Tabs.Screen
        name="admin-access"
        options={{
          title: 'Admin',
          tabBarAccessibilityLabel: 'Accéder à l’espace administrateur',
          tabBarButton: () => <AdminTabButton />,
          tabBarIcon: ({ color }) => <TabIcon color={color} symbol="⚙" />,
        }}
      />
    </Tabs>
  );
}

function AdminTabButton() {
  const { isAuthenticated } = useAuth();
  const href = (isAuthenticated ? '/admin' : '/admin/login') as Href;

  return (
    <Link href={href} asChild>
      <Pressable
        accessibilityLabel="Accéder à l’espace administrateur"
        accessibilityRole="button"
        style={({ pressed }) => [styles.adminTab, pressed && styles.adminTabPressed]}>
        <TabIcon color={colors.textMuted} symbol="⚙" />
        <Text style={styles.adminTabLabel}>Admin</Text>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  adminTab: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    paddingTop: spacing.xs,
  },
  adminTabPressed: {
    opacity: 0.65,
  },
  adminTabLabel: {
    color: colors.textMuted,
    fontSize: typography.caption,
    fontWeight: '700',
    marginTop: spacing.xs,
  },
});
