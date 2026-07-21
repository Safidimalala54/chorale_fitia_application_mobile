import { Redirect } from 'expo-router';

import { useAuth } from '@/providers/auth-provider';

export default function AdminAccessScreen() {
  const { isAuthenticated } = useAuth();

  // Fallback for direct links; tab presses are handled by the tabs layout.
  return <Redirect href={isAuthenticated ? '/admin' : '/admin/login'} />;
}
