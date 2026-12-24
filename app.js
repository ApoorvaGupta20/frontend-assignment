const STATUS = { todo: "To do", in_progress: "In progress", client_review: "With client", blocked: "Blocked", done: "Done" };
const RANK = { urgent: 0, high: 1, normal: 2, low: 3 };
const $ = (id) => document.getElementById(id);
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const fmt = (iso) => new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);

// Each job goes in the first group it matches, so nothing is listed twice.
const GROUPS = [
  { key: "late", title: "Late", test: (i, t) => i.status !== "done" && i.due < t },
  { key: "blocked", title: "Blocked", test: (i) => i.status === "blocked" },
  { key: "today", title: "Due today", test: (i, t) => i.status !== "done" && i.due === t },
  { key: "review", title: "Waiting on client", test: (i) => i.status === "client_review" },
 { key: "next", title: "Coming up", test: (i) => i.status !== "done", closed: true },
  { key: "done", title: "Done", test: () => true, closed: true },
];

function row(i, today, names) {
  const late = i.status !== "done" && i.due < today;
  const owners = i.owners.map((o) => `<abbr title="${esc(names[o] || o)}">${esc(o)}</abbr>`).join(" ");
  const prio = i.priority === "urgent" || i.priority === "high" ? `<b class="prio ${i.priority}">${i.priority}</b> · ` : `${i.priority} · `;
  const due = late ? `${daysBetween(i.due, today)}d late` : i.due === today && i.status !== "done" ? "Today" : fmt(i.due);
  return `<tr class="${late ? "is-late" : ""}">
    <td class="job">${esc(i.title)}<small>${prio}${esc(i.brand)} · ${esc(i.type)} · ${esc(i.id)}</small></td>
    <td>${esc(i.client)}</td>
   <td><span class="pill ${i.status}">${STATUS[i.status]}</span></td>
    <td>${owners}</td>
    <td class="due" title="${fmt(i.due)}">${due}</td>
  </tr>`;
}

async function main() {
  const [work, ref] = await Promise.all(
    ["data/work-items.json", "data/people-and-clients.json"].map((u) => fetch(u).then((r) => r.json()))
  );
  const { today } = work;
const mode = new URLSearchParams(location.search).get("state");
let items = work.items;
if (mode === "empty") items = [];
if (mode === "5x") items = [1, 2, 3, 4, 5].flatMap((n) => work.items.map((i) => ({ ...i, id: `${i.id}-${n}` })));
  const names = Object.fromEntries(ref.people.map((p) => [p.initials, p.name]));
 const sorted = [...items].sort((a, b) => RANK[a.priority] - RANK[b.priority] || a.due.localeCompare(b.due));

  const buckets = Object.fromEntries(GROUPS.map((g) => [g.key, []]));
  sorted.forEach((i) => buckets[GROUPS.find((g) => g.test(i, today)).key].push(i));

  const open = items.filter((i) => i.status !== "done");
  const count = (s) => open.filter((i) => i.status === s).length;
  const late = buckets.late;
  const lateBy = {};
  late.forEach((i) => i.owners.forEach((o) => (lateBy[o] = (lateBy[o] || 0) + 1)));
  const who = Object.entries(lateBy).sort((a, b) => b[1] - a[1])
    .map(([o, n]) => `<span>${esc((names[o] || o).split(" ")[0])} <b>${n}</b></span>`).join("");

  $("subtitle").textContent = `${fmt(today)} · ${open.length} open jobs · ${new Set(items.map((i) => i.client)).size} clients`;
  $("client-links").innerHTML = ref.clients.map((c) => `<a class="nav-link" href="#">${esc(c.name || c)}</a>`).join("");
  const withClient = count("client_review");
  $("summary").innerHTML = `
    <div class="card alert"><span>What’s already on fire?</span><strong>${late.length} late</strong><small>${buckets.today.length} more due today (not counting blocked)</small></div>
    <div class="card"><span>Whose move is it?</span><strong>${open.length - withClient} ours · ${withClient} client</strong><small>${count("blocked")} of ours are blocked</small></div>
    <div class="card"><span>Who needs a hand?</span><div class="who">${who || "Nobody"}</div><small>late jobs per person</small></div>`;

  const head = "<thead><tr><th>Job</th><th>Client</th><th>Status</th><th>Owner</th><th>Due</th></tr></thead>";
    const option = (value, label) => `<option value="${esc(value)}">${esc(label)}</option>`;
  $("person").innerHTML = option("", "Everyone") + ref.people.map((p) => option(p.initials, p.name)).join("");
  $("client").innerHTML = option("", "All clients") + [...new Set(items.map((i) => i.client))].sort().map((c) => option(c, c)).join("");

  function render() {
    const person = $("person").value;
    const client = $("client").value;
    const text = $("search").value.trim().toLowerCase();
    const shown = new Set(sorted.filter((i) =>
      (!person || i.owners.includes(person)) &&
      (!client || i.client === client) &&
      (!text || `${i.title} ${i.brand} ${i.id}`.toLowerCase().includes(text))
    ));

    if (!shown.size) {
      $("groups").innerHTML = items.length
  ? "<p>No jobs match. Try clearing a filter.</p>"
  : "<p>No work yet. New jobs will show up here.</p>";
      return;
    }

    $("groups").innerHTML = `<table class="work">${head}${GROUPS.map((g) => {
      const list = buckets[g.key].filter((i) => shown.has(i));
      if (!list.length) return "";
      const status = { blocked: "blocked", review: "client_review" }[g.key];
      const elsewhere = status ? [...shown].filter((i) => i.status === status).length - list.length : 0;
      return `<tbody class="${g.key}${g.closed ? " closed" : ""}">
        <tr class="group"><th colspan="5"><button type="button" aria-expanded="${!g.closed}">${g.title} (${list.length})${elsewhere ? ` · +${elsewhere} listed above` : ""}</button></th></tr>
        ${list.map((i) => row(i, today, names)).join("")}</tbody>`;
    }).join("")}</table>`;
  }

  ["person", "client", "search"].forEach((id) => $(id).addEventListener("input", render));
  render();

  $("groups").onclick = (e) => {
    const button = e.target.closest("button");
    if (!button) return;
    const closed = button.closest("tbody").classList.toggle("closed");
    button.setAttribute("aria-expanded", !closed);
  };
}

main();
const root = document.documentElement;
let saved = null;
try { saved = localStorage.getItem("theme"); } catch {}
root.dataset.theme = saved || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

$("theme").addEventListener("click", () => {
  root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
  try { localStorage.setItem("theme", root.dataset.theme); } catch {}
});