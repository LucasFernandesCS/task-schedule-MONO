import axios from "axios";
import type { Session, Task } from "../types";
export const api = axios.create({ baseURL: "/api", timeout: 15000 });
export const session = (): Session | null =>
  JSON.parse(sessionStorage.getItem("ponto.session") || "null");
export function clearSession() {
  for (const key of ["session", "mine", "id"])
    sessionStorage.removeItem("ponto." + key);
  window.dispatchEvent(new Event("sessionchange"));
}
api.interceptors.request.use((config) => {
  const active = session();
  if (active) config.headers.Authorization = "Bearer " + active.token;
  return config;
});
api.interceptors.response.use(
  (r) => r,
  (e) => {
    if (
      e.response?.status === 401 &&
      session() &&
      e.config.headers.Authorization === "Bearer " + session()?.token
    )
      clearSession();
    return Promise.reject(e);
  },
);
export function message(e: unknown) {
  if (!axios.isAxiosError(e))
    return e instanceof Error ? e.message : "Falha na operação.";
  const messages: Record<number, string> = {
    401: "Credenciais inválidas ou sessão encerrada.",
    403: "Somente o criador pode realizar esta ação.",
    404: "Tarefa ou responsável não encontrado.",
    409: "Já existe uma conta com este e-mail.",
    422: "Verifique os campos e o prazo informado.",
  };
  return (
    messages[e.response?.status ?? 0] ||
    "Não foi possível conectar à API. Tente novamente."
  );
}
export function mine(): Task[] {
  return JSON.parse(sessionStorage.getItem("ponto.mine") || "[]");
}
export function remember(task: Task, remove = false) {
  const rows = mine().filter((t) => t.id !== task.id);
  sessionStorage.setItem(
    "ponto.mine",
    JSON.stringify(remove ? rows : [task, ...rows]),
  );
}
