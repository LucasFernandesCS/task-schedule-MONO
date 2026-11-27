import { lazy, Suspense } from "react";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Auth } from "./pages/Auth";
const Tasks = lazy(async () => ({
  default: (await import("./pages/Tasks")).Tasks,
}));
import { session, clearSession } from "./services/api";
import "./utilities.css";
import "./style.css";
const client = new QueryClient();
function App() {
  const [user, setUser] = useState(session),
    [notice, notify] = useState("");
  useEffect(() => {
    const change = () => {
      client.clear();
      setUser(session());
    };
    window.addEventListener("sessionchange", change);
    return () => window.removeEventListener("sessionchange", change);
  }, []);
  useEffect(() => {
    if (!user) return;
    const timer = setTimeout(
      () => {
        clearSession();
        notify("Sessão expirada. Entre novamente.");
      },
      Math.max(0, Date.parse(user.expiresAt) - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [user]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => notify(""), 5500);
    return () => clearTimeout(timer);
  }, [notice]);
  const home = user ? "/tarefas/mine" : "/entrar";
  return (
    <>
      <Routes>
        <Route
          path="/tarefas/:section"
          element={
            user ? (
              <Suspense fallback={<p className="empty">Carregando tarefas…</p>}>
                <Tasks notify={notify} />
              </Suspense>
            ) : (
              <Navigate to="/entrar" replace />
            )
          }
        />
        {["/entrar", "/cadastro"].map((path) => (
          <Route
            key={path}
            path={path}
            element={
              user ? (
                <Navigate to={home} replace />
              ) : (
                <Auth
                  key={path}
                  signup={path === "/cadastro"}
                  notify={notify}
                />
              )
            }
          />
        ))}
        <Route path="*" element={<Navigate to={home} replace />} />
      </Routes>
      <div id="toast" role="status">
        {notice}
      </div>
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <QueryClientProvider client={client}>
      <App />
    </QueryClientProvider>
  </BrowserRouter>,
);
