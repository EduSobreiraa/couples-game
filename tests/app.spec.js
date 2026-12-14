import { expect, test } from "@playwright/test";

test("Django serves the built React application", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Um passo de cada vez." })).toBeVisible();
});

async function register(page, email) {
  await page.goto("/");
  await page.getByRole("button", { name: "Criar conta" }).click();
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill("Uma-senha-forte-123");
  await page.getByRole("button", { name: "Cadastrar" }).click();
  await page.getByRole("heading", { name: "Comecem o espaço de vocês" }).waitFor();
}

async function pairedPartners(browser) {
  const suffix = `${Date.now()}@example.com`;
  const first = await browser.newPage({ viewport: { width: 375, height: 812 } });
  const second = await browser.newPage();
  await register(first, `ana-${suffix}`);
  await button(first, "Vou criar o espaço").click();
  await first.getByRole("button", { name: "Criar convite" }).click();
  const code = await first.locator("code").innerText();
  await register(second, `bia-${suffix}`);
  await button(second, "Tenho um código").click();
  await second.getByLabel("Código de convite").fill(code);
  await second.getByRole("button", { name: "Entrar no espaço" }).click();
  await second.getByRole("heading", { name: "Nossa semana" }).waitFor();
  await first.reload();
  return { first, second, suffix };
}

const button = (page, name) => page.getByRole("button", { name, exact: true });
const navigate = (page, name) => page.getByRole("link", { name, exact: true }).click();

async function newGoal(page, name, art) {
  await navigate(page, "Objetivos");
  await button(page, "Novo objetivo").click();
  await page.getByLabel("Nome do objetivo").fill(name);
  await page.getByRole("radio", { name: art }).check();
  await button(page, "Criar objetivo").click();
  await page.getByRole("heading", { name }).waitFor();
}

