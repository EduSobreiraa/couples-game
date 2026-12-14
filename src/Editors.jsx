import React, { useEffect, useRef, useState } from "react";
import { IllustrationPicker } from "./Art";

export function Dialog({ title, close, children, error }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} aria-labelledby="dialog-title" onCancel={close}>
    <div className="row"><h2 id="dialog-title">{title}</h2>
      <button className="icon" aria-label="Fechar" onClick={close}>×</button>
    </div>
    {children}
    {error && <p role="alert">{error}</p>}
  </dialog>;
}

export function Editor({ editor, members, templates, save, busy }) {
  const { kind, item, goal } = editor;
  const objective = kind === "objetivo";
  const task = kind === "tarefa";
  const [saved, setSaved] = useState("");
  const art = item?.art || (objective ? "target" : "");
  function submit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    if (!saved) delete values.template_id;
    for (const key of ["owner_id", "template_id", "value"]) {
      if (key in values) values[key] = Number(values[key]);
    }
    if (item) {
      for (const key of Object.keys(values)) {
        if (values[key] === item[key] && !objective) delete values[key];
      }
      if (objective && values.art === art) delete values.art;
    }
    if (goal) values.objective_id = goal.id;
    save(values);
  }

  return <form onSubmit={submit}>
    {task && !item && templates.length > 0 && <label>Atividade salva
      <select name="template_id" value={saved} onChange={e => setSaved(e.target.value)}>
        <option value="">Criar tarefa personalizada</option>
        {templates.map(t => <option key={t.id} value={t.id}>{t.name} · {t.value} pts</option>)}
      </select>
    </label>}
    <div className="fields">
      {!saved && <label>Nome {objective ? "do objetivo" : "da " + kind}
        <input name="name" required maxLength={160} defaultValue={item?.name}
          placeholder={objective ? "Ex.: Aprender inglês" : "Ex.: Ler 10 páginas"} />
      </label>}
      {!saved && !objective && <label>Pontos<input name="value" type="number" required min="0" max="2147483647" defaultValue={item?.value ?? 5} /></label>}
    </div>
    {task && <label>Responsável
      <select name="owner_id" defaultValue={item?.owner_id ?? members[0].id}>
        {members.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
      </select>
    </label>}
    {(task || objective) && <IllustrationPicker initial={art} inherited={goal && (goal.art || "target")} />}
    <button disabled={busy}>{item ? "Salvar " + kind : objective ? "Criar objetivo" : task ? "Adicionar" : "Salvar atividade"}</button>
  </form>;
}
