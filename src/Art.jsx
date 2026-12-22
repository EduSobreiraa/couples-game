import React, { useState } from "react";
import objects from "./art/icons.webp";
import characters from "./art/people.webp";
import home from "./art/home.webp";
import night from "./art/night.webp";
import score from "./art/score.webp";

const icons = ["heart", "house", "target", "cup", "star", "mail", "notes", "flag",
  "gym", "books", "shoe", "plant", "guitar", "game", "paint", "pig"];
const people = ["a", "read-a", "run-a", "lift-a", "b", "read-b", "run-b", "lift-b"];
const choices = {
  books: "Livros", gym: "Halteres", shoe: "Tênis", target: "Alvo", plant: "Planta",
  guitar: "Violão", game: "Jogos", paint: "Pintura", pig: "Economia",
  "read-a": "Ele lendo", "run-a": "Ele correndo", "lift-a": "Ele treinando",
  "read-b": "Ela lendo", "run-b": "Ela correndo", "lift-b": "Ela treinando",
};

export function Art({ id, decorative = false }) {
  const person = people.includes(id);
  const index = (person ? people : icons).indexOf(id);
  const label = !decorative && choices[id];
  return <span className={person ? "art person" : "art"} role={label ? "img" : undefined}
    aria-label={label || undefined} aria-hidden={!label}
    style={{backgroundPosition: `${index % 4 * 100 / 3}% ${Math.floor(index / 4) * (person ? 100 : 100 / 3)}%`}} />;
}

export function GoalArt({ id }) {
  if (["books", "gym", "shoe"].includes(id)) {
    return <div role="img" aria-label={choices[id]} className={"still " + id} />;
  }
  return <Art id={id} />;
}

export function IllustrationPicker({ initial, inherited }) {
  const [selected, select] = useState(initial);
  const [textOnly, setTextOnly] = useState(false);
  const options = Object.entries(choices);
  if (inherited) options.unshift(["", "Usar a do objetivo"]);
  return <fieldset className="picker">
    <legend>Ilustração</legend>
    {[objects, characters].map(src => <img key={src} hidden alt="" src={src} onError={() => setTextOnly(true)} />)}
    <div className={textOnly ? "text-only" : ""}>{options.map(([id, label]) =>
      <label key={id} title={label}>
        <input type="radio" name="art" value={id} aria-label={label}
          checked={selected === id} onChange={() => select(id)} />
        {textOnly ? <span>{label}</span> : <Art id={id || inherited} decorative />}
      </label>
    )}</div>
    <small>{choices[selected] || "Usar a do objetivo"}</small>
  </fieldset>;
}

export function Banner({ scoreboard = false }) {
  return <div className="banner">
    <h1>{scoreboard ? "Placar" : "Nós dois"}</h1>
    {!scoreboard && <div className="heart"><Art id="heart" /></div>}
    <div className="scene" aria-hidden="true">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcSet={night} />
        <img alt="" src={scoreboard ? score : home} />
      </picture>
      <i className="fire" />
      <i className="fly" /><i className="fly" /><i className="fly" />
    </div>
  </div>;
}
