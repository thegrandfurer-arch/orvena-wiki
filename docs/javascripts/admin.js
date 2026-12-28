document.addEventListener("DOMContentLoaded", () => {
 const root = document.getElementById("op-admin");
 if (!root) return;
 const panel = document.getElementById("op-panel");
 const sections = {
 overview: ["Обзор", "Сведения о пользователях, предложениях и публикациях появятся после подключения API."],
 proposals: ["Предложения", "Рассмотрение предложений пока недоступно."],
 users: ["Участники", "Управление ролями требует серверной авторизации."],
 canon: ["Канон", "Статистика канона пока не подключена."],
 system: ["Система", "GitHub OAuth, Workers и D1 не настроены."]
 };
 function show(key) {
  const [title, body] = sections[key];
  const h = document.createElement("h2"); h.textContent = title;
  const p = document.createElement("p"); p.textContent = body;
  panel.replaceChildren(h,p);
  root.querySelectorAll("button[data-panel]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.panel===key)));
 }
 root.querySelectorAll("button[data-panel]").forEach(b=>b.addEventListener("click",()=>show(b.dataset.panel)));
 show("overview");
});
