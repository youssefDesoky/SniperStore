import { Routes, Route, Navigate } from 'react-router';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { isFirebaseConfigured } from '@/lib/firebase';
import BottomNav from '@/components/BottomNav';
import LoginPage from '@/components/LoginPage';
import SetupScreen from '@/components/SetupScreen';
import MenuPage from '@/pages/MenuPage';
import DevicesPage from '@/pages/DevicesPage';
import TournamentsPage from '@/pages/TournamentsPage';
import StatsPage from '@/pages/StatsPage';
import ProfilePage from '@/pages/ProfilePage';
import { Loader2 } from '@/components/icons';

function Shell() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) return <LoginPage />;

  return (
    <div className="flex min-h-dvh bg-background text-foreground">
      <BottomNav />
      {/* On md+ the sidebar is on the left; on mobile the bottom nav floats over pb-28 */}
      <main className="mx-auto w-full max-w-lg px-4 pb-28 pt-4 md:ml-20 md:max-w-2xl md:px-6 lg:mx-auto lg:max-w-4xl xl:max-w-5xl">
        <Routes>
          <Route path="/" element={<MenuPage />} />
          <Route path="/devices" element={<DevicesPage />} />
          <Route path="/tournaments" element={<TournamentsPage />} />
          <Route path="/stats" element={<StatsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <BottomNav />
    </div>
  );
}

export default function App() {
  if (!isFirebaseConfigured) return <SetupScreen />;
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  );
}
