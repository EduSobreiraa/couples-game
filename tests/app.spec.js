import { expect, test } from "@playwright/test";

test("Django serves the built React application", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Um passo de cada vez." })).toBeVisible();
});

test("partners share and confirm a task", async ({ browser }) => {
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
  await refreshedGoal.getByRole("button", { name: "Enviar para confirmação" }).click();
  await refreshedGoal.getByText("Aguardando confirmação").waitFor();

  await first.reload();
  const firstGoal = first.locator(".goal").first();
  await firstGoal.getByRole("button", { name: "Confirmar" }).click();
  await expect(firstGoal.getByText("Caminhada · 5 pontos · Confirmada")).toBeVisible();
  await expect(first.getByText("5 pontos").last()).toBeVisible();

  await firstContext.close();
  await secondContext.close();
});
