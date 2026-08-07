import { Routes, Route, Navigate } from "react-router";
import DevicesPage from "@/pages/DevicesPage";
import MenuPage from "@/pages/MenuPage";
import TournamentsPage from "@/pages/TournamentsPage";
import StatsPage from "@/pages/StatsPage";
import ProfilePage from "@/pages/ProfilePage";
import DownloadPage from "@/pages/DownloadPage";
export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<DevicesPage />} />
      <Route path="/menu" element={<MenuPage />} />
      <Route path="/tournaments" element={<TournamentsPage />} />
      <Route path="/stats" element={<StatsPage />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/download" element={<DownloadPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
