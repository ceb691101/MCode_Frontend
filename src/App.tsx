import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext";
import { RequireAuth } from "./auth/RequireAuth";
import AppLayout from "./layout/AppLayout";
import LoginPage from "./pages/LoginPage";
import MaterialDetailsPage from "./pages/MaterialDetailsPage";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            element={
              <RequireAuth>
                <AppLayout />
              </RequireAuth>
            }
          >
            <Route path="/material-details" element={<MaterialDetailsPage />} />
            <Route path="/material-details/:matCd" element={<MaterialDetailsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/material-details" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
