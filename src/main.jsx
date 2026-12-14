import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

const api = async (path, token, method = "GET", body) => {
  const response = await fetch(`/api/${path}`, {
    method,
    headers: { ...(token ? { Authorization: `Token ${token}` } : {}), ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = response.status === 204 ? null : await response.json();
  if (!response.ok) throw new Error(data?.detail || "Não foi possível concluir. Tente novamente.");
  return data;
};

function App() {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [email, setEmail] = useState(localStorage.getItem("email") || "");
  const [error, setError] = useState("");
  const [data, setData] = useState({ couple: null, objectives: [], tasks: [], templates: [], weeks: [] });
  const [invite, setInvite] = useState("");
  const refresh = async () => {
    const couple = await api("couple/", token);
    if (!couple.has_couple) {
      setData({ couple, objectives: [], tasks: [], templates: [], weeks: [] });
      return;
    }
    const [objectives, tasks, templates, weeks] = await Promise.all([
      api("objectives/", token), api("tasks/", token),
      api("activity-templates/", token), api("scores/weekly/", token),
    ]);
    setData({ couple, objectives, tasks, templates, weeks });
  };
  useEffect(() => { if (token) refresh().catch((err) => setError(err.message)); }, [token]);

  const act = async (work) => {
    try { setError(""); await work(); await refresh(); return true; }
    catch (err) { setError(err.message); return false; }
  };
  const auth = async (event, register) => {
    event.preventDefault();
    try {
      const result = await api(`auth/${register ? "register" : "login"}/`, "", "POST", {
        email: event.currentTarget.email.value, password: event.currentTarget.password.value,
      });
      localStorage.setItem("token", result.token);
      localStorage.setItem("email", result.email);
      setEmail(result.email);
      setToken(result.token);
      setError("");
    } catch (err) { setError(err.message); }
  };

  if (!token) return <Auth error={error} onLogin={(e) => auth(e, false)} onRegister={(e) => auth(e, true)} />;
  const signOut = async () => {
    try { await api("auth/logout/", token, "POST"); } catch { /* Token may already be invalid. */ }
    localStorage.removeItem("token"); localStorage.removeItem("email"); setToken("");
  };

  const members = data.couple?.members ?? [];
  const myId = members.find((member) => member.email === email)?.id;
  const ownerOptions = members.map((member) =>
    <option key={member.id} value={member.id}>{member.id === myId ? "Eu" : "Minha parceira"}</option>
  );

  const [currentWeek, ...previousWeeks] = data.weeks.map((week) => (
    <div key={week.week_start}>
      <h3>Semana de {new Date(`${week.week_start}T12:00:00`).toLocaleDateString("pt-BR")}</h3>
      {week.scores.map((score) => (
        <p key={score.email}>{score.email}: {score.points} {score.points === 1 ? "ponto" : "pontos"}</p>
      ))}
    </div>
  ));

  return <main className="shell">
    <header><p className="eyebrow">NÓS DOIS</p><button className="quiet" onClick={signOut}>Sair</button></header>
    <h1>Planos que a gente realiza junto.</h1>
    <p className="intro">Olá, {email}. Um passo de cada vez.</p>
    {error && <p role="alert" className="error">{error}</p>}
    {data.couple === null ? <p role="status">Carregando seus objetivos…</p> : !data.couple.has_couple ? <section className="card"><h2>Comecem o espaço de vocês</h2>
      <button onClick={() => act(async () => setInvite((await api("couple/invite/", token, "POST", {})).code))}>Criar convite</button>
      {invite && <p>Compartilhe este código com sua parceira: <strong>{invite}</strong></p>}
      <form onSubmit={(e) => { e.preventDefault(); act(() => api("couple/join/", token, "POST", { code: e.currentTarget.code.value })); }}>
        <label>Código de convite<input name="code" required /></label><button>Entrar no espaço</button>
      </form>
    </section> : <>
      {invite && <section className="card"><h2>Convide sua parceira</h2><p>Compartilhe este código uma única vez:</p><strong>{invite}</strong></section>}
      <section className="card"><h2>Seus objetivos</h2>
        <form onSubmit={(e) => { e.preventDefault(); const form=e.currentTarget; const name=form.name.value; act(() => api("objectives/", token, "POST", { name })).then((saved) => { if (saved) form.reset(); }); }}>
          <label>Novo objetivo<input name="name" placeholder="Ex.: Aprender inglês" required /></label><button>Criar objetivo</button>
        </form>
        {data.objectives.map((goal) => <article className="goal" key={goal.id}><form className="inline" onSubmit={(e) => { e.preventDefault(); const form=e.currentTarget; act(() => api(`objectives/${goal.id}/`, token, "PATCH", { name: form.name.value })); }}><label>Objetivo<input name="name" defaultValue={goal.name} required /></label><button>Salvar nome</button></form><p>{goal.value} pontos · {goal.is_complete ? "Concluído" : "Em andamento"}</p>
          {goal.tasks.map((task) => <div className="task" key={task.id}><p>{task.name} · {task.value} pontos · {task.status === "complete" ? "Confirmada" : task.status === "pending" ? "Aguardando confirmação" : "Aberta"}</p>
            {task.status === "open" && <><form key={JSON.stringify([task.name, task.value, task.owner_id])} onSubmit={(e) => {
              e.preventDefault();
              const fields = e.currentTarget.elements;
              const changes = {};
              if (fields.name.value !== task.name) changes.name = fields.name.value;
              if (fields.value.valueAsNumber !== task.value) changes.value = fields.value.valueAsNumber;
              if (Number(fields.owner_id.value) !== task.owner_id) changes.owner_id = Number(fields.owner_id.value);
              act(() => api(`tasks/${task.id}/`, token, "PATCH", changes));
            }}>
              <label>Editar tarefa<input name="name" defaultValue={task.name} required /></label>
              <label>Editar pontos<input name="value" type="number" min="0" defaultValue={task.value} required /></label>
              <label>Responsável pela tarefa<select name="owner_id" defaultValue={task.owner_id}>{ownerOptions}</select></label>
              <button className="small">Salvar</button>
            </form>{task.owner_id === myId && <button className="small" onClick={() => act(() => api(`tasks/${task.id}/submit/`, token, "POST", {}))}>Enviar para confirmação</button>}</>}
            {task.status === "pending" && task.owner_id !== myId && <><button className="small" onClick={() => act(() => api(`tasks/${task.id}/confirm/`, token, "POST", {}))}>Confirmar</button><button className="small quiet" onClick={() => act(() => api(`tasks/${task.id}/reject/`, token, "POST", {}))}>Reabrir</button></>}
          </div>)}
          <NewTask templates={data.templates} myId={myId} ownerOptions={ownerOptions}
            onAdd={(task) => act(() => api("tasks/", token, "POST", { objective_id: goal.id, ...task }))} />
        </article>)}
      </section>
      <section className="card"><h2>Atividades que vocês repetem</h2>
        <form onSubmit={(e) => { e.preventDefault(); const form=e.currentTarget; act(() => api("activity-templates/", token, "POST", { name: form.name.value, value: Number(form.value.value) })).then((saved) => { if (saved) form.reset(); }); }}>
          <label>Nome<input name="name" placeholder="Ex.: Sessão de estudos" required /></label><label>Pontos<input name="value" type="number" min="0" defaultValue="1" required /></label><button>Salvar atividade</button>
        </form>
        {data.templates.map((item) => <form className="template" key={item.id} onSubmit={(e) => { e.preventDefault(); const form=e.currentTarget; act(() => api(`activity-templates/${item.id}/`, token, "PATCH", { name: form.name.value, value: Number(form.value.value) })); }}><label>Atividade<input name="name" defaultValue={item.name} required /></label><label>Pontos<input name="value" type="number" min="0" defaultValue={item.value} required /></label><button>Salvar</button></form>)}
      </section>
      <section className="card">
        <h2>Pontos da semana</h2>
        {currentWeek}
        {previousWeeks.length > 0 && <details>
          <summary>Semanas anteriores</summary>
          {previousWeeks}
        </details>}
      </section>
    </>}
  </main>;
}

function NewTask({ templates, myId, ownerOptions, onAdd }) {
  const [templateId, setTemplateId] = useState("");
  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = form.elements;
    const task = templateId
      ? { template_id: Number(templateId) }
      : { name: fields.name.value, value: fields.value.valueAsNumber };
    if (await onAdd({ ...task, owner_id: Number(fields.owner_id.value) })) {
      setTemplateId("");
      form.reset();
    }
  }

  return <form onSubmit={submit}>
    <label>Atividade salva<select value={templateId} onChange={(event) => setTemplateId(event.target.value)}>
      <option value="">Criar tarefa personalizada</option>
      {templates.map((item) => <option value={item.id} key={item.id}>{item.name} · {item.value} pontos</option>)}
    </select></label>
    <label>Responsável<select name="owner_id" defaultValue={myId}>{ownerOptions}</select></label>
    <fieldset disabled={!!templateId} style={{ display: templateId ? "none" : "contents" }}>
      <label>Nova tarefa<input name="name" required /></label>
      <label>Pontos<input name="value" type="number" min="0" defaultValue="1" required /></label>
    </fieldset>
    <button>Adicionar</button>
  </form>;
}

function Auth({ error, onLogin, onRegister }) {
  return <main className="shell auth"><p className="eyebrow">NÓS DOIS</p><h1>Um passo de cada vez.</h1>
    <p className="intro">Objetivos pessoais, apoio mútuo e pequenas conquistas.</p>{error && <p role="alert" className="error">{error}</p>}
    <section className="card"><h2>Entrar</h2><form onSubmit={onLogin}><label>E-mail<input name="email" type="email" required /></label><label>Senha<input name="password" type="password" required /></label><button>Entrar</button></form></section>
    <section className="card"><h2>Criar conta</h2><form onSubmit={onRegister}><label>E-mail<input name="email" type="email" required /></label><label>Senha (mínimo 12 caracteres)<input name="password" type="password" minLength="12" required /></label><button>Criar conta</button></form></section>
  </main>;
}

createRoot(document.getElementById("root")).render(<App />);