test("partners edit, reopen and confirm an illustrated task on phone and desktop", async ({ browser }) => {
  const { first, second } = await pairedPartners(browser);
  await newGoal(first, "Treinar", "Halteres");
  await second.reload();
  await navigate(second, "Objetivos");
  await second.getByRole("link", { name: /Treinar/ }).click();
  await expect(second.getByRole("img", { name: "Halteres" })).toBeVisible();
  await button(second, "Adicionar tarefa").click();
  await second.getByLabel("Nome da tarefa").fill("Caminhada");
  await second.getByLabel("Pontos", { exact: true }).fill("5");
  await second.getByRole("radio", { name: "Ele correndo" }).check();
  await button(second, "Adicionar").click();
  await expect(second.getByText("Caminhada")).toBeVisible();
  await first.reload();
  await button(first, "Editar objetivo").click();
  await first.getByRole("radio", { name: "Tênis" }).check();
  await button(second, "Editar objetivo").click();
  await second.getByLabel("Nome do objetivo").fill("Exercícios");
  await button(second, "Salvar objetivo").click();
  await expect(second.getByRole("heading", { name: "Exercícios" })).toBeVisible();
  await button(first, "Salvar objetivo").click();
  await expect(first.getByRole("heading", { name: "Exercícios" })).toBeVisible();
  await expect(first.getByRole("img", { name: "Tênis" })).toBeVisible();
  await button(first, "Editar tarefa").click();
  await first.getByLabel("Nome da tarefa").fill("Corrida");
  await button(second, "Editar tarefa").click();
  await second.getByLabel("Responsável").selectOption({ index: 1 });
  await second.getByLabel("Pontos", { exact: true }).fill("8");
  await button(second, "Salvar tarefa").click();
  await expect(second.locator(".task")).toContainText("8 pts");
  await button(first, "Salvar tarefa").click();
  await expect(first.locator(".task")).toContainText("8 pts");
  await first.reload();
  await expect(first.getByRole("heading", { name: "Exercícios" })).toBeVisible();
  await expect(first.getByRole("img", { name: "Ele correndo" })).toBeVisible();
  await button(first, "Enviar para confirmação").click();
  await expect(first.getByText("Aguardando confirmação")).toBeVisible();
  await expect(button(first, "Editar tarefa")).toHaveCount(0);
  await navigate(second, "Início");
  await button(second, "Reabrir").click();
  await expect(second.getByText("Tudo em dia!")).toBeVisible();
  await first.reload();
  await button(first, "Editar tarefa").click();
  await first.getByLabel("Pontos", { exact: true }).fill("6");
  await button(first, "Salvar tarefa").click();
  await expect(first.locator(".task")).toContainText("6 pts");
  await button(first, "Enviar para confirmação").click();
  await expect(first.getByText("Aguardando confirmação")).toBeVisible();
  await second.reload();
  await expect(second.locator(".scores b")).toHaveText(["0 pts", "0 pts"]);
  await button(second, "Confirmar").click();
  await expect(second.locator(".scores")).toContainText("6 pts");
  await first.reload();
  await expect(first.locator(".task")).toContainText("Confirmada");
  await expect(first.getByText("Concluído")).toBeVisible();
  await navigate(first, "Placar");
  await expect(first.locator(".scores").first()).toContainText("6 pts");
  await expect(first.locator(".score").first()).toContainText("Eu");
  await expect(first.locator(".score").last()).toContainText("0 pts");
  expect(await first.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  await first.close();
  await second.close();
});

test("partners can read scores older than four weeks", async ({ browser }) => {
  const { first, second, suffix } = await pairedPartners(browser);
  const emails = [`ana-${suffix}`, `bia-${suffix}`];
  const weeks = ["2026-12-07", "2026-11-30", "2026-11-23", "2026-11-16", "2026-11-09"];
  await first.route("**/api/scores/weekly/", route => route.fulfill({
    json: weeks.map((week_start, index) => ({
      week_start, scores: emails.map((email, i) => ({ email, points: i ? 8 - index : index })),
    })),
  }));
  await navigate(first, "Placar");
  await expect(first.locator(".scores")).toContainText("8 pts");
  await expect(first.getByText(/07 a 13 dez/)).toBeVisible();
  await expect(first.getByRole("row", { name: /09 a 15 nov/ }).getByRole("cell")).toHaveText(["4", "4"]);
  await first.close();
  await second.close();
});

test("partners recover from accidentally creating two empty spaces", async ({ browser }) => {
  const first = await browser.newPage();
  const second = await browser.newPage();
  const suffix = Date.now();
  await register(first, `ana-${suffix}@example.com`);
  await button(first, "Vou criar o espaço").click();
  await button(first, "Criar convite").click();
  const code = await first.locator("code").innerText();
  await register(second, `bia-${suffix}@example.com`);
  await button(second, "Vou criar o espaço").click();
  await button(second, "Criar convite").click();
  await button(second, "Minha conta").click();
  await button(second, "Sair").click();
  await second.getByLabel("E-mail").fill(`bia-${suffix}@example.com`);
  await second.getByLabel("Senha").fill("Uma-senha-forte-123");
  await button(second, "Entrar").click();
  await button(second, "Minha conta").click();
  await button(second, "Entrar com código de convite").click();
  await second.getByLabel("Código de convite").fill(code);
  await button(second, "Entrar no espaço").click();
  await expect(second.getByRole("heading", { name: "Nossa semana" })).toBeVisible();
  await navigate(first, "Objetivos");
  await newGoal(first, "Estudar juntos", "Livros");
  await second.reload();
  await navigate(second, "Objetivos");
  await expect(second.getByRole("link", { name: /Estudar juntos/ })).toBeVisible();
  await first.close();
  await second.close();
});

test("partners reuse an activity without changing existing tasks", async ({ browser }) => {
  const { first, second } = await pairedPartners(browser);
  await navigate(first, "Objetivos");
  await button(first, "Nova atividade").click();
  await first.getByLabel("Nome da atividade").fill("Livro");
  await first.getByLabel("Pontos", { exact: true }).fill("5");
  await button(first, "Salvar atividade").click();
  await expect(first.getByText("Livro", {exact:true})).toBeVisible();
  await newGoal(first, "Ler", "Ela lendo");
  await button(first, "Adicionar tarefa").click();
  await first.getByLabel("Atividade salva").selectOption({ label: "Livro · 5 pts" });
  await expect(first.getByLabel("Nome da tarefa")).toBeHidden();
  await button(first, "Adicionar").click();
  await expect(first.locator(".task")).toContainText("Livro5 pts");

  await navigate(second, "Objetivos");
  await button(second, "Editar atividade").click();
  await second.getByLabel("Nome da atividade").fill("Capítulo");
  await second.getByLabel("Pontos", {exact:true}).fill("9");
  await button(second, "Salvar atividade").click();
  await expect(second.getByText("Capítulo")).toBeVisible();
  await second.getByRole("link", { name: /Ler/ }).click();
  await button(second, "Adicionar tarefa").click();
  await second.getByLabel("Atividade salva").selectOption({ label: "Capítulo · 9 pts" });
  await button(second, "Adicionar").click();
  await expect(second.getByText(/2 tarefas · 14 pts/)).toBeVisible();
  await first.reload();
  await expect(first.locator(".task")).toContainText(["Livro5 pts", "Capítulo9 pts"]);
  await first.close();
  await second.close();
});

test("keyboard users can close the picker, sign out and return to their space", async ({ page }) => {
  await page.route("**/*.webp", route => route.abort());
  const email = `edu-${Date.now()}@example.com`;
  await register(page, email);
  await button(page, "Vou criar o espaço").click();
  await button(page, "Criar convite").click();
  await navigate(page, "Objetivos");
  await button(page, "Novo objetivo").click();
  await expect(page.getByText("Ele treinando", { exact: true })).toBeVisible();
  await page.getByRole("radio", { name: "Livros" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "Halteres" })).toBeChecked();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await button(page, "Minha conta").click();
  await button(page, "Sair").click();
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill("Uma-senha-forte-123");
  await button(page, "Entrar").click();
  await expect(page.getByRole("heading", { name: "Nossa semana" })).toBeVisible();
});
