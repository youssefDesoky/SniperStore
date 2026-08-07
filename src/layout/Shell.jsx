import useAuth from "@/hooks/useAuth";
import BottomNav from "@/layout/BottomNav";
import LoginPage from "@/feature/auth/LoginPage";
import AppRoutes from "@/routes";
import { Loader2 } from "@/components/icons";
import useOnlineStatus from "@/hooks/useOnlineStatus";
import OfflineBanner from "@/components/OfflineBanner";
import OfflineLockOverlay from "@/components/OfflineLockOverlay";
import { Toaster } from "@/components/ui/sonner";
import useActiveSessionNotifications from "@/hooks/useActiveSessionNotifications";
import { useEffect } from "react";
import { useNavigate } from "react-router";

export default function Shell() {
  const { user, loading } = useAuth();
  const { isOnline, isOfflineTooLong } = useOnlineStatus();
  const navigate = useNavigate();
  useActiveSessionNotifications(Boolean(user));
  useEffect(() => {
    const onNavigate = (e) => {
      navigate(e.detail ?? "/");
    };
    window.addEventListener("sniper:navigate", onNavigate);
    return () => window.removeEventListener("sniper:navigate", onNavigate);
  }, [navigate]);
  if (loading) {
    return <div className="flex min-h-dvh items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>;
  }
  if (!user) return <LoginPage />;

  return <div className="flex min-h-dvh bg-background text-foreground">
      <Toaster position="top-center" />
      <OfflineLockOverlay visible={isOfflineTooLong} />
      <BottomNav isOnline={isOnline} />
      <main className="mx-auto w-full max-w-lg px-4 pb-28 pt-4 md:ml-20 md:max-w-2xl md:px-6 lg:mx-auto lg:max-w-4xl xl:max-w-5xl">
        <OfflineBanner visible={!isOnline} />
        <AppRoutes />
      </main>
      <BottomNav isOnline={isOnline} />
    </div>;
}
