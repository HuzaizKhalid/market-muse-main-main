import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Index from "./pages/Index";
import PortfolioDetail from "./pages/PortfolioDetail";
import NotFound from "./pages/NotFound";
import Login from "./pages/Login";
import AppLayout from "./layouts/AppLayout";
import ReportsPage from "./pages/ReportsPage"; 
import ReportDetail from "./pages/ReportDetails.jsx";
import HistoryPage from "./pages/HistoryPage.jsx";
import HistoryDetail from "./pages/HistoryDetail.jsx";

const PrivateRoute = ({ children }) => {
  const isAuth = localStorage.getItem("isAuth") === "true";
  return isAuth ? children : <Navigate to="/" />;
};

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          {/* Public routes (no sidebar) */}
          <Route path="/" element={<Login />} />

          {/* Protected routes (with sidebar) */}
          <Route element={<AppLayout />}>
            <Route
              path="/home"
              element={
                <PrivateRoute>
                  <Index />
                </PrivateRoute>
              }
            />
            <Route
              path="/portfolio/:portfolioId"
              element={
                <PrivateRoute>
                  <PortfolioDetail />
                </PrivateRoute>
              }
            />
            <Route
              path="/reports"
              element={
                <PrivateRoute>
                  <ReportsPage /> {/* ✅ Proper page inside layout */}
                </PrivateRoute>
              }
            />
            <Route
              path="/reports/:type/:portfolioId/:portfolioName"
              element={
                <PrivateRoute>
                  <ReportDetail />
                </PrivateRoute>
              }
            />
            <Route
              path="/history"
              element={
                <PrivateRoute>
                  <HistoryPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/history/:type/:portfolioId/:portfolioName"
              element={
                <PrivateRoute>
                  <HistoryDetail />
                </PrivateRoute>
              }
            />
          </Route>

          {/* Catch-all */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
