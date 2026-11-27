import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ListTodo,
  User,
  Clock,
  LogOut,
  Plus,
  ChevronRight,
  Eye,
  Pencil,
  Trash2,
  UserRoundPlus,
} from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { useTasks } from "../hooks/useTasks";
import { Brand } from "../components/Brand";
import { Button } from "../components/ui/button";
import { TaskDialog } from "../components/TaskDialog";
import { api, clearSession, message, mine, session } from "../services/api";
import { labels, type Task, type Action } from "../types";
const sections = {
  mine: [
    "Minhas tarefas",
    "Gerencie as tarefas que você criou.",
    "Nenhuma tarefa criada nesta sessão.",
  ],
  assigned: [
    "Atribuídas a mim",
    "Consulte as tarefas sob sua responsabilidade.",
    "Nenhuma tarefa foi atribuída a você.",
  ],
  overdue: [
    "Tarefas atrasadas",
    "Acompanhe as tarefas pendentes que já passaram do prazo.",
    "Nenhuma tarefa acessível está atrasada.",
  ],
} as const;
const icons = { mine: ListTodo, assigned: User, overdue: Clock };
export function Tasks({ notify }: { notify: (s: string) => void }) {
  const section = useParams().section;
  const key =
    section === "assigned" || section === "overdue" ? section : "mine";
  const [title, description, empty] = sections[key],
    Icon = icons[key];
  const assigned = useTasks("assigned"),
    overdue = useTasks("overdue");
  const query = key === "assigned" ? assigned : overdue;
  const own =
    sessionStorage.getItem("ponto.id") ||
    assigned.data?.[0]?.assigneeId ||
    overdue.data?.find((t) => !t.assigneeId)?.creatorId;
  const known = mine();
  const all = new Map(
    [...known, ...(assigned.data ?? []), ...(overdue.data ?? [])].map((t) => [
      t.id,
      t,
    ]),
  );
  const rows =
    key === "mine"
      ? [...all.values()].filter((t) => t.creatorId === own)
      : (query.data ?? []);
  const [dialog, setDialog] = useState<{ action: Action; task?: Task } | null>(
    null,
  );
  const open = (action: Action, task?: Task) => setDialog({ action, task });
  const logout = useMutation({
    mutationFn: () => api.delete("/sessions"),
    onSuccess: clearSession,
    onError: (e) => notify(message(e)),
  });
  const email = session()?.email ?? "";
  return (
    <div className="shell">
      <aside>
        <Brand />
        <nav aria-label="Seções de tarefas">
          {(Object.keys(sections) as (keyof typeof sections)[]).map((k) => {
            const Glyph = icons[k];
            return (
              <Link
                key={k}
                className="nav"
                aria-current={key === k ? "page" : undefined}
                to={"/tarefas/" + k}
              >
                <Glyph />
                {sections[k][0]}
              </Link>
            );
          })}
        </nav>
        <div className="account">
          <span className="avatar">{email.slice(0, 2).toUpperCase()}</span>
          <div className="account-text">
            <strong>{email}</strong>
            {own && <small title={own}>{own}</small>}
          </div>
          <button
            className="icon"
            aria-label="Sair da conta"
            disabled={logout.isPending}
            onClick={() => logout.mutate()}
          >
            <LogOut />
          </button>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <Icon /> Tarefas <ChevronRight />
          {title}
        </header>
        <main className="content">
          <div className="page-head">
            <div>
              <h1>{title}</h1>
              <p>{description}</p>
            </div>
            <Button variant="primary" onClick={() => open("create")}>
              <Plus />
              Nova tarefa
            </Button>
          </div>
          <section className="panel">
            <div className="panel-top">
              <strong>Lista de tarefas</strong>
              <span className="count">{rows.length}</span>
            </div>
            {key === "mine" && (
              <p className="hint px-4 py-2">
                Exibindo tarefas conhecidas nesta sessão. A API não oferece a
                lista completa por criador.
              </p>
            )}
            {(
              key === "mine"
                ? assigned.isPending || overdue.isPending
                : query.isPending
            ) ? (
              <p className="empty" role="status">
                Carregando tarefas…
              </p>
            ) : (
                key === "mine" ? assigned.error || overdue.error : query.error
              ) ? (
              <div className="empty" role="alert">
                Falha ao consultar tarefas.{" "}
                <Button
                  onClick={() => {
                    void assigned.refetch();
                    void overdue.refetch();
                  }}
                >
                  Tentar novamente
                </Button>
              </div>
            ) : rows.length === 0 ? (
              <div className="empty">
                <Icon />
                <h2>
                  {key === "overdue" ? "Prazos em dia" : "Nenhuma tarefa"}
                </h2>
                <p>{empty}</p>
                {key === "mine" && (
                  <Button variant="primary" onClick={() => open("create")}>
                    <Plus />
                    Criar tarefa
                  </Button>
                )}
              </div>
            ) : (
              <div className="table-wrap" tabIndex={0}>
                <table>
                  <thead>
                    <tr>
                      {[
                        "Tarefa",
                        "Status",
                        "Criador",
                        "Responsável",
                        "Prazo",
                        "Ações",
                      ].map((h) => (
                        <th key={h}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((t) => (
                      <tr key={t.id}>
                        <td>
                          <button
                            className="title"
                            onClick={() => open("view", t)}
                          >
                            {t.title}
                          </button>
                          <span className="desc">{t.description}</span>
                        </td>
                        <td>
                          <span
                            className={
                              "pill " +
                              {
                                TODO: "todo",
                                DONE: "done",
                                IN_PROGRESS: "progress",
                              }[t.status]
                            }
                          >
                            {labels[t.status]}
                          </span>
                        </td>
                        {[t.creatorId, t.assigneeId].map((id, i) => (
                          <td key={i} title={id ?? undefined}>
                            {id === own && id
                              ? "Você"
                              : id
                                ? id.slice(0, 8) + "…"
                                : "Sem responsável"}
                          </td>
                        ))}
                        <td>
                          <span
                            className={"deadline " + (t.overdue ? "late" : "")}
                          >
                            {t.dueAt
                              ? new Date(t.dueAt).toLocaleString("pt-BR", {
                                  dateStyle: "short",
                                  timeStyle: "short",
                                })
                              : "Sem prazo"}
                            {t.overdue && <small>Vencido</small>}
                          </span>
                        </td>
                        <td>
                          <div className="actions">
                            {t.creatorId === own ? (
                              <>
                                <button
                                  className="icon"
                                  aria-label="Editar tarefa"
                                  onClick={() => open("edit", t)}
                                >
                                  <Pencil />
                                </button>
                                <button
                                  className="icon"
                                  aria-label="Atribuir responsável"
                                  onClick={() => open("assign", t)}
                                >
                                  <UserRoundPlus />
                                </button>
                                <button
                                  className="icon"
                                  aria-label="Excluir tarefa"
                                  onClick={() => open("delete", t)}
                                >
                                  <Trash2 />
                                </button>
                              </>
                            ) : (
                              <button
                                className="icon"
                                aria-label="Visualizar tarefa"
                                onClick={() => open("view", t)}
                              >
                                <Eye />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </main>
      </div>
      {dialog && (
        <TaskDialog {...dialog} close={() => setDialog(null)} notify={notify} />
      )}
    </div>
  );
}
