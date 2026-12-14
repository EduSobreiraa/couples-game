import React from "react";
import { Art, Banner } from "./Art";

export function SectionTitle({ children }) {
  return <h2 className="divider"><span>{children}</span></h2>;
}

export function Scores({ week, members }) {
  return <div className="scores">
    {members.map(m => <div key={m.id} className="score panel" title={m.email}>
      <Art id={m.avatar} /><strong>{m.label}</strong>
      <b>{points(week, m)} pts</b>
    </div>)}
    {members.length === 1 && <div className="score panel"><Art id="mail" /><strong>Convite pendente</strong></div>}
  </div>;
}

function points(week, member) {
  return week.scores.find(s => s.email === member.email)?.points ?? 0;
}

function dates(start) {
  const a = new Date(start + "T12:00:00Z");
  const b = new Date(a);
  b.setUTCDate(a.getUTCDate() + 6);
  const format = d => d.toLocaleDateString("pt-BR", { day:"2-digit", month:"short", timeZone:"UTC" }).replace(" de ", " ").replace(".", "");
  return (a.getUTCMonth() === b.getUTCMonth() ? format(a).slice(0,2) : format(a)) + " a " + format(b);
}

export function Scoreboard({ weeks, members }) {
  const [current, ...history] = weeks;
  return <div className="spread board">
    <section>
      <Banner scoreboard />
      <SectionTitle>Esta semana</SectionTitle>
      <Scores week={current} members={members} />
      <p className="hint">{dates(current.week_start)} · Reinicia na segunda à meia-noite</p>
    </section>
    <section>
      <SectionTitle>Semanas anteriores</SectionTitle>
      {history.length ? <div className="panel archive"><table aria-label="Semanas anteriores">
        <thead><tr><th>Semana</th>{members.map(m => <th key={m.id}>{m.label}</th>)}</tr></thead>
        <tbody>{history.map(w => <tr key={w.week_start}>
          <th scope="row">{dates(w.week_start)} <small>{w.week_start.slice(0,4)}</small></th>
          {members.map(m => <td key={m.id}>{points(w, m)}</td>)}
        </tr>)}</tbody>
      </table></div> : <p className="panel empty"><Art id="cup" />Quando a semana terminar, o placar de vocês ficará aqui.</p>}
    </section>
  </div>;
}

function Progress({ goal }) {
  const total = goal.tasks.length;
  const done = goal.tasks.filter(t => t.status === "complete").length;
  return <>
    <div className="progress-label">{done} de {total} {total === 1 ? "tarefa" : "tarefas"} · {goal.value} pts
      {goal.is_complete && <strong>Concluído</strong>}
    </div>
    <progress value={done} max={total || 1} aria-label={"Progresso de " + goal.name} />
  </>;
}

function Goals({ goals }) {
  return <div className="stack">
    {goals.map(g => <a className="goal panel" key={g.id} href={"#objetivos/" + g.id}>
      <Art id={g.art || "target"} />
      <div><h3>{g.name}</h3><Progress goal={g} /></div><span aria-hidden="true">›</span>
    </a>)}
  </div>;
}

function Task({ task, goal, members, act, edit, busy, review = false }) {
  const own = task.owner_id === members[0].id;
  const owner = members.find(m => m.id === task.owner_id);
  const send = action => act("tasks/" + task.id + "/" + action + "/");
  return <div className={"task panel" + (review ? " review" : "")}>
    <Art id={task.art || goal.art || "target"} />
    <div className="description">
      <h3>{task.name}</h3>
      <span className="points">{review && "+"}{task.value} pts</span>
      <small>{owner?.label}{review ? " · " + goal.name : own && task.status === "open" && " · Aberta"}</small>
    </div>
    <div className="actions">
      {task.status === "complete" ? <strong className="done">✓ Confirmada</strong>
        : task.status === "pending" ? own ? <strong>Aguardando confirmação</strong> : <>
          <button disabled={busy} onClick={() => send("confirm")}>Confirmar</button>
          <button disabled={busy} className="secondary" onClick={() => send("reject")}>Reabrir</button>
        </> : <>
          {own ? <button disabled={busy} onClick={() => send("submit")}>Enviar para confirmação</button> : <strong>Aberta</strong>}
          <button className="link" onClick={() => edit({kind:"tarefa", item:task, goal})}>Editar tarefa</button>
        </>}
    </div>
  </div>;
}

export function Home({ invite, goals, week, members, ...controls }) {
  const pending = goals.flatMap(goal => goal.tasks
    .filter(t => t.status === "pending" && t.owner_id !== members[0].id)
    .map(task => <Task key={task.id} review task={task} goal={goal} members={members} {...controls} />));
  return <div className="spread home">
    <section>
      <Banner />
      <SectionTitle>Nossa semana</SectionTitle>
      <Scores week={week} members={members} />
    </section>
    <section>
      {members.length === 1 && invite && <div className="panel invite">
        <h2>Convide sua parceira</h2><p>Compartilhe este código de uso único.</p><code>{invite}</code>
      </div>}
      <SectionTitle>Para confirmar</SectionTitle>
      <div className="stack">{pending.length ? pending :
        <div className="panel empty"><Art id="mail" /><div><h3>Tudo em dia!</h3>Nenhuma tarefa para confirmar.</div></div>}
      </div>
      <div className={pending.length ? "shortcuts" : undefined}>
        <SectionTitle>Objetivos</SectionTitle>
        <Goals goals={goals.filter(g => !g.is_complete).slice(0, 2)} />
        <a className="button full" href="#objetivos">{goals.length ? "Ver objetivos" : "Criar primeiro objetivo"}</a>
      </div>
    </section>
  </div>;
}

export function Objectives({ goals, templates, edit }) {
  return <div className="spread objectives">
    <section>
      <h1>Objetivos</h1>
      <Goals goals={goals} />
      {!goals.length && <div className="empty panel"><Art id="read-b" />O que você quer alcançar?</div>}
      <button className="full add" onClick={() => edit({kind:"objetivo"})}>Novo objetivo</button>
    </section>
    <section>
      <SectionTitle>Atividades salvas</SectionTitle>
      <p className="hint">Use a mesma atividade em várias tarefas.</p>
      <div className="stack">{templates.map(t => <div className="panel row" key={t.id}>
        <strong>{t.name}</strong><span className="points">{t.value} pts</span>
        <button className="link" onClick={() => edit({kind:"atividade", item:t})}>Editar atividade</button>
      </div>)}</div>
      <button className="full secondary add" onClick={() => edit({kind:"atividade"})}>Nova atividade</button>
    </section>
  </div>;
}

export function Objective({ goal, edit, ...props }) {
  const art = goal.art || "target";
  return <div className="spread detail">
    <section>
      <div className="title"><a aria-label="Voltar aos objetivos" href="#objetivos" className="icon">←</a><h1>Objetivos</h1></div>
      {["books","gym","shoe"].includes(art) ?
        <div role="img" aria-label={{books:"Livros", gym:"Halteres", shoe:"Tênis"}[art]} className={"still " + art} /> :
        <Art id={art} />}
      <h2>{goal.name}</h2>
      <Progress goal={goal} />
      <button className="link" onClick={() => edit({kind:"objetivo", item:goal})}>Editar objetivo</button>
    </section>
    <section>
      <div className="stack">{goal.tasks.map(t => <Task key={t.id} task={t} goal={goal} edit={edit} {...props} />)}</div>
      <button className="full add outline" onClick={() => edit({kind:"tarefa", goal})}>Adicionar tarefa</button>
    </section>
  </div>;
}
