const $ = (id) => document.getElementById(id);
const day = $("day"),
  view = $("view"),
  arrival = $("arrival"),
  duration = $("duration"),
  guests = $("guests"),
  kind = $("kind"),
  choice = $("choice"),
  customer = $("customer"),
  phone = $("phone"),
  notes = $("notes");
let data = JSON.parse(localStorage.getItem("restaurantBookingsV1") || "[]"),
  editing = null;
const tables = [
  ["TAKO", 12, 12, 8, 29],
  ["UNI", 20, 13, 8, 28],
  ["FUGU", 42, 13, 8, 27],
  ["IKA", 58, 13, 8, 27],
  ["IKURA", 12, 51, 8, 29],
  ["TAI", 27, 51, 8, 28],
  ["EBI", 42, 51, 8, 28],
  ["MAGURO", 58, 51, 8, 28],
  ["KATSUO", 74, 52, 8, 27],
];
const indoor = tables.map((t) => t[0]),
  bar = Array.from({ length: 5 }, (_, i) => "BAR " + (i + 1));
const all = [...indoor, ...bar];
const chains = [
  ["TAKO", "UNI", "FUGU", "IKA"],
  ["IKURA", "TAI", "EBI", "MAGURO", "KATSUO"],
];
function today() {
  let d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function clock() {
  return new Date().toTimeString().slice(0, 5);
}
function mins(t) {
  let [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}
function fmt(n) {
  return (
    String(Math.floor(n / 60) % 24).padStart(2, "0") +
    ":" +
    String(n % 60).padStart(2, "0") +
    (n >= 1440 ? " +1d" : "")
  );
}
function base(d) {
  return Date.parse(d + "T00:00:00Z") / 60000;
}
function active() {
  return data.filter(
    (r) =>
      !["Cancelled", "Completed", "No-show"].includes(r.status) &&
      r.id !== editing,
  );
}
function overlaps(t, s, e) {
  return active().some(
    (r) =>
      r.tables.includes(t) &&
      base(r.date) + r.start < e &&
      base(r.date) + r.end > s,
  );
}
function options(n) {
  let out = [];
  for (let chain of chains)
    for (let i = 0; i < chain.length; i++)
      for (let j = i + 1; j <= chain.length; j++) {
        let a = chain.slice(i, j);
        if (a.length === Math.ceil(n / 2)) out.push(a);
      }
  for (let i = 0; i + n <= bar.length; i++) out.push(bar.slice(i, i + n));
  return out;
}
function recommend() {
  let prev = choice.value;
  choice.replaceChildren();
  let n = +guests.value,
    s = base(day.value) + mins(arrival.value),
    e = s + +duration.value;
  if (!n || !Number.isFinite(s) || !Number.isFinite(e)) return;
  let opts = options(n).filter((a) => a.every((t) => !overlaps(t, s, e)));
  for (let a of opts) {
    let o = document.createElement("option");
    o.value = JSON.stringify(a);
    o.textContent =
      a.join(" + ") + (a[0].startsWith("BAR") ? " (counter)" : "");
    choice.append(o);
  }
  if (opts.some((a) => JSON.stringify(a) === prev)) choice.value = prev;
  let short = options(n)
    .map((a) => ({ a, end: Math.min(...a.map((t) => freeUntil(t, s))) }))
    .filter((x) => x.end > s && x.end < e)
    .sort((a, b) => b.end - a.end);
  $("hint").textContent = opts.length
    ? "Indoor options first; counter seats follow."
    : short.length
      ? "No full-duration seating. Short visit possible: " +
        short[0].a.join(" + ") +
        " until " +
        fmt(short[0].end - base(day.value)) +
        ". Adjust duration to accept."
      : "No suitable seating for this time and party size.";
  $("save").disabled = !opts.length;
}
function freeUntil(t, s) {
  if (overlaps(t, s, s + 1)) return s;
  return Math.min(
    s + 1440,
    ...active()
      .filter((r) => r.tables.includes(t) && base(r.date) + r.start >= s)
      .map((r) => base(r.date) + r.start),
  );
}
function persist() {
  localStorage.setItem("restaurantBookingsV1", JSON.stringify(data));
  render();
}
function esc(s) {
  return String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}
function render() {
  let s = base(day.value) + mins(view.value),
    list = data
      .filter((r) => r.date === day.value)
      .sort((a, b) => a.start - b.start);
  $("stats").innerHTML =
    `<div><b>${list.filter((r) => r.status !== "Cancelled").length}</b>Bookings</div><div><b>${indoor.filter((t) => !overlaps(t, s, s + 1)).length}/9</b>Indoor tables free</div><div><b>${bar.filter((t) => !overlaps(t, s, s + 1)).length}/5</b>Bar seats free</div>`;
  let map = $("map");
  map.innerHTML =
    '<div class=fixture style="left:73%;top:2%;width:25%;height:10%">Stock room</div><div class=fixture style="left:73%;top:14%;width:25%;height:24%">Bar / cocktails / dessert prep</div><div class=fixture style="left:86%;top:40%;width:12%;height:8%">Fridge</div><div class=fixture style="left:8%;top:82%;width:84%;height:6%">Kitchen bar / cashier</div><div class=fixture style="right:0;top:56%;width:9%;height:16%">Entrance</div><div class=bar id=bar></div>';
  function tile(t, coords) {
    let b = document.createElement("button"),
      u = freeUntil(t, s);
    b.className = "table " + (u === s ? "busy" : u < s + 100 ? "soon" : "");
    b.style.color = "#20352d";
    if (coords) {
      let [x, y, w, h] = coords;
      b.style.cssText += `left:${x}%;top:${y}%;width:${w}%;height:${h}%;color:#20352d`;
    }
    b.innerHTML = `<strong>${t}</strong><small>${u === s ? "Occupied" : u >= s + 1440 ? "Free" : "Until " + fmt(u - base(day.value))}</small>`;
    b.onclick = () => {
      $("detail").textContent =
        t +
        ": " +
        (u === s
          ? "Occupied now"
          : u >= s + 1440
            ? "No upcoming booking within 24 hours"
            : "Available until " + fmt(u - base(day.value))) +
        " | " +
        active()
          .filter((r) => r.tables.includes(t) && r.date === day.value)
          .map((r) => fmt(r.start) + " " + r.name + " (" + r.status + ")")
          .join(" / ");
    };
    (coords ? map : $("bar")).append(b);
  }
  tables.forEach(([t, ...c]) => tile(t, c));
  bar.forEach((t) => tile(t));
  $("rows").innerHTML = list
    .map(
      (r) =>
        `<tr><td>${fmt(r.start)}–${fmt(r.end)}</td><td>${esc(r.name)}<br><small>${esc(r.phone)} ${esc(r.notes)}</small></td><td>${r.guests}</td><td>${r.tables.join(" + ")}</td><td>${esc(r.kind)}</td><td>${esc(r.status)}</td><td><button class=secondary onclick="edit('${r.id}')">Edit</button> <select onchange="statusChange('${r.id}',this.value)">${["Booked", "Seated", "Completed", "Cancelled", "No-show"].map((x) => `<option ${x === r.status ? "selected" : ""}>${x}</option>`).join("")}</select></td></tr>`,
    )
    .join("");
  recommend();
}
function resetForm() {
  editing = null;
  $("booking").reset();
  arrival.value = view.value;
  $("formTitle").textContent = "New reservation";
  render();
}
function edit(id) {
  let r = data.find((r) => r.id === id);
  editing = id;
  customer.value = r.name;
  phone.value = r.phone;
  notes.value = r.notes;
  guests.value = r.guests;
  arrival.value = fmt(r.start);
  duration.value = r.end - r.start;
  kind.value = r.kind;
  $("formTitle").textContent = "Edit booking";
  render();
  choice.value = JSON.stringify(r.tables);
  $("booking").scrollIntoView({ behavior: "smooth" });
}
function statusChange(id, status) {
  let r = data.find((r) => r.id === id);
  if (
    ["Booked", "Seated"].includes(status) &&
    ["Cancelled", "Completed", "No-show"].includes(r.status)
  ) {
    let old = editing;
    editing = id;
    let conflict = r.tables.some((t) =>
      overlaps(t, base(r.date) + r.start, base(r.date) + r.end),
    );
    editing = old;
    if (conflict) {
      alert("Cannot reactivate: table conflict");
      render();
      return;
    }
  }
  r.status = status;
  persist();
}
$("booking").onsubmit = (e) => {
  e.preventDefault();
  recommend();
  if (!choice.value) return;
  let r = {
    id: editing || crypto.randomUUID(),
    date: day.value,
    start: mins(arrival.value),
    end: mins(arrival.value) + +duration.value,
    name: customer.value,
    phone: phone.value,
    notes: notes.value,
    guests: +guests.value,
    kind: kind.value,
    tables: JSON.parse(choice.value),
    status: editing
      ? data.find((x) => x.id === editing).status
      : kind.value === "Walk-in"
        ? "Seated"
        : "Booked",
    staff: sessionStorage.getItem("staff"),
  };
  data = data.filter((x) => x.id !== r.id);
  data.push(r);
  persist();
  resetForm();
};
function download(name, text, type) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function backup() {
  download(
    "restaurant-backup.json",
    JSON.stringify(data, null, 2),
    "application/json",
  );
}
function exportCSV() {
  let csv = [
    [
      "Date",
      "Arrival",
      "End",
      "Name",
      "Contact",
      "Guests",
      "Tables",
      "Type",
      "Status",
      "Notes",
      "Staff",
    ],
    ...data
      .filter((r) => r.date === day.value)
      .map((r) => [
        r.date,
        fmt(r.start),
        fmt(r.end),
        r.name,
        r.phone,
        r.guests,
        r.tables.join(" + "),
        r.kind,
        r.status,
        r.notes,
        r.staff,
      ]),
  ]
    .map((a) =>
      a
        .map(
          (v) =>
            '"' +
            String(v ?? "")
              .replace(/^[=+@-]/, "'$&")
              .replace(/"/g, '""') +
            '"',
        )
        .join(","),
    )
    .join("\n");
  download("reservations-" + day.value + ".csv", csv, "text/csv");
}
$("restore").onchange = async (e) => {
  try {
    let a = JSON.parse(await e.target.files[0].text());
    if (
      !Array.isArray(a) ||
      !a.every(
        (r) =>
          typeof r.id === "string" &&
          /^[\w-]+$/.test(r.id) &&
          typeof r.date === "string" &&
          Number.isFinite(r.start) &&
          Number.isFinite(r.end) &&
          Array.isArray(r.tables) &&
          r.tables.every((t) => all.includes(t)),
      )
    )
      throw Error();
    if (confirm("Replace all local records with this backup?")) {
      data = a;
      persist();
    }
  } catch {
    alert("Invalid backup");
  }
};
for (let x of [arrival, duration, guests, kind]) x.oninput = recommend;
day.onchange = () => {
  resetForm();
};
view.onchange = render;
function enter() {
  $("login").hidden = true;
  $("app").hidden = false;
  $("who").textContent = sessionStorage.getItem("staff");
  day.value = today();
  view.value = clock();
  arrival.value = view.value;
  render();
}
$("loginForm").onsubmit = (e) => {
  e.preventDefault();
  if ($("pin").value !== "1234") return alert("Incorrect PIN");
  sessionStorage.setItem("staff", $("staff").value);
  enter();
};
if (sessionStorage.getItem("staff")) enter();
