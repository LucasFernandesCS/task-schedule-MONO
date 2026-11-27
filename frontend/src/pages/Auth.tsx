import { Input } from "../components/ui/input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate } from "react-router-dom";
import { authSchema } from "../schemas/forms";
import { Brand } from "../components/Brand";
import { Button } from "../components/ui/button";
import { api, message } from "../services/api";
export function Auth({
  signup,
  notify,
}: {
  signup: boolean;
  notify: (s: string) => void;
}) {
  const nav = useNavigate();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(authSchema(signup)),
    defaultValues: { name: "", email: "", password: "" },
  });
  return (
    <div className="auth">
      <aside className="auth-side">
        <Brand />
        <div>
          <h2>Suas tarefas em um só lugar.</h2>
          <p>
            Organize o trabalho, atribua responsáveis e acompanhe os prazos.
          </p>
          <div className="sample" aria-label="Exemplo ilustrativo">
            <div className="sample-head">
              Tarefa <span>Status</span>
            </div>
            {[
              ["Revisar documentação", "Em andamento", "progress"],
              ["Preparar apresentação", "A fazer", "todo"],
              ["Atualizar critérios de aceite", "Concluída", "done"],
            ].map(([t, s, c]) => (
              <div key={t}>
                {t}
                <span className={"pill " + c}>{s}</span>
              </div>
            ))}
          </div>
        </div>
        <small>Gerenciador de tarefas</small>
      </aside>
      <main className="auth-main">
        <div className="auth-box">
          <div className="mobile-brand">
            <Brand />
          </div>
          <h1>{signup ? "Crie sua conta" : "Entre na sua conta"}</h1>
          <p className="intro">
            {signup
              ? "Preencha seus dados para começar."
              : "Acesse suas tarefas e acompanhe os prazos."}
          </p>
          <form
            noValidate
            onSubmit={handleSubmit(async ({ name, email, password }) => {
              try {
                if (signup) {
                  const { data } = await api.post("/users", {
                    name,
                    email,
                    password,
                  });
                  notify("Conta criada. Seu identificador é " + data.id);
                  nav("/entrar");
                } else {
                  const { data } = await api.post("/sessions", {
                    email,
                    password,
                  });
                  sessionStorage.setItem(
                    "ponto.session",
                    JSON.stringify({ ...data, email }),
                  );
                  window.dispatchEvent(new Event("sessionchange"));
                  nav("/tarefas/mine");
                  notify("Sessão iniciada.");
                }
              } catch (e) {
                setError("root", { message: message(e) });
              }
            })}
          >
            {signup && (
              <label>
                Nome
                <Input autoComplete="name" {...register("name")} />
                <small className="error">{errors.name?.message}</small>
              </label>
            )}
            <label>
              E-mail
              <Input
                placeholder="nome@exemplo.com"
                autoComplete="email"
                type="email"
                {...register("email")}
              />
              <small className="error">{errors.email?.message}</small>
            </label>
            <label>
              Senha
              <Input
                type="password"
                autoComplete={signup ? "new-password" : "current-password"}
                {...register("password")}
              />
              {signup && (
                <span className="hint">Use pelo menos 8 caracteres.</span>
              )}
              <small className="error">{errors.password?.message}</small>
            </label>
            <span role="alert" className="error">
              {errors.root?.message}
            </span>
            <Button variant="primary" disabled={isSubmitting}>
              {isSubmitting ? "Aguarde…" : signup ? "Criar conta" : "Entrar"}
            </Button>
          </form>
          <p className="switch">
            {signup ? "Já tem conta?" : "Ainda não tem conta?"}{" "}
            <Link className="link" to={signup ? "/entrar" : "/cadastro"}>
              {signup ? "Fazer login" : "Cadastre-se"}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
