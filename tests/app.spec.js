import { expect, test } from "@playwright/test";

test("Django serves the built React application", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Um passo de cada vez." })).toBeVisible();
});

async function pairedPartners(browser) {
  const suffix = `${Date.now()}@example.com`;
  const firstContext = await browser.newContext();
  const secondContext = await browser.newContext();
  const first = await firstContext.newPage();
  const second = await secondContext.newPage();

  await first.goto("/");
  await first.getByLabel("E-mail").nth(1).fill(`ana-${suffix}`);
  await first.getByLabel("Senha").nth(1).fill("Uma-senha-forte-123");
  await first.getByRole("button", { name: "Criar conta" }).click();
  await first.getByRole("heading", { name: "Comecem o espaço de vocês" }).waitFor();
  await first.getByRole("button", { name: "Criar convite" }).click();
  await first.getByRole("heading", { name: "Convide sua parceira" }).waitFor();
  const code = await first.locator(".card strong").last().innerText();

  await second.goto("/");
  await second.getByLabel("E-mail").nth(1).fill(`bia-${suffix}`);
  await second.getByLabel("Senha").nth(1).fill("Outra-senha-forte-123");
  await second.getByRole("button", { name: "Criar conta" }).click();
  await second.getByLabel("Código de convite").fill(code);
  await second.getByRole("button", { name: "Entrar no espaço" }).click();

  await second.getByRole("heading", { name: "Seus objetivos" }).waitFor();
  return { first, second, suffix };
}

test("partners share and confirm a task", async ({ browser }) => {
  const { first, second, suffix } = await pairedPartners(browser);
  await first.getByPlaceholder("Ex.: Aprender inglês").fill("Criar rotina de exercícios");
  await first.getByRole("button", { name: "Criar objetivo" }).click();
  await first.getByRole("textbox", { name: "Objetivo" }).waitFor();
  await second.reload();
  const refreshedGoal = second.locator(".goal").first();
  await expect(refreshedGoal).toBeVisible();
  await refreshedGoal.getByLabel("Responsável").selectOption({ label: "Eu" });
  await refreshedGoal.getByLabel("Nova tarefa").fill("Caminhada");
  await refreshedGoal.getByLabel("Pontos").fill("5");
  await refreshedGoal.getByRole("button", { name: "Adicionar" }).click();
  await refreshedGoal.getByText("Caminhada · 5 pontos · Aberta").waitFor();
  await first.reload();
  const firstGoal = first.locator(".goal").first();
  await firstGoal.getByLabel("Editar tarefa").fill("Corrida");
  await refreshedGoal.getByLabel("Objetivo", { exact: true }).fill("Exercícios");
  await refreshedGoal.getByRole("button", { name: "Salvar nome" }).click();
  await expect(refreshedGoal.getByLabel("Responsável pela tarefa")).toBeVisible();
  await refreshedGoal.getByLabel("Responsável pela tarefa").selectOption({ label: "Minha parceira" });
  await refreshedGoal.getByLabel("Editar pontos").fill("8");
  await refreshedGoal.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(refreshedGoal.getByText("8 pontos · Em andamento")).toBeVisible();

  await firstGoal.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(firstGoal.getByText("Corrida · 8 pontos · Aberta")).toBeVisible();
  await first.reload();
  await expect(firstGoal.getByLabel("Objetivo", { exact: true })).toHaveValue("Exercícios");
  await expect(firstGoal.locator(".task option:checked")).toHaveText("Eu");
  await firstGoal.getByRole("button", { name: "Enviar para confirmação" }).click();
  await firstGoal.getByText("Aguardando confirmação").waitFor();
  await expect(firstGoal.getByLabel("Editar pontos")).toHaveCount(0);
  await expect(first.getByText(`ana-${suffix}: 0 pontos`, { exact: true })).toBeVisible();

  await second.reload();
  await refreshedGoal.getByRole("button", { name: "Reabrir" }).click();
  await expect(refreshedGoal.getByText("Corrida · 8 pontos · Aberta")).toBeVisible();
  await first.reload();
  await firstGoal.getByLabel("Editar pontos").fill("6");
  await firstGoal.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(firstGoal.getByText("Corrida · 6 pontos · Aberta")).toBeVisible();
  await firstGoal.getByRole("button", { name: "Enviar para confirmação" }).click();
  await firstGoal.getByText("Aguardando confirmação").waitFor();

  await second.reload();
  await refreshedGoal.getByRole("button", { name: "Confirmar" }).click();
  await expect(refreshedGoal.getByText("Corrida · 6 pontos · Confirmada")).toBeVisible();
  await expect(second.getByText(`bia-${suffix}: 0 pontos`, { exact: true })).toBeVisible();
  await first.reload();
  await expect(firstGoal.getByText("6 pontos · Concluído")).toBeVisible();
  await expect(first.getByText(`ana-${suffix}: 6 pontos`, { exact: true })).toBeVisible();

  await first.context().close();
  await second.context().close();
});

