(() => {
  const $ = (id) => document.getElementById(id);

  function fire(el, type = "change") {
    if (!el) return;
    el.dispatchEvent(new Event(type, { bubbles: true }));
  }

  function setValue(id, value, overwrite = true) {
    const el = $(id);
    if (!el) return;
    if (overwrite || !el.value) {
      el.value = value;
      fire(el);
    }
  }

  function setChecked(id, value) {
    const el = $(id);
    if (!el) return;
    el.checked = Boolean(value);
    fire(el);
  }

  function applyPresenceDefaults() {
    const status = $("wtStatus")?.value;
    const workplace = $("wtWorkplace")?.value;
    if (status === "A" && (workplace === "Büro" || workplace === "Box")) {
      setValue("wtStart", "06:30", false);
      setValue("wtEnd", "16:30", false);
      setValue("wtPause", $("wtPause")?.value || "0", false);
      setValue("wtDistanceKm", "16", true);
      setChecked("wtBusinessTrip", false);
      if (!$("wtTask")?.value) setValue("wtTask", workplace, true);
      if (workplace === "Box") setValue("wtBox", $("wtBox")?.value || "658", false);
    }
    if (status === "E" || workplace === "Extern") {
      setValue("wtStatus", "E", true);
      setValue("wtWorkplace", "Extern", true);
      setChecked("wtBusinessTrip", true);
      setValue("wtDistanceKm", "", true);
      if (!$("wtTask")?.value) setValue("wtTask", "Extern", true);
    }
  }

  function clearWorkFields(label) {
    setValue("wtTask", label, true);
    ["wtStart", "wtEnd", "wtSchoolStart", "wtSchoolEnd", "wtDistanceKm", "wtBusinessKm"].forEach((id) => setValue(id, "", true));
    setChecked("wtBusinessTrip", false);
    setChecked("wtTraining", false);
    setChecked("wtOvernight", false);
  }

  function applyQuick(type) {
    if (type === "buero") {
      setValue("wtStatus", "A");
      setValue("wtWorkplace", "Büro");
      setValue("wtTask", "Büro", false);
      applyPresenceDefaults();
    }
    if (type === "box") {
      setValue("wtStatus", "A");
      setValue("wtWorkplace", "Box");
      setValue("wtBox", $("wtBox")?.value || "658", false);
      setValue("wtTask", "Box", false);
      applyPresenceDefaults();
    }
    if (type === "extern") {
      setValue("wtStatus", "E");
      setValue("wtWorkplace", "Extern");
      setChecked("wtBusinessTrip", true);
      setValue("wtDistanceKm", "");
      if (!$("wtTask")?.value) setValue("wtTask", "Extern");
    }
    if (type === "urlaub") {
      setValue("wtStatus", "U");
      clearWorkFields("Urlaub");
    }
    if (type === "frei") {
      setValue("wtStatus", "F");
      clearWorkFields("Frei");
    }
    if (type === "krank") {
      setValue("wtStatus", "K");
      clearWorkFields("Krank");
    }
  }

  function ensureQuickbar() {
    const form = $("wtForm");
    if (!form || $("wtQuickbar")) return;
    const bar = document.createElement("div");
    bar.id = "wtQuickbar";
    bar.className = "wt-quickbar wt-span2";
    bar.innerHTML = `
      <button type="button" data-wt-quick="buero">Büro</button>
      <button type="button" data-wt-quick="box">Box</button>
      <button type="button" data-wt-quick="extern">Extern</button>
      <button type="button" data-wt-quick="urlaub">Urlaub</button>
      <button type="button" data-wt-quick="frei">Frei</button>
      <button type="button" data-wt-quick="krank">Krank</button>
    `;
    form.insertBefore(bar, form.querySelector("label"));
    bar.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-wt-quick]");
      if (btn) applyQuick(btn.dataset.wtQuick);
    });
    ["wtStatus", "wtWorkplace"].forEach((id) => $(id)?.addEventListener("change", applyPresenceDefaults));
  }

  const dayFmt = new Intl.DateTimeFormat("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" });

  function elements(tag, text, cls) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }

  let returnDate = "";
  function openDay(date) {
    const trigger = $("wtCalendar")?.querySelector(`button[data-date="${date}"]`);
    if (!trigger) return;
    returnDate = date;
    trigger.click();
  }

  function renderMonth({ year, rows }) {
    const body = $("wtMonthRows");
    if (!body) return;
    const hint = $("wtListHint");
    if (hint) hint.textContent = year === 2027
      ? "2027 ansehen: Tippe auf das Datum für die Details. Änderungen erfolgen wie bisher in der Google-Tabelle."
      : "Tippe auf das Datum, um einen Tag zu bearbeiten. Auch freie und noch leere Tage sind sichtbar.";
    const frag = document.createDocumentFragment();
    for (const day of rows) {
      const row = elements("tr");
      row.setAttribute("role", "row");
      row.dataset.date = day.date;
      if (day.date === new Date().toLocaleDateString("sv-SE")) row.classList.add("wt-list-today");
      const dateTitle = dayFmt.format(new Date(day.date + "T12:00:00"));
      const th = elements("th", "", "wt-cell-date");
      th.setAttribute("scope", "row");
      th.setAttribute("role", "rowheader");
      const date = elements("button", dateTitle, "wt-list-date");
      date.type = "button";
      date.setAttribute("aria-haspopup", "dialog");
      date.setAttribute("aria-label", `${dateTitle} ${year === 2027 ? "ansehen" : "bearbeiten"}`);
      date.addEventListener("click", () => openDay(day.date));
      th.append(date);
      row.append(th);
      const add = (label, value, cls) => {
        const td = elements("td", "", cls);
        td.setAttribute("role", "cell");
        if (!value) td.classList.add("wt-cell-empty");
        const title = elements("span", label, "wt-cell-label");
        title.setAttribute("aria-hidden", "true");
        const content = elements("span", String(value || "–"), "wt-cell-value");
        td.append(title, content);
        row.append(td);
        return content;
      };
      const status = add("Status", day.statusText || day.status, "wt-cell-status");
      if (day.status) status.classList.add("wt-list-status");
      if (["A","E","U","F","FT","K"].includes(day.status)) status.dataset.status = day.status;
      add("Aufgabe / Ort", day.task, "wt-cell-task");
      add("Box", day.box, "wt-cell-box");
      add("Beschreibung", day.description, "wt-cell-desc");
      add("Kommt", day.start, "wt-cell-start wt-cell-time");
      add("Geht", day.end, "wt-cell-end wt-cell-time");
      const showPause = day.pause !== "" && (day.start || day.end || Number(day.pause) > 0);
      add("Pause", showPause ? `${day.pause} min` : "", "wt-cell-pause wt-cell-time");
      add("Übernachtung", day.overnight ? (day.overnightPlace || "Ja") : "", "wt-cell-night");
      const school = day.schoolStart && day.schoolEnd ? `${day.schoolStart}–${day.schoolEnd}`
        : day.schoolStart || day.schoolEnd || (day.training ? "Ja" : "");
      add("Meisterschule", school, "wt-cell-school");
      row.addEventListener("click", event => {
        if (!event.target.closest("button")) openDay(day.date);
      });
      frag.append(row);
    }
    body.replaceChildren(frag);
    if ($("wtGridFold")) {
      if (!$("wtGridFold").dataset.ready) $("wtGridFold").open = false;
      $("wtGridFold").dataset.ready = "1";
    }
  }

  function showRelevantFields() {
    const workplace = $("wtWorkplace")?.value;
    const external = workplace === "Extern" || $("wtStatus")?.value === "E";
    $("wtBoxWrap").hidden = workplace !== "Box" && !$("wtBox")?.value;
    $("wtExternalWrap").hidden = !external && !$("wtExternalLocation")?.value;
  }

  function updateFormState(modal) {
    if (modal.hidden) {
      if (returnDate) $("wtMonthRows")?.querySelector(`tr[data-date="${returnDate}"] button`)?.focus({ preventScroll: true });
      returnDate = "";
      return;
    }
    const readOnly = !$("wtDate").value.startsWith("2026-");
    showRelevantFields();
    if ($("wtModalTitle")) $("wtModalTitle").textContent = readOnly ? "Tagesblatt ansehen" : "Tagesblatt bearbeiten";
    if ($("wtExtraFold")) $("wtExtraFold").open = !!($("wtOvernight")?.checked || $("wtSchoolStart")?.value || $("wtSchoolEnd")?.value);
    if ($("wtTaxFold")) $("wtTaxFold").open = false;
    $("wtCloseBtn")?.focus({ preventScroll: true });
  }

  function init() {
    ensureQuickbar();
    ["wtStatus","wtWorkplace"].forEach(id => $(id)?.addEventListener("change", showRelevantFields));
    $("wtCalendar")?.addEventListener("athub:worktime-month", event => renderMonth(event.detail));
    $("wtTodayBtn")?.addEventListener("click", () => {
      const today = new Date().toLocaleDateString("sv-SE");
      document.querySelector('[data-wt-panel="calendar"]')?.click();
      openDay(today);
    });
    const modal = $("wtModal");
    if (modal) {
      new MutationObserver(() => updateFormState(modal)).observe(modal, { attributes: true, attributeFilter: ["hidden"] });
      modal.addEventListener("keydown", event => {
        if (event.key === "Escape") $("wtCloseBtn")?.click();
      });
      // Browser-Validierung soll auch Felder innerhalb geschlossener Details erreichbar halten.
      $("wtForm")?.addEventListener("invalid", event => {
        const fold = event.target.closest("details");
        if (fold) fold.open = true;
      }, true);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
