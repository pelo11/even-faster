(() => {
  const S = window.SITE;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const waUrl = text => `https://wa.me/${S.whatsapp}?text=${encodeURIComponent(text)}`;

  $$("[data-phone]").forEach(el => (el.textContent = S.phone));
  $$("[data-tel]").forEach(el => (el.href = "tel:" + S.phoneIntl));
  $$("[data-address]").forEach(el => (el.textContent = S.address));
  $$("[data-wa]").forEach(el => { el.href = waUrl(S.waGreeting); el.target = "_blank"; el.rel = "noopener"; });
  $("#reviews-link").href = S.reviewsUrl;
  $$("[data-rating-date]").forEach(el => (el.textContent = S.ratingDate));
  $("#directions").href = "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(S.address);

  // Open / closed now (South African time). null = closed that day, 00:00-24:00 = open 24 hours.
  const sa = () => {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-ZA", { weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Africa/Johannesburg" })
      .formatToParts(new Date()).map(x => [x.type, x.value]));
    const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday);
    return { day, time: `${p.hour.padStart(2, "0")}:${p.minute}` };
  };
  const always = S.hours.every(h => h[1] === "00:00" && h[2] === "24:00");
  const label = h => !h[1] ? "Closed" : (h[1] === "00:00" && h[2] === "24:00") ? "Open 24 hours" : `${h[1]} – ${h[2]}`;
  function nextOpen(day, time) {
    for (let k = 0; k < 8; k++) {
      const h = S.hours[(day + k) % 7];
      if (h[1] && (k > 0 || time < h[1])) return [k === 0 ? "today" : k === 1 ? "tomorrow" : h[0], h[1]];
    }
    return null;
  }
  function status() {
    const { day, time } = sa(), [, open, close] = S.hours[day];
    const el = $("#open-now"), txt = $("#open-text");
    const isOpen = !!open && time >= open && time < close;
    el.classList.toggle("is-open", isOpen);
    if (always) txt.textContent = "Open 24 hours, 7 days. Call or WhatsApp.";
    else if (isOpen) txt.textContent = `Open now until ${close}. Call or WhatsApp.`;
    else { const n = nextOpen(day, time); txt.textContent = n ? `Closed now. Opens ${n[0]} at ${n[1]}. WhatsApp any time.` : "WhatsApp any time."; }
    $("#hours-rows").innerHTML = [1, 2, 3, 4, 5, 6, 0].map(i =>
      `<tr${i === day ? ' class="today"' : ""}><th scope="row">${S.hours[i][0]}</th><td>${label(S.hours[i])}</td></tr>`).join("");
  }
  status(); setInterval(status, 60000);

  // Picker: pick a job, see what to do / what's included
  const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const P = S.problems;
  const picker = $("#picker"), panel = $("#panel");
  picker.innerHTML = P.map((p, i) =>
    `<button class="pick" role="tab" id="tab-${p.id}" aria-controls="panel" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-id="${p.id}">${icon(p.icon)}${p.label}</button>`).join("");
  function show(id) {
    const p = P.find(x => x.id === id);
    $$(".pick", picker).forEach(b => { const on = b.dataset.id === id; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; });
    panel.setAttribute("aria-labelledby", "tab-" + id);
    panel.innerHTML = `
      <div class="panel-now">
        <h3>${p.label}: ${S.panelNow}</h3>
        <ol>${p.steps.map(s => `<li>${s}</li>`).join("")}</ol>
        ${p.warn ? `<p class="warn"><b>Safety first.</b> ${p.warn}</p>` : ""}
        ${S.tipsNote ? `<p class="small">${S.tipsNote}</p>` : ""}
      </div>
      <div class="panel-us">
        <h3>${S.panelUs}</h3>
        <p class="price">${p.price || S.priceLine}</p>
        <a class="btn btn-call" href="tel:${S.phoneIntl}">Call ${S.phone}</a>
        <a class="btn btn-ghost" href="#q-h" data-book="${p.label}">Get a quote for this</a>
      </div>`;
  }
  picker.addEventListener("click", e => { const b = e.target.closest(".pick"); if (b) show(b.dataset.id); });
  picker.addEventListener("keydown", e => {
    if (!["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].includes(e.key)) return;
    const btns = $$(".pick", picker), i = btns.indexOf(document.activeElement);
    const n = btns[(i + (e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1) + btns.length) % btns.length];
    n.focus(); show(n.dataset.id); e.preventDefault();
  });
  panel.addEventListener("click", e => { const a = e.target.closest("[data-book]"); if (a) $("#q-job").value = a.dataset.book; });
  show(P[0].id);

  // Quote form → WhatsApp
  const job = $("#q-job");
  job.innerHTML = `<option value="">Choose…</option>` + P.map(p => `<option>${p.label}</option>`).join("") + S.extraJobs.map(j => `<option>${j}</option>`).join("");
  $("#area-options").innerHTML = S.areas.map(a => `<option value="${a}">`).join("");
  function check(fields) {
    let bad = null;
    fields.forEach(el => {
      const ok = el.type === "checkbox" ? el.checked : el.value.trim().length > 1;
      el.setAttribute("aria-invalid", !ok);
      if (!ok && !bad) bad = el;
    });
    if (bad) bad.focus();
    return !bad;
  }
  $("#quote").addEventListener("submit", e => {
    e.preventDefault();
    const m = $("#q-msg");
    if (!check([job, $("#q-area"), $("#q-name"), $("#q-ok")])) { m.className = "hint err"; m.textContent = "Please fill in the highlighted field."; return; }
    const f = new FormData(e.target);
    const text = `${S.quoteLead}\nJob: ${f.get("job")}\nArea: ${f.get("area")}\nName: ${f.get("name")}\n${S.quoteEnd}`;
    const url = waUrl(text);
    const w = window.open(url, "_blank"); if (w) w.opener = null;
    m.className = "hint ok";
    m.innerHTML = w ? `WhatsApp opened. Press send. <a href="${url}" target="_blank" rel="noopener">Open again</a>`
                    : `<a href="${url}" target="_blank" rel="noopener">Tap here to open WhatsApp</a>, then press send.`;
  });

  // Area checker
  const list = $("#area-list"), q = $("#area-q"), res = $("#area-res");
  const norm = s => s.toLowerCase().replace(/[^a-z]/g, "");
  function renderAreas(term = "") {
    const t = norm(term);
    list.innerHTML = `<div><h3>${S.areasLabel}</h3><p>${S.areas.map(x => t && norm(x).includes(t) ? `<mark>${x}</mark>` : x).join(", ")}</p></div>`;
  }
  q.addEventListener("input", () => {
    const t = norm(q.value); renderAreas(q.value);
    if (t.length < 3) { res.textContent = ""; res.className = "area-res"; return; }
    const hit = S.areas.find(x => norm(x).includes(t) || t.includes(norm(x)));
    res.className = "area-res" + (hit ? " ok" : "");
    res.innerHTML = hit ? `Yes, ${S.who} covers ${hit}. <a href="tel:${S.phoneIntl}">Call ${S.phone}</a>`
                        : `Not on the list, but ask. <a href="tel:${S.phoneIntl}">Call ${S.phone}</a> to check.`;
  });
  renderAreas();

  // Map loads only on request (no Google cookies until then)
  $("#map-load").addEventListener("click", () => {
    const m = $("#map");
    m.classList.add("loaded");
    m.innerHTML = `<iframe title="${S.mapTitle}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" src="https://www.google.com/maps?q=${encodeURIComponent(S.address)}&output=embed"></iframe>`;
  });
})();