test("partners can read scores older than four weeks", async ({ page }) => {
  const email = `ana-${Date.now()}@example.com`;
  const weeks = ["2026-12-07", "2026-11-30", "2026-11-23", "2026-11-16", "2026-11-09"];
  await page.route("**/api/scores/weekly/", (route) => route.fulfill({
    json: weeks.map((week_start, index) => ({
      week_start,
      scores: [{ email, points: index }, { email: "bia@example.com", points: 8 - index }],
    })),
  }));
  await page.goto("/");
  await page.getByLabel("E-mail").nth(1).fill(email);
  await page.getByLabel("Senha").nth(1).fill("Uma-senha-forte-123");
  await page.getByRole("button", { name: "Criar conta" }).click();
  await page.getByRole("button", { name: "Criar convite" }).click();
  await expect(page.getByText("Semana de 07/12/2026")).toBeVisible();
  await expect(page.getByText(`${email}: 0 pontos`)).toBeVisible();
  await expect(page.getByText("bia@example.com: 8 pontos")).toBeVisible();
  await page.getByText("Semanas anteriores").click();
  await expect(page.getByText("Semana de 09/11/2026")).toBeVisible();
  await expect(page.getByText(`${email}: 4 pontos`)).toBeVisible();
});

test("partners reuse an activity without changing existing tasks", async ({ browser }) => {
  const { first, second } = await pairedPartners(browser);
  await first.getByLabel("Novo objetivo").fill("Ler");
  await first.getByRole("button", { name: "Criar objetivo" }).click();
  await first.getByLabel("Atividade salva").waitFor();
  const activities = first.locator("section").filter({ hasText: "Atividades que vocês repetem" });
  await activities.getByLabel("Nome").fill("Livro");
  await activities.getByLabel("Pontos").fill("5");
  await activities.getByRole("button", { name: "Salvar atividade" }).click();
  await first.getByLabel("Atividade salva").selectOption({ label: "Livro · 5 pontos" });
  await expect(first.getByLabel("Nova tarefa")).toBeHidden();
  await first.getByRole("button", { name: "Adicionar" }).click();
  await expect(first.getByText("Livro · 5 pontos · Aberta")).toBeVisible();
  await expect(first.getByLabel("Nova tarefa")).toBeVisible();

  await second.reload();
  const template = second.locator(".template");
  await template.getByLabel("Atividade").fill("Capítulo");
  await template.getByLabel("Pontos").fill("9");
  await template.getByRole("button", { name: "Salvar" }).click();
  await second.getByLabel("Atividade salva").selectOption({ label: "Capítulo · 9 pontos" });
  await second.getByRole("button", { name: "Adicionar" }).click();
  await expect(second.getByText("14 pontos · Em andamento")).toBeVisible();
  await first.reload();
  await expect(first.getByText("Livro · 5 pontos · Aberta")).toBeVisible();
  await expect(first.getByText("Capítulo · 9 pontos · Aberta")).toBeVisible();
  await first.context().close();
  await second.context().close();
});
