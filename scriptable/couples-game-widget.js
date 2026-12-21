// shortcut: keep the deployed host in one constant; change it if the EC2 public IP changes.
const BASE_URL = "https://18-231-58-118.sslip.io";
const KEY = "nos-dois-widget";
const cream = new Color("#fff6e9");
const ink = new Color("#513922");
const green = new Color("#587023");

async function login() {
  const alert = new Alert();
  alert.title = "Conectar ao Nós dois";
  alert.message = "Entre com sua conta. A senha é usada só para conectar; o token fica no Keychain deste iPhone.";
  alert.addTextField("E-mail", Keychain.contains(`${KEY}-email`) ? Keychain.get(`${KEY}-email`) : "");
  alert.addSecureTextField("Senha", "");
  alert.addAction("Conectar");
  alert.addCancelAction("Cancelar");
  if (await alert.presentAlert() !== 0) throw new Error("Conexão cancelada.");

  const email = alert.textFieldValue(0).trim().toLowerCase();
  const password = alert.textFieldValue(1);
  if (!email || !password) throw new Error("Informe e-mail e senha.");

  const req = new Request(`${BASE_URL}/api/auth/login/`);
  req.method = "POST";
  req.headers = { "Content-Type": "application/json" };
  req.body = JSON.stringify({ email, password });
  const result = await req.loadJSON();
  if (req.response.statusCode < 200 || req.response.statusCode >= 300 || !result.token) {
    throw new Error(result.detail || "Não foi possível entrar. Confira e-mail e senha.");
  }

  Keychain.set(`${KEY}-email`, email);
  Keychain.set(`${KEY}-token`, result.token);
}

async function request(path) {
  const req = new Request(`${BASE_URL}${path}`);
  req.headers = { Authorization: `Token ${Keychain.get(`${KEY}-token`)}` };
  const result = await req.loadJSON();
  if (req.response.statusCode === 401) {
    Keychain.remove(`${KEY}-token`);
    if (config.runsInApp) {
      await login();
      return request(path);
    }
    throw new Error("Sessão expirada. Abra o script no Scriptable para conectar de novo.");
  }
  if (req.response.statusCode < 200 || req.response.statusCode >= 300) {
    throw new Error(result.detail || "Não foi possível carregar os dados.");
  }
  return result;
}

function label(email, mine) {
  return email === mine ? "Você" : email.split("@")[0];
}

function text(parent, value, size, color, bold = false) {
  const item = parent.addText(value);
  item.font = bold ? Font.boldSystemFont(size) : Font.mediumSystemFont(size);
  item.textColor = color;
  item.lineLimit = 1;
  item.minimumScaleFactor = 0.75;
  return item;
}

function errorWidget(message) {
  const widget = new ListWidget();
  widget.backgroundColor = cream;
  widget.setPadding(16, 16, 16, 16);
  text(widget, "Nós dois", 16, ink, true);
  widget.addSpacer(6);
  const detail = widget.addText(message);
  detail.font = Font.mediumSystemFont(12);
  detail.textColor = ink;
  detail.lineLimit = 3;
  widget.url = BASE_URL;
  widget.refreshAfterDate = new Date(Date.now() + 60 * 60 * 1000);
  return widget;
}

async function main() {
  if (!Keychain.contains(`${KEY}-token`) && !config.runsInApp) {
    throw new Error("Abra o script no Scriptable uma vez para conectar sua conta.");
  }
  if (!Keychain.contains(`${KEY}-token`)) await login();

  const couple = await request("/api/couple/");
  if (!couple.has_couple) throw new Error("Entre no espaço do casal pelo app primeiro.");
  const [weeks, objectives] = await Promise.all([
    request("/api/scores/weekly/"), request("/api/objectives/"),
  ]);
  if (!Array.isArray(weeks) || !Array.isArray(objectives) ||
      (weeks.length && !Array.isArray(weeks[0].scores)) ||
      objectives.some(goal => typeof goal.is_complete !== "boolean")) {
    throw new Error("A API retornou dados em um formato inesperado.");
  }

  const mine = Keychain.get(`${KEY}-email`);
  const scores = weeks[0]?.scores || [];
  const members = scores.map(score => ({ ...score, label: label(score.email, mine) }));
  const completed = objectives.filter(goal => goal.is_complete).length;
  const widget = new ListWidget();
  widget.backgroundColor = cream;
  widget.setPadding(14, 16, 14, 16);
  widget.url = BASE_URL;
  widget.refreshAfterDate = new Date(Date.now() + 30 * 60 * 1000);

  text(widget, "Nós dois · Esta semana", 12, ink, true);
  widget.addSpacer(8);
  const row = widget.addStack();
  row.layoutHorizontally();
  for (let i = 0; i < members.length; i++) {
    if (i) row.addSpacer(null);
    const column = row.addStack();
    column.layoutVertically();
    text(column, members[i].label, 11, ink);
    column.addSpacer(2);
    text(column, `${members[i].points} pts`, 19, green, true);
  }
  widget.addSpacer(8);
  text(widget, objectives.length
    ? `Objetivos concluídos: ${completed} de ${objectives.length}`
    : "Ainda sem objetivos", 11, ink);
  return widget;
}

let widget;
try {
  widget = await main();
} catch (error) {
  widget = errorWidget(error.message);
  if (config.runsInApp) {
    const alert = new Alert();
    alert.title = "Nós dois";
    alert.message = error.message;
    alert.addAction("OK");
    await alert.presentAlert();
  }
}

if (config.runsInWidget) Script.setWidget(widget);
else await widget.presentMedium();
Script.complete();
