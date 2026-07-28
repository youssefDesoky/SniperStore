import AuthProvider from "@/contexts/AuthProvider";
import { isFirebaseConfigured } from "@/config/firebase";
import Shell from "@/layout/Shell";
import SetupScreen from "@/feature/auth/SetupScreen";
export default function App() {
  if (!isFirebaseConfigured) return <SetupScreen />;
  return <AuthProvider>
      <Shell />
    </AuthProvider>;
}
