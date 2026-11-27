import { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { X } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "./ui/button";
import { api, message, remember, session } from "../services/api";
import { labels, type Task, type Status, type Action } from "../types";
import { assigneeSchema, titleSchema } from "../schemas/forms";
function localDate(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
export function TaskDialog({
  action,
  task,
  close,
  notify,
}: {
  action: Action;
  task?: Task;
  close: () => void;
  notify: (s: string) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const client = useQueryClient();
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      title: task?.title ?? "",
      description: task?.description ?? "",
      status: task?.status ?? ("TODO" as Status),
      due: localDate(task?.dueAt),
      assigneeId: task?.assigneeId ?? "",
    },
  });
  const titles = {
    create: "Nova tarefa",
    edit: "Editar tarefa",
    view: "Detalhes da tarefa",
    assign: "Atribuir responsável",
    delete: "Excluir tarefa",
  };
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!isSubmitting) close();
      }}
    >
      <div className="dialog-head">
        <h2 id="dialog-title">{titles[action]}</h2>
        <button
          className="icon"
          aria-label="Fechar"
          disabled={isSubmitting}
          onClick={close}
        >
          <X />
        </button>
      </div>
      <form
        className="dialog-body"
        onSubmit={handleSubmit(async (v) => {
          const token = session()?.token;
          try {
            let updated: Task;
            const path = "/tasks/" + task?.id;
            if (action === "delete" && task) {
              await api.delete(path);
              updated = task;
            } else if (action === "assign") {
              const parsed = assigneeSchema.safeParse(v.assigneeId.trim());
              if (!parsed.success)
                throw Error("Informe um UUID de usuário válido.");
              updated = (
                await api.patch<Task>(path + "/assignee", {
                  assigneeId: parsed.data,
                })
              ).data;
            } else {
              const parsed = titleSchema.safeParse(v.title);
              if (!parsed.success) throw Error("Informe um título.");
              const data: Partial<
                Pick<Task, "title" | "description" | "status" | "dueAt">
              > = {};
              if (!task || parsed.data !== task.title) data.title = parsed.data;
              if (v.description !== (task?.description ?? ""))
                data.description = v.description;
              if (task && v.status !== task.status) data.status = v.status;
              if (v.due !== localDate(task?.dueAt)) {
                if (!v.due)
                  throw Error("A API não permite remover um prazo definido.");
                const due = new Date(v.due);
                if (due.getTime() < Date.now())
                  throw Error("Informe um prazo atual ou futuro.");
                data.dueAt = due.toISOString();
              }
              if (!Object.keys(data).length) {
                close();
                return;
              }
              updated = (
                await (task
                  ? api.patch<Task>(path, data)
                  : api.post<Task>("/tasks", data))
              ).data;
            }
            if (!token || session()?.token !== token) return;
            sessionStorage.setItem("ponto.id", updated.creatorId);
            remember(updated, action === "delete");
            await client.invalidateQueries({ queryKey: ["tasks"] });
            notify(
              action === "delete"
                ? "Tarefa excluída."
                : action === "create"
                  ? "Tarefa criada."
                  : "Tarefa atualizada.",
            );
            close();
          } catch (e) {
            setError("root", { message: message(e) });
          }
        })}
      >
        {(action === "create" || action === "edit") && (
          <>
            <label>
              Título
              <input autoFocus required {...register("title")} />
            </label>
            <label>
              Descrição <span className="hint">Opcional</span>
              <textarea {...register("description")} />
            </label>
            <label>
              Prazo de vencimento
              <input type="datetime-local" {...register("due")} />
            </label>
            {task && (
              <label>
                Status
                <select {...register("status")}>
                  {Object.entries(labels).map(([k, s]) => (
                    <option value={k} key={k}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </>
        )}
        {action === "assign" && (
          <>
            <p>{task?.title}</p>
            <label>
              Responsável
              <input
                autoFocus
                placeholder="UUID do usuário"
                {...register("assigneeId")}
              />
            </label>
          </>
        )}
        {action === "delete" && (
          <p>
            Deseja excluir a tarefa <strong>{task?.title}</strong>?
          </p>
        )}
        {action === "view" && task && (
          <>
            <strong>{task.title}</strong>
            <p>{task.description || "Sem descrição."}</p>
            <dl>
              <dt>Status</dt>
              <dd>{labels[task.status]}</dd>
              <dt>Criador</dt>
              <dd>{task.creatorId}</dd>
              <dt>Responsável</dt>
              <dd>{task.assigneeId || "Sem responsável"}</dd>
              <dt>Prazo</dt>
              <dd>
                {task.dueAt
                  ? new Date(task.dueAt).toLocaleString("pt-BR")
                  : "Sem prazo"}
              </dd>
            </dl>
          </>
        )}
        <span role="alert" className="error">
          {errors.root?.message}
        </span>
        <div className="dialog-actions">
          <Button type="button" disabled={isSubmitting} onClick={close}>
            {action === "view" ? "Fechar" : "Cancelar"}
          </Button>
          {action !== "view" && (
            <Button
              disabled={isSubmitting}
              variant={action === "delete" ? "danger" : "primary"}
            >
              {isSubmitting
                ? "Aguarde…"
                : action === "delete"
                  ? "Excluir tarefa"
                  : action === "assign"
                    ? "Salvar atribuição"
                    : action === "create"
                      ? "Criar tarefa"
                      : "Salvar alterações"}
            </Button>
          )}
        </div>
      </form>
    </dialog>
  );
}
