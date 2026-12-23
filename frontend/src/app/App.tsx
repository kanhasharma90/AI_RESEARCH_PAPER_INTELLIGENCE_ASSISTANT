import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AppShell } from "../components/layout/AppShell";
import { DashboardPage } from "../pages/DashboardPage";
import { ResearchLibraryPage } from "../pages/ResearchLibraryPage";
import { ResearchChatPage } from "../pages/ResearchChatPage";
import { SemanticSearchPage } from "../pages/SemanticSearchPage";
import { SettingsPage } from "../pages/SettingsPage";
import { NotFoundPage } from "../pages/NotFoundPage";

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="library" element={<ResearchLibraryPage />} />
          <Route path="chat" element={<ResearchChatPage />} />
          <Route path="search" element={<SemanticSearchPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
