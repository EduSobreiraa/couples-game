import "@fontsource/patua-one/latin.css";
import "@fontsource-variable/nunito";
import { Art, Banner } from "./Art";
import { Dialog, Editor } from "./Editors";
import { Home, Objective, Objectives, Scoreboard } from "./Game";
import React, { useEffect, useRef, useState } from "react";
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
  const [register, setRegister] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function auth(event) {
    event.preventDefault();
    setBusy(true);
    try {
      const credentials = Object.fromEntries(new FormData(event.currentTarget));
      const result = await api(register ? "auth/register/" : "auth/login/", "", "POST", credentials);
      localStorage.setItem("token", result.token);
      localStorage.setItem("email", result.email);
      setToken(result.token);
      setRegister(false);
      setError("");
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function signOut() {
    try { await api("auth/logout/", token, "POST"); } catch { /* Token may already be invalid. */ }
    localStorage.removeItem("token");
    localStorage.removeItem("email");
    history.replaceState(null, "", location.pathname);
    setToken(null);
  }

  if (token) return <Space token={token} email={localStorage.getItem("email")} signOut={signOut} />;
  return <main className="shell auth spread">
    <Banner />
    <section>
      <h2>Um passo de cada vez.</h2>
      <p>Objetivos pessoais, apoio mútuo e pequenas conquistas.</p>
      <form onSubmit={auth}>
        <label>E-mail<input name="email" type="email" autoComplete="email" required /></label>
        <label>Senha {register && "(mínimo de 12 caracteres)"}
          <input name="password" type="password" autoComplete={register ? "new-password" : "current-password"} required />
        </label>
        {error && <p role="alert">{error}</p>}
        <button disabled={busy}>{register ? "Cadastrar" : "Entrar"}</button>
        <button type="button" className="secondary" onClick={() => { setRegister(!register); setError(""); }}>
          {register ? "Já tenho conta" : "Criar conta"}
        </button>
      </form>
    </section>
  </main>;
}

const routes = [["inicio", "Início", "house"], ["objetivos", "Objetivos", "notes"], ["placar", "Placar", "cup"]];
const paths = { objetivo:"objectives", tarefa:"tasks", atividade:"activity-templates" };

function Space({ token, email, signOut }) {
  const [data, setData] = useState(null);
  const [invite, setInvite] = useState("");
  const [setup, setSetup] = useState("choose");
  const [editor, edit] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [hash, setHash] = useState(location.hash);
  const revision = useRef(0);
  const [route, id] = hash.slice(1).split("/");
  const page = routes.some(([key]) => key === route) ? route : "inicio";

  async function refresh() {
    const version = ++revision.current;
    const couple = await api("couple/", token);
    if (version !== revision.current) return;
    if (!couple.has_couple) return setData({ couple });
    const [goals, templates, weeks] = await Promise.all([
      api("objectives/", token), api("activity-templates/", token), api("scores/weekly/", token),
    ]);
    if (version === revision.current) setData({ couple, goals, templates, weeks });
  }

  useEffect(() => {
    function navigate() {
      setHash(location.hash);
      edit(null);
      setError("");
      window.scrollTo(0, 0);
      refresh().catch(err => setError(err.message));
    }
    navigate();
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);

  async function act(path, body = {}, method = "POST") {
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      const result = await api(path, token, method, body);
      if (path === "couple/invite/") setInvite(result.code);
      edit(null);
      if (path === "objectives/" && method === "POST") location.hash = "objetivos/" + result.id;
      else await refresh();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  const { couple, goals, weeks, templates } = data || {};
  const members = (couple?.members || []).slice().sort((a,b) => a.id - b.id).map((member, i) => ({
    ...member, avatar: i ? "b" : "a",
    label: member.email === email ? "Eu" : member.email.split("@")[0],
  })).sort((a,b) => Number(b.email === email) - Number(a.email === email));
  const goal = goals?.find(g => String(g.id) === id);
  const controls = { act, members, busy, edit };
  function save(values) {
    const { kind, item } = editor;
    if (item && !Object.keys(values).length) return edit(null);
    act(paths[kind] + "/" + (item ? item.id + "/" : ""), values, item ? "PATCH" : "POST");
  }

  return <main className="shell">
    <button className="account secondary" aria-label="Minha conta" onClick={() => edit({kind:"conta"})}>
      <Art id={members[0]?.avatar || "heart"} />Conta
    </button>
    {error && !editor && <p role="alert">{error}</p>}
    {!data ? !error && <p role="status">Carregando seus objetivos…</p> : !couple.has_couple ?
      <div className="auth spread">
        <Banner />
        <section>
          <h2>Comecem o espaço de vocês</h2>
          <p>Escolham uma pessoa para criar o espaço. Ela compartilha o código de uso único com a outra, que entra usando esse código.</p>
          {setup === "choose" && <>
            <button className="full" onClick={() => setSetup("create")}>Vou criar o espaço</button>
            <button className="full secondary" onClick={() => setSetup("join")}>Tenho um código</button>
          </>}
          {setup === "create" && <>
            <p>Confirme que você será a única pessoa a criar o espaço e enviar o convite.</p>
            <button className="full" disabled={busy} onClick={() => act("couple/invite/")}>Criar convite</button>
            <button className="full secondary" onClick={() => setSetup("choose")}>Voltar e entrar com um código</button>
          </>}
          {setup === "join" && <>
            <form onSubmit={e => { e.preventDefault(); act("couple/join/", {code:e.currentTarget.code.value.trim()}); }}>
              <label>Código de convite<input name="code" required /></label>
              <button disabled={busy}>Entrar no espaço</button>
            </form>
            <button className="full secondary" onClick={() => setSetup("choose")}>Voltar</button>
          </>}
        </section>
      </div> : <>
        <nav aria-label="Navegação principal">{routes.map(([key, label, icon]) =>
          <a key={key} aria-current={page === key ? "page" : undefined} href={"#" + key}>
            <Art id={icon} decorative /><span>{label}</span>
          </a>)}</nav>
        {page === "placar" ? <Scoreboard weeks={weeks} members={members} />
          : page === "objetivos" ? goal ? <Objective goal={goal} {...controls} />
            : <Objectives goals={goals} templates={templates} edit={edit} />
          : <Home goals={goals} week={weeks[0]} invite={invite} {...controls} />}
      </>}
    {editor && <Dialog title={editor.kind === "conta" ? "Minha conta" :
      (editor.item ? "Editar " : editor.kind === "objetivo" ? "Novo " : "Nova ") + editor.kind}
      error={error} close={() => { edit(null); setError(""); }}>
      {editor.kind === "conta" ? <><p>{email}</p>
        <button className="full secondary" onClick={() => edit({kind:"recovery"})}>Entrar com código de convite</button>
        <button className="full" onClick={signOut}>Sair</button></> :
        editor.kind === "recovery" ? <>
          <p>Você só pode trocar de espaço se o atual estiver vazio e tiver apenas você.</p>
          <form onSubmit={e => { e.preventDefault(); act("couple/join/", {code:e.currentTarget.code.value.trim()}); }}>
            <label>Código de convite<input name="code" required /></label>
            <button disabled={busy}>Entrar no espaço</button>
          </form>
        </> :
        <Editor editor={editor} members={members} templates={templates} busy={busy} save={save} />}
    </Dialog>}
  </main>;
}

createRoot(document.getElementById("root")).render(<App />);
