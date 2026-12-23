const STATUS = { todo: "To do", in_progress: "In progress", client_review: "Client review", blocked: "Blocked", done: "Done" };
const RANK = { urgent: 0, high: 1, normal: 2, low: 3 };
const $ = (id) => document.getElementById(id);
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const fmt = (iso) => new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);

// Each job goes in the first group it matches, so nothing is listed twice.
const GROUPS = [
  { key: "late", title: "Late", test: (i, t) => i.status !== "done" && i.due < t },
  { key: "today", title: "Due today", test: (i, t) => i.status !== "done" && i.due === t },
  { key: "blocked", title: "Blocked", test: (i) => i.status === "blocked" },
  { key: "review", title: "Waiting on client", test: (i) => i.status === "client_review" },
  { key: "next", title: "Coming up", test: (i) => i.status !== "done" },
  { key: "done", title: "Done", test: () => true, closed: true },
];

function row(i, today, names) {
  const late = i.status !== "done" && i.due < today;
  const owners = i.owners.map((o) => `<abbr title="${esc(names[o] || o)}">${esc(o)}</abbr>`).join(" ");
  return `<li class="job ${late ? "is-late" : ""}">
    <div class="job-main"><span class="job-title">${esc(i.title)}</span>
      <span class="job-meta">${esc(i.client)} · ${esc(i.brand)} · ${esc(i.type)} · ${esc(i.id)}</span></div>
    <span class="tag ${i.status}">${STATUS[i.status]}</span>
    <span class="prio ${i.priority}">${esc(i.priority)}</span>
    <span class="owners">${owners}</span>
    <span class="due">${late ? `${daysBetween(i.due, today)}d late · ` : ""}${fmt(i.due)}</span>
  </li>`;
}

async function main() {
  const [work, ref] = await Promise.all(
    ["data/work-items.json", "data/people-and-clients.json"].map((u) => fetch(u).then((r) => r.json()))
  );
  const { today, items } = work;
  const names = Object.fromEntries(ref.people.map((p) => [p.initials, p.name]));
  const sorted = [...items].sort((a, b) => a.due.localeCompare(b.due) || RANK[a.priority] - RANK[b.priority]);

  const buckets = Object.fromEntries(GROUPS.map((g) => [g.key, []]));
  sorted.forEach((i) => buckets[GROUPS.find((g) => g.test(i, today)).key].push(i));

  const open = items.filter((i) => i.status !== "done");
  const count = (s) => open.filter((i) => i.status === s).length;
  const late = buckets.late;
  const lateBy = {};
  late.forEach((i) => i.owners.forEach((o) => (lateBy[o] = (lateBy[o] || 0) + 1)));
  const who = Object.entries(lateBy).sort((a, b) => b[1] - a[1])
    .map(([o, n]) => `<span title="${esc(names[o] || o)}">${esc(o)} <b>${n}</b></span>`).join("");

  $("subtitle").textContent = `${fmt(today)} · ${open.length} open jobs · ${new Set(items.map((i) => i.client)).size} clients`;
  $("client-links").innerHTML = ref.clients.map((c) => `<a class="nav-link" href="#">${esc(c.name || c)}</a>`).join("");
  $("summary").innerHTML = `
    <a class="card alert" href="#late"><span>Late or due today</span><strong>${late.length} + ${buckets.today.length}</strong><small>${late.length} late, ${buckets.today.length} today</small></a>
    <a class="card" href="#blocked"><span>Stuck</span><strong>${count("blocked")} + ${count("client_review")}</strong><small>${count("blocked")} blocked, ${count("client_review")} with client</small></a>
    <div class="card"><span>Who has late work</span><div class="who">${who || "Nobody"}</div></div>`;

  $("groups").innerHTML = GROUPS.map((g) => {
    const list = buckets[g.key];
    const status = { blocked: "blocked", review: "client_review" }[g.key];
    const elsewhere = status ? count(status) - list.length : 0;
    return `<details id="${g.key}" class="group" ${g.closed ? "" : "open"}>
      <summary>${g.title} <span>${list.length}${elsewhere ? ` (+${elsewhere} listed above)` : ""}</span></summary>
      <ul>${list.map((i) => row(i, today, names)).join("")}</ul></details>`;
  }).join("");
}

main();
