import useAuth from "@/hooks/useAuth";
import BottomNav from "@/layout/BottomNav";
import LoginPage from "@/feature/auth/LoginPage";
import AppRoutes from "@/routes";
import { Loader2 } from "@/components/icons";
import useOnlineStatus from "@/hooks/useOnlineStatus";
import OfflineBanner from "@/components/OfflineBanner";
import OfflineLockOverlay from "@/components/OfflineLockOverlay";

export default function Shell() {
  const { user, loading } = useAuth();
  if (loading) {
    return <div className="flex min-h-dvh items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>;
  }
  if (!user) return <LoginPage />;

  const { isOnline, isOfflineTooLong } = useOnlineStatus();

  return <div className="flex min-h-dvh bg-background text-foreground">
      <OfflineLockOverlay visible={isOfflineTooLong} />
      <BottomNav isOnline={isOnline} />
      <main className="mx-auto w-full max-w-lg px-4 pb-28 pt-4 md:ml-20 md:max-w-2xl md:px-6 lg:mx-auto lg:max-w-4xl xl:max-w-5xl">
        <OfflineBanner visible={!isOnline} />
        <AppRoutes />
      </main>
      <BottomNav isOnline={isOnline} />
    </div>;
}
