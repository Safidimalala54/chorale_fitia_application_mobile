import React from 'react';
import { Pressable, Text } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/context/AuthContext';
import LoginScreen from '@/screens/LoginScreen';
import SongListScreen from '@/screens/member/SongListScreen';
import SongDetailScreen from '@/screens/member/SongDetailScreen';
import CalendarScreen from '@/screens/member/CalendarScreen';
import CalendarDetailScreen from '@/screens/member/CalendarDetailScreen';
import AdminCategoriesScreen from '@/screens/admin/AdminCategoriesScreen';
import AdminSongFormScreen from '@/screens/admin/AdminSongFormScreen';
import AdminSongsListScreen from '@/screens/admin/AdminSongsListScreen';
import AdminCalendarFormScreen from '@/screens/admin/AdminCalendarFormScreen';
import AdminCalendarListScreen from '@/screens/admin/AdminCalendarListScreen';
import { fonts, palette } from '@/theme/theme';

const RootStack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();
const AdminSongsStack = createNativeStackNavigator();
const AdminCalendarStack = createNativeStackNavigator();
const MemberSongsStack = createNativeStackNavigator();
const MemberCalendarStack = createNativeStackNavigator();

const HeaderLogout = () => {
  const { signOut } = useAuth();

  return (
    <Pressable onPress={signOut} style={{ paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Ionicons name="log-out-outline" size={16} color={palette.night} />
      <Text style={{ color: palette.night, fontFamily: fonts.bodyBold }}>Quitter</Text>
    </Pressable>
  );
};

const memberTabIcon = (name: 'book' | 'calendar', color: string, size: number) => (
  <Ionicons name={name} color={color} size={size} />
);

const adminTabIcon = (name: 'albums' | 'create' | 'list' | 'calendar', color: string, size: number) => (
  <Ionicons name={name} color={color} size={size} />
);

const tabBaseStyle = {
  backgroundColor: palette.cream,
  borderTopColor: 'rgba(95, 111, 82, 0.2)',
  height: 74,
  paddingBottom: 10,
  paddingTop: 8,
};

const MemberSongsFlow = () => (
  <MemberSongsStack.Navigator screenOptions={{ headerShown: false }}>
    <MemberSongsStack.Screen name="MemberSongsList" component={SongListScreen} />
    <MemberSongsStack.Screen name="MemberSongDetail" component={SongDetailScreen} />
  </MemberSongsStack.Navigator>
);

const MemberCalendarFlow = () => (
  <MemberCalendarStack.Navigator screenOptions={{ headerShown: false }}>
    <MemberCalendarStack.Screen name="MemberCalendarList" component={CalendarScreen} />
    <MemberCalendarStack.Screen name="MemberCalendarDetail" component={CalendarDetailScreen} />
    <MemberCalendarStack.Screen name="MemberSongDetailFromCalendar" component={SongDetailScreen} />
  </MemberCalendarStack.Navigator>
);

const MemberTabs = () => (
  <Tabs.Navigator
    screenOptions={({ route }) => ({
      headerShown: true,
      headerTitle: '',
      headerTransparent: true,
      headerRight: HeaderLogout,
      tabBarStyle: tabBaseStyle,
      tabBarActiveTintColor: palette.night,
      tabBarInactiveTintColor: 'rgba(95, 111, 82, 0.62)',
      tabBarLabelStyle: { fontFamily: fonts.bodyBold, fontSize: 11 },
      tabBarIcon: ({ color, size }) => memberTabIcon(route.name === 'MemberSongsFlow' ? 'book' : 'calendar', color, size),
    })}
  >
    <Tabs.Screen name="MemberSongsFlow" component={MemberSongsFlow} options={{ title: 'Chants' }} />
    <Tabs.Screen name="MemberCalendarFlow" component={MemberCalendarFlow} options={{ title: 'Calendrier' }} />
  </Tabs.Navigator>
);

const AdminSongsFlow = () => (
  <AdminSongsStack.Navigator screenOptions={{ headerShown: false }}>
    <AdminSongsStack.Screen name="AdminSongForm" component={AdminSongFormScreen} />
    <AdminSongsStack.Screen name="AdminSongsList" component={AdminSongsListScreen} />
  </AdminSongsStack.Navigator>
);

const AdminCalendarFlow = () => (
  <AdminCalendarStack.Navigator screenOptions={{ headerShown: false }}>
    <AdminCalendarStack.Screen name="AdminCalendarForm" component={AdminCalendarFormScreen} />
    <AdminCalendarStack.Screen name="AdminCalendarList" component={AdminCalendarListScreen} />
  </AdminCalendarStack.Navigator>
);

const AdminTabs = () => (
  <Tabs.Navigator
    screenOptions={({ route }) => ({
      headerShown: true,
      headerTitle: '',
      headerTransparent: true,
      headerRight: HeaderLogout,
      tabBarStyle: tabBaseStyle,
      tabBarActiveTintColor: palette.night,
      tabBarInactiveTintColor: 'rgba(95, 111, 82, 0.62)',
      tabBarLabelStyle: { fontFamily: fonts.bodyBold, fontSize: 11 },
      tabBarIcon: ({ color, size }) => {
        if (route.name === 'AdminCategories') return adminTabIcon('albums', color, size);
        if (route.name === 'AdminSongsFlow') return adminTabIcon('create', color, size);
        if (route.name === 'AdminCalendarFlow') return adminTabIcon('calendar', color, size);
        return adminTabIcon('list', color, size);
      },
    })}
  >
    <Tabs.Screen name="AdminCategories" component={AdminCategoriesScreen} options={{ title: 'Categories' }} />
    <Tabs.Screen name="AdminSongsFlow" component={AdminSongsFlow} options={{ title: 'Chants' }} />
    <Tabs.Screen name="AdminCalendarFlow" component={AdminCalendarFlow} options={{ title: 'Calendrier' }} />
    <Tabs.Screen name="AdminMemberSongs" component={MemberSongsFlow} options={{ title: 'Vue membre' }} />
  </Tabs.Navigator>
);

const AppNavigator = () => {
  const { token, role, isGuestMember } = useAuth();

  const canEnterMemberArea = role === 'MEMBRE' && (Boolean(token) || isGuestMember);
  const canEnterAdminArea = role === 'ADMIN' && Boolean(token);

  return (
    <RootStack.Navigator screenOptions={{ headerShown: false }}>
      {!canEnterMemberArea && !canEnterAdminArea ? (
        <RootStack.Screen name="Login" component={LoginScreen} />
      ) : canEnterAdminArea ? (
        <RootStack.Screen name="AdminTabs" component={AdminTabs} />
      ) : (
        <RootStack.Screen name="MemberTabs" component={MemberTabs} />
      )}
    </RootStack.Navigator>
  );
};

export default AppNavigator;
