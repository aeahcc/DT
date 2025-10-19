// ========= Utilities =========
function parseHM(str) {
  if (!str) return null;
  const m = str.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const hh = +m[1], mm = +m[2];
  if (hh < 0 || mm < 0 || mm > 59) return null;
  return hh * 60 + mm;
}

function toMinutes(timeStr, dayOffset) {
  const base = parseHM(timeStr);
  if (base == null) return null;
  return base + (dayOffset || 0) * 1440;
}

function fmtHMDelta(totalMinutes, showSign = true) {
  if (totalMinutes == null) return "";
  const sign = totalMinutes < 0 ? "-" : (showSign ? "+" : "");
  const abs = Math.abs(totalMinutes);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  if (h === 0) return `${sign}${m} min`;
  return `${sign}${h} hr ${m} min`;
}

function fmtTime(minutes) {
  if (minutes == null) return "";
  while (minutes < 0) minutes += 1440;
  const hh = Math.floor(minutes / 60) % 24;
  const mm = minutes % 60;
  return `${String(hh).padStart(2,"0")}:${String(mm).padStart(2,"0")}`;
}

function diff(a, b) {
  return (a == null || b == null) ? null : a - b;
}

function escapeHtml(str) {
  return String(str).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
}

function escapeMd(str) {
  return String(str).replace(/\|/g,"\\|");
}

function adjustTimeInput(inputEl, stepMin) {
  const val = inputEl.value;
  const mins = parseHM(val);
  if (mins == null) return;
  let newMin = mins + stepMin;
  while (newMin < 0) newMin += 1440;
  newMin = newMin % 1440;
  const hh = String(Math.floor(newMin / 60)).padStart(2,"0");
  const mm = String(newMin % 60).padStart(2,"0");
  inputEl.value = `${hh}:${mm}`;
  inputEl.dispatchEvent(new Event("input"));
  inputEl.dispatchEvent(new Event("change"));
}

// ========= State =========
const state = {
  baseDate: "",
  tzLabel: "Local",
  daySpan: 0,
  refs: { ref1: "", ref2: "", ref3: "", ref4: "" },
  meta: { identifier: "", terminal: "", gate: "", overview: "" },
  events: []
};

// ========= DOM =========
const eventsList = document.getElementById("eventsList");
const timelineTableBody = document.querySelector("#timelineTable tbody");
const summaryBadge = document.getElementById("summaryBadge");
const statusMsg = document.getElementById("statusMsg");
const tzBadge = document.getElementById("tzBadge");

const baseDate = document.getElementById("baseDate");
const tzLabel = document.getElementById("tzLabel");
const daySpan = document.getElementById("daySpan");

const ref1 = document.getElementById("ref1");
const ref2 = document.getElementById("ref2");
const ref3 = document.getElementById("ref3");
const ref4 = document.getElementById("ref4");

const identifier = document.getElementById("identifier");
const terminal = document.getElementById("terminal");
const gate = document.getElementById("gate");
const overview = document.getElementById("overview");

// ========= Controls =========
document.getElementById("addEventBtn").addEventListener("click", () => addEventRow());

document.getElementById("clearEventsBtn").addEventListener("click", () => {
  state.events = [];
  renderEvents();
  recalc();
});

document.getElementById("recalcBtn").addEventListener("click", recalc);

document.getElementById("clearRefsBtn").addEventListener("click", () => {
  ref1.value = ref2.value = ref3.value = ref4.value = baseDate.value = "";
  tzLabel.value = "Local";
  daySpan.value = "0";
  state.refs = { ref1: "", ref2: "", ref3: "", ref4: "" };
  state.baseDate = "";
  state.tzLabel = "Local";
  state.daySpan = 0;
  recalc();
  setStatus("References cleared.");
});

document.getElementById("exportCsvBtn").addEventListener("click", exportCsv);
document.getElementById("exportPdfBtn").addEventListener("click", exportPdf);
document.getElementById("copyMarkdownBtn").addEventListener("click", copyMarkdown);
document.getElementById("printBtn").addEventListener("click", () => window.print());
document.getElementById("viewToggleBtn").addEventListener("click", toggleView);

document.getElementById("resetAllBtn").addEventListener("click", () => {
  if (confirm("Reset all data? This will clear everything and cannot be undone.")) {
    localStorage.removeItem("timelineState");
    location.reload();
  }
});

document.getElementById("saveStateBtn").addEventListener("click", saveState);
document.getElementById("loadStateBtn").addEventListener("click", loadState);

// Quick time adjust/select for reference inputs
document.querySelectorAll(".time-btn").forEach(btn => {
  const targetId = btn.getAttribute("data-target");
  const isSelect = btn.hasAttribute("data-select");
  if (isSelect) {
    btn.addEventListener("change", (e) => {
      const val = e.target.value;
      if (!val) return;
      const input = document.getElementById(targetId);
      input.value = val;
      input.dispatchEvent(new Event("input"));
      input.dispatchEvent(new Event("change"));
    });
  } else {
    const step = parseInt(btn.getAttribute("data-step"), 10);
    btn.addEventListener("click", () => adjustTimeInput(document.getElementById(targetId), step));
  }
});

// Reference inputs change listeners
[baseDate, tzLabel, daySpan, ref1, ref2, ref3, ref4].forEach(inp => {
  inp.addEventListener("input", () => {
    state.baseDate = baseDate.value;
    state.tzLabel = tzLabel.value || "Local";
    state.daySpan = parseInt(daySpan.value, 10) || 0;
    state.refs.ref1 = ref1.value;
    state.refs.ref2 = ref2.value;
    state.refs.ref3 = ref3.value;
    state.refs.ref4 = ref4.value;
    tzBadge.textContent = state.tzLabel;
    updateRefColumns();
    recalc();
  });
});

// Meta inputs
identifier.addEventListener("input", () => state.meta.identifier = identifier.value);
terminal.addEventListener("change", () => state.meta.terminal = terminal.value);
gate.addEventListener("input", () => state.meta.gate = gate.value);
overview.addEventListener("input", () => state.meta.overview = overview.value);

// ========= Event Rows =========
function addEventRow(prefill = {}) {
  const id = crypto.randomUUID();
  const ev = {
    id,
    title: prefill.title || "",
    time: prefill.time || "",
    note: prefill.note || "",
    dayOffset: prefill.dayOffset || 0,
    color: prefill.color || "#2a6dfc",
    linkToEventId: prefill.linkToEventId || ""
  };
  state.events.push(ev);
  renderEvents();
  requestAnimationFrame(() => {
    const el = document.querySelector(`[data-id="${id}"] input.ev-title`);
    if (el) el.focus();
  });
}

function renderEvents() {
  eventsList.innerHTML = "";
  state.events.forEach((ev, idx) => {
    const row = document.createElement("div");
    row.className = "event-row";
    row.dataset.id = ev.id;
    row.draggable = true;

    row.innerHTML = `
      <div class="drag" title="Drag to reorder">⋮⋮</div>
      <div class="title-row">
        <input class="ev-title" type="text" placeholder="Event (e.g., Meeting started)" value="${escapeHtml(ev.title)}" />
        <select class="title-preset">
          <option value="">Preset</option>
          <option value="MCD Open">MCD Open</option>
          <option value="MCD Closed">MCD Closed</option>
          <option value="Cargo Open">Cargo Open</option>
          <option value="Cargo Closed">Cargo Closed</option>
          <option value="JB PULLED">JB PULLED</option>
          <option value="Airstart Start">Airstart Start</option>
          <option value="Airstart End">Airstart End</option>
          <option value="Cleaning On">Cleaning On</option>
          <option value="Cleaning Off">Cleaning Off</option>
          <option value="Catering On">Catering On</option>
          <option value="Catering Off">Catering Off</option>
        </select>
      </div>
      <div>
        <div class="time-select">
          <input class="ev-time" type="time" value="${ev.time}" />
          <button class="time-btn plus5">+5m</button>
          <button class="time-btn minus5">-5m</button>
          <select class="time-btn preset">
            <option value="">Preset</option>
            <option value="08:00">08:00</option>
            <option value="12:00">12:00</option>
            <option value="15:00">15:00</option>
            <option value="17:00">17:00</option>
            <option value="18:00">18:00</option>
            <option value="20:00">20:00</option>
          </select>
        </div>
        <div class="time-picker">
          ${["00:00","06:00","12:00","15:00","18:00","21:00"].map(t=>`<button class="time-btn quick" data-val="${t}">${t}</button>`).join("")}
        </div>
      </div>
      <select class="ev-day">
        ${[0,1,2].map(d => `<option value="${d}" ${d===ev.dayOffset?'selected':''}>+${d}d</option>`).join("")}
      </select>
      <input class="ev-note" type="text" placeholder="Notes (optional)" value="${escapeHtml(ev.note)}" />
      <div class="color-picker-wrapper">
        <input class="ev-color" type="color" value="${ev.color}" title="Event color" />
        <div class="color-presets">
          <button class="color-preset" data-color="#2a6dfc" style="background:#2a6dfc" title="Blue (Default)"></button>
          <button class="color-preset" data-color="#3ed18c" style="background:#3ed18c" title="Green (On-time)"></button>
          <button class="color-preset" data-color="#ffb84d" style="background:#ffb84d" title="Orange (Warning)"></button>
          <button class="color-preset" data-color="#ff6b6b" style="background:#ff6b6b" title="Red (Delay)"></button>
          <button class="color-preset" data-color="#a855f7" style="background:#a855f7" title="Purple"></button>
        </div>
      </div>
      <select class="ev-link" title="Link to another event">
        <option value="">No link</option>
        ${state.events.filter(e => e.id !== ev.id).map(e => 
          `<option value="${e.id}" ${e.id === ev.linkToEventId ? 'selected' : ''}>${escapeHtml(e.title || 'Event ' + (state.events.indexOf(e) + 1))}</option>`
        ).join('')}
      </select>
      <div class="del"><button class="error" aria-label="Delete" title="Delete">✕</button></div>
    `;

    const titleEl = row.querySelector(".ev-title");
    const titlePresetEl = row.querySelector(".title-preset");
    const timeEl = row.querySelector(".ev-time");
    const noteEl = row.querySelector(".ev-note");
    const dayEl = row.querySelector(".ev-day");
    const colorEl = row.querySelector(".ev-color");
    const linkEl = row.querySelector(".ev-link");

    // Apply color to row background
    row.style.backgroundColor = `${ev.color}15`;
    row.style.borderLeft = `3px solid ${ev.color}`;

    titleEl.addEventListener("input", e => { ev.title = e.target.value; recalc(); });
    titlePresetEl.addEventListener("change", e => {
      const val = e.target.value;
      if (!val) return;
      titleEl.value = val;
      ev.title = val;
      recalc();
    });
    timeEl.addEventListener("input", e => { ev.time = e.target.value; recalc(); });
    noteEl.addEventListener("input", e => { ev.note = e.target.value; });
    dayEl.addEventListener("change", e => { ev.dayOffset = parseInt(e.target.value,10)||0; recalc(); });
    
    colorEl.addEventListener("input", e => {
      ev.color = e.target.value;
      row.style.backgroundColor = `${ev.color}15`;
      row.style.borderLeft = `3px solid ${ev.color}`;
      recalc();
    });

    // Color preset buttons
    row.querySelectorAll(".color-preset").forEach(btn => {
      btn.addEventListener("click", () => {
        const color = btn.getAttribute("data-color");
        colorEl.value = color;
        ev.color = color;
        row.style.backgroundColor = `${color}15`;
        row.style.borderLeft = `3px solid ${color}`;
        recalc();
      });
    });

    // Link to event
    linkEl.addEventListener("change", e => {
      ev.linkToEventId = e.target.value;
      recalc();
    });

    row.querySelector(".del button").addEventListener("click", () => {
      const deletedId = ev.id;
      state.events = state.events.filter(x => x.id !== deletedId);
      // Clear any links to the deleted event
      state.events.forEach(e => {
        if (e.linkToEventId === deletedId) {
          e.linkToEventId = "";
        }
      });
      renderEvents();
      recalc();
    });

    row.querySelector(".plus5").addEventListener("click", () => adjustTimeInput(timeEl, 5));
    row.querySelector(".minus5").addEventListener("click", () => adjustTimeInput(timeEl, -5));
    row.querySelector(".preset").addEventListener("change", (e) => {
      const val = e.target.value;
      if (!val) return;
      timeEl.value = val;
      timeEl.dispatchEvent(new Event("input"));
      timeEl.dispatchEvent(new Event("change"));
    });

    row.querySelectorAll(".quick").forEach(btn => {
      btn.addEventListener("click", () => {
        timeEl.value = btn.getAttribute("data-val");
        timeEl.dispatchEvent(new Event("input"));
        timeEl.dispatchEvent(new Event("change"));
      });
    });

    row.addEventListener("dragstart", e => {
      e.dataTransfer.setData("text/plain", ev.id);
      row.style.opacity = "0.5";
    });

    row.addEventListener("dragend", e => {
      row.style.opacity = "1";
    });

    row.addEventListener("dragover", e => {
      e.preventDefault();
      row.style.borderTop = "2px solid var(--accent)";
    });

    row.addEventListener("dragleave", e => {
      row.style.borderTop = "none";
    });

    row.addEventListener("drop", e => {
      e.preventDefault();
      row.style.borderTop = "none";
      const draggedId = e.dataTransfer.getData("text/plain");
      const fromIdx = state.events.findIndex(x => x.id === draggedId);
      const toIdx = idx;
      if (fromIdx >= 0 && toIdx >= 0 && fromIdx !== toIdx) {
        const [moved] = state.events.splice(fromIdx, 1);
        state.events.splice(toIdx, 0, moved);
        renderEvents();
        recalc();
      }
    });

    eventsList.appendChild(row);
  });
}

// ========= Calculations =========
function recalc() {
  const ref1Min = toMinutes(state.refs.ref1, 0);
  const ref2Min = toMinutes(state.refs.ref2, 0);
  const ref3Min = toMinutes(state.refs.ref3, 0);
  const ref4Min = toMinutes(state.refs.ref4, 0);

  const rows = state.events.map((ev, i) => {
    const evMin = ev.time ? toMinutes(ev.time, ev.dayOffset) : null;
    const prevMin = i > 0 ? (state.events[i-1].time ? toMinutes(state.events[i-1].time, state.events[i-1].dayOffset) : null) : null;

    // Calculate duration to linked event
    let duration = null;
    let linkedEventTitle = "";
    if (ev.linkToEventId) {
      const linkedEvent = state.events.find(e => e.id === ev.linkToEventId);
      if (linkedEvent && linkedEvent.time && ev.time) {
        const linkedMin = toMinutes(linkedEvent.time, linkedEvent.dayOffset);
        duration = diff(evMin, linkedMin);
        linkedEventTitle = linkedEvent.title || "Event";
      }
    }

    return {
      idx: i + 1,
      time: evMin != null ? fmtTime(evMin) : "",
      title: ev.title || "",
      note: ev.note || "",
      dayOffset: ev.dayOffset,
      duration: duration,
      linkedEventTitle: linkedEventTitle,
      sincePrev: diff(evMin, prevMin),
      sinceRef1: diff(evMin, ref1Min),
      sinceRef2: diff(evMin, ref2Min),
      sinceRef3: diff(evMin, ref3Min)
    };
  });

  timelineTableBody.innerHTML = "";
  rows.forEach(r => {
    const tr = document.createElement("tr");
    const dayLabel = r.dayOffset > 0 ? ` <span class="pill">+${r.dayOffset}d</span>` : "";
    const durationCell = r.duration !== null 
      ? `<span class="link-badge" title="Linked to: ${escapeHtml(r.linkedEventTitle)}">🔗 ${fmtHMDelta(r.duration)}</span>`
      : '<span class="muted">—</span>';
    tr.innerHTML = `
      <td>${r.idx}</td>
      <td>${r.time}${dayLabel}${state.tzLabel ? ` <span class="pill">${escapeHtml(state.tzLabel)}</span>` : ""}</td>
      <td>${escapeHtml(r.title)}${r.note ? `<div class="small">${escapeHtml(r.note)}</div>` : ""}</td>
      <td>${durationCell}</td>
      <td>${fmtHMDelta(r.sincePrev)}</td>
      <td>${fmtHMDelta(r.sinceRef1)}</td>
      <td>${fmtHMDelta(r.sinceRef2)}</td>
      <td>${fmtHMDelta(r.sinceRef3)}</td>
    `;
    timelineTableBody.appendChild(tr);
  });

  if (rows.length === 0) {
    const tr = document.createElement("tr");
    tr.innerHTML = '<td colspan="8" class="small" style="text-align:center; padding:20px;">No events added yet</td>';
    timelineTableBody.appendChild(tr);
  }

  let summary = `${rows.length} event${rows.length !== 1 ? 's' : ''}`;
  if (rows.length > 0) {
    const firstTime = rows[0].time;
    const lastTime = rows[rows.length - 1].time;
    if (firstTime && lastTime) {
      summary += ` | ${firstTime} to ${lastTime}`;
    }
  }
  summaryBadge.textContent = summary;
  
  updateCharts();
  drawTimeProgressChart();
}

function updateRefColumns() {
  const refLabels = [
    state.refs.ref1 ? `Since SCH departure (${state.refs.ref1})` : "Since SCH departure",
    state.refs.ref2 ? `Since Actual Departure (${state.refs.ref2})` : "Since Actual Departure",
    state.refs.ref3 ? `Since Tow Start (${state.refs.ref3})` : "Since Tow Start"
  ];
  
  document.getElementById("refCol1").textContent = refLabels[0];
  document.getElementById("refCol2").textContent = refLabels[1];
  document.getElementById("refCol3").textContent = refLabels[2];
}

// ========= State Persistence =========
function saveState() {
  const data = {
    baseDate: state.baseDate,
    tzLabel: state.tzLabel,
    daySpan: state.daySpan,
    refs: state.refs,
    meta: state.meta,
    events: state.events
  };
  localStorage.setItem("timelineState", JSON.stringify(data));
  setStatus("State saved successfully!");
  setTimeout(() => setStatus(""), 3000);
}

function loadState() {
  const stored = localStorage.getItem("timelineState");
  if (!stored) {
    setStatus("No saved state found.");
    setTimeout(() => setStatus(""), 3000);
    return;
  }

  try {
    const data = JSON.parse(stored);
    state.baseDate = data.baseDate || "";
    state.tzLabel = data.tzLabel || "Local";
    state.daySpan = data.daySpan || 0;
    state.refs = data.refs || { ref1: "", ref2: "", ref3: "", ref4: "" };
    state.meta = data.meta || { identifier: "", place: "", overview: "" };
    state.events = data.events || [];

    baseDate.value = state.baseDate;
    tzLabel.value = state.tzLabel;
    daySpan.value = state.daySpan;
    ref1.value = state.refs.ref1;
    ref2.value = state.refs.ref2;
    ref3.value = state.refs.ref3;
    ref4.value = state.refs.ref4;
    identifier.value = state.meta.identifier || "";
    terminal.value = state.meta.terminal || "";
    gate.value = state.meta.gate || "";
    overview.value = state.meta.overview || "";

    tzBadge.textContent = state.tzLabel;
    updateRefColumns();
    renderEvents();
    recalc();

    setStatus("State loaded successfully!");
    setTimeout(() => setStatus(""), 3000);
  } catch (e) {
    setStatus("Error loading state: " + e.message, true);
    setTimeout(() => setStatus(""), 5000);
  }
}

// ========= Export =========
function exportCsv() {
  const ref1Min = toMinutes(state.refs.ref1, 0);
  const ref2Min = toMinutes(state.refs.ref2, 0);
  const ref3Min = toMinutes(state.refs.ref3, 0);

  // Build CSV with better formatting and metadata
  let csv = "Flight Timeline Report\n";
  csv += "\n";
  csv += "Flight Information\n";
  csv += `Flight Number:,${state.meta.identifier || ""}\n`;
  csv += `Terminal:,${state.meta.terminal || ""},Gate:,${state.meta.gate || ""}\n`;
  csv += `Base Date:,${state.baseDate || ""}\n`;
  csv += `Timezone:,${state.tzLabel || "Local"}\n`;
  if (state.meta.overview) {
    csv += `Overview:,"${state.meta.overview.replace(/"/g, '""')}"\n`;
  }
  csv += "\n";
  csv += "Reference Times\n";
  csv += `SCH Departure:,${state.refs.ref1 || ""}\n`;
  csv += `Actual Departure:,${state.refs.ref2 || ""}\n`;
  csv += `Tow Start:,${state.refs.ref3 || ""}\n`;
  csv += `Tow End:,${state.refs.ref4 || ""}\n`;
  csv += "\n";
  csv += "Timeline Events\n";
  csv += "Index,Time,Event,Notes,Day,Duration (Linked),Since Previous,Since SCH Departure,Since Actual Departure,Since Tow Start\n";

  state.events.forEach((ev, i) => {
    const evMin = ev.time ? toMinutes(ev.time, ev.dayOffset) : null;
    const prevMin = i > 0 ? (state.events[i-1].time ? toMinutes(state.events[i-1].time, state.events[i-1].dayOffset) : null) : null;

    // Calculate duration to linked event
    let duration = "";
    if (ev.linkToEventId) {
      const linkedEvent = state.events.find(e => e.id === ev.linkToEventId);
      if (linkedEvent && linkedEvent.time && ev.time) {
        const linkedMin = toMinutes(linkedEvent.time, linkedEvent.dayOffset);
        duration = fmtHMDelta(diff(evMin, linkedMin));
      }
    }

    const time = evMin != null ? fmtTime(evMin) : "";
    const title = `"${ev.title.replace(/"/g, '""')}"`;
    const note = `"${(ev.note || '').replace(/"/g, '""')}"`;
    const dayStr = ev.dayOffset > 0 ? `+${ev.dayOffset}d` : "";
    const sincePrev = fmtHMDelta(diff(evMin, prevMin));
    const sinceRef1 = fmtHMDelta(diff(evMin, ref1Min));
    const sinceRef2 = fmtHMDelta(diff(evMin, ref2Min));
    const sinceRef3 = fmtHMDelta(diff(evMin, ref3Min));

    csv += `${i+1},"${time}",${title},${note},"${dayStr}","${duration}","${sincePrev}","${sinceRef1}","${sinceRef2}","${sinceRef3}"\n`;
  });

  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const filename = state.meta.identifier ? 
    `flight_timeline_${state.meta.identifier}_${new Date().toISOString().split('T')[0]}.csv` : 
    `timeline-${new Date().toISOString().split('T')[0]}.csv`;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  setStatus("CSV exported with flight information!");
  setTimeout(() => setStatus(""), 3000);
}

function copyMarkdown() {
  const ref1Min = toMinutes(state.refs.ref1, 0);
  const ref2Min = toMinutes(state.refs.ref2, 0);
  const ref3Min = toMinutes(state.refs.ref3, 0);

  let md = "# Flight Timeline Report\n\n";
  if (state.meta.identifier || state.meta.terminal || state.meta.gate) {
    md += "## Flight Information\n\n";
    if (state.meta.identifier) md += `**Flight Number**: ${state.meta.identifier}\n\n`;
    if (state.meta.terminal || state.meta.gate) {
      md += `**Location**: `;
      if (state.meta.terminal) md += `Terminal ${state.meta.terminal}`;
      if (state.meta.terminal && state.meta.gate) md += `, `;
      if (state.meta.gate) md += `Gate ${state.meta.gate}`;
      md += "\n\n";
    }
    if (state.meta.overview) md += `**Overview**: ${state.meta.overview}\n\n`;
  }

  md += "## Events\n\n";
  md += "| # | Time | Event | Duration | Since Previous | Since SCH Departure | Since Actual Departure | Since Tow Start |\n";
  md += "|---|------|-------|----------|----------------|---------------------|------------------------|----------------|\n";

  state.events.forEach((ev, i) => {
    const evMin = ev.time ? toMinutes(ev.time, ev.dayOffset) : null;
    const prevMin = i > 0 ? (state.events[i-1].time ? toMinutes(state.events[i-1].time, state.events[i-1].dayOffset) : null) : null;

    // Calculate duration to linked event
    let duration = "-";
    if (ev.linkToEventId) {
      const linkedEvent = state.events.find(e => e.id === ev.linkToEventId);
      if (linkedEvent && linkedEvent.time && ev.time) {
        const linkedMin = toMinutes(linkedEvent.time, linkedEvent.dayOffset);
        duration = fmtHMDelta(diff(evMin, linkedMin)) || "-";
      }
    }

    const time = evMin != null ? fmtTime(evMin) : "-";
    const title = escapeMd(ev.title || "-");
    const sincePrev = fmtHMDelta(diff(evMin, prevMin)) || "-";
    const sinceRef1 = fmtHMDelta(diff(evMin, ref1Min)) || "-";
    const sinceRef2 = fmtHMDelta(diff(evMin, ref2Min)) || "-";
    const sinceRef3 = fmtHMDelta(diff(evMin, ref3Min)) || "-";

    md += `| ${i+1} | ${time} | ${title} | ${duration} | ${sincePrev} | ${sinceRef1} | ${sinceRef2} | ${sinceRef3} |\n`;
  });

  navigator.clipboard.writeText(md).then(() => {
    setStatus("Markdown copied to clipboard!");
    setTimeout(() => setStatus(""), 3000);
  }).catch(err => {
    setStatus("Failed to copy: " + err.message, true);
    setTimeout(() => setStatus(""), 5000);
  });
}

// ========= View Toggle =========
let isCompactView = localStorage.getItem('compactView') === 'true';

function toggleView() {
  isCompactView = !isCompactView;
  localStorage.setItem('compactView', isCompactView);
  
  const table = document.getElementById('timelineTable');
  const btn = document.getElementById('viewToggleBtn');
  
  if (isCompactView) {
    table.classList.add('compact-view');
    btn.textContent = 'Detailed View';
  } else {
    table.classList.remove('compact-view');
    btn.textContent = 'Compact View';
  }
  
  setStatus(`Switched to ${isCompactView ? 'compact' : 'detailed'} view`);
  setTimeout(() => setStatus(""), 2000);
}

// Apply saved view preference on load
if (isCompactView) {
  document.getElementById('timelineTable').classList.add('compact-view');
  document.getElementById('viewToggleBtn').textContent = 'Detailed View';
}

// ========= PDF Export =========
function exportPdf() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  
  let y = 20;
  const lineHeight = 7;
  const pageWidth = doc.internal.pageSize.getWidth();
  
  // Title
  doc.setFontSize(18);
  doc.setFont(undefined, 'bold');
  doc.text('Flight Timeline Report', 14, y);
  y += lineHeight * 2;
  
  // Flight Information
  doc.setFontSize(12);
  if (state.meta.identifier || state.meta.terminal || state.meta.gate) {
    doc.text('Flight Information', 14, y);
    y += lineHeight;
    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    
    if (state.meta.identifier) {
      doc.text(`Flight Number: ${state.meta.identifier}`, 20, y);
      y += lineHeight;
    }
    if (state.meta.terminal || state.meta.gate) {
      let location = 'Location: ';
      if (state.meta.terminal) location += `Terminal ${state.meta.terminal}`;
      if (state.meta.terminal && state.meta.gate) location += ', ';
      if (state.meta.gate) location += `Gate ${state.meta.gate}`;
      doc.text(location, 20, y);
      y += lineHeight;
    }
    if (state.baseDate) {
      doc.text(`Date: ${state.baseDate}`, 20, y);
      y += lineHeight;
    }
    if (state.meta.overview) {
      const lines = doc.splitTextToSize(`Overview: ${state.meta.overview}`, pageWidth - 30);
      doc.text(lines, 20, y);
      y += lineHeight * lines.length;
    }
    y += lineHeight;
  }
  
  // Reference Times
  doc.setFontSize(12);
  doc.setFont(undefined, 'bold');
  doc.text('Reference Times', 14, y);
  y += lineHeight;
  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');
  
  if (state.refs.ref1) {
    doc.text(`SCH Departure: ${state.refs.ref1}`, 20, y);
    y += lineHeight;
  }
  if (state.refs.ref2) {
    doc.text(`Actual Departure: ${state.refs.ref2}`, 20, y);
    y += lineHeight;
  }
  if (state.refs.ref3) {
    doc.text(`Tow Start: ${state.refs.ref3}`, 20, y);
    y += lineHeight;
  }
  if (state.refs.ref4) {
    doc.text(`Tow End: ${state.refs.ref4}`, 20, y);
    y += lineHeight;
  }
  y += lineHeight;
  
  // Events Table
  doc.setFontSize(12);
  doc.setFont(undefined, 'bold');
  doc.text('Timeline Events', 14, y);
  y += lineHeight * 1.5;
  
  // Table headers
  doc.setFontSize(9);
  doc.setFont(undefined, 'bold');
  const headers = ['#', 'Time', 'Event', 'Duration', 'Since Prev', 'Since SCH', 'Since Actual'];
  const colWidths = [10, 20, 45, 22, 22, 22, 22];
  let x = 14;
  
  headers.forEach((h, i) => {
    doc.text(h, x, y);
    x += colWidths[i];
  });
  y += lineHeight;
  
  // Table rows
  doc.setFont(undefined, 'normal');
  doc.setFontSize(8);
  
  const ref1Min = toMinutes(state.refs.ref1, 0);
  const ref2Min = toMinutes(state.refs.ref2, 0);
  const ref3Min = toMinutes(state.refs.ref3, 0);
  
  state.events.forEach((ev, i) => {
    if (y > 270) {
      doc.addPage();
      y = 20;
    }
    
    const evMin = ev.time ? toMinutes(ev.time, ev.dayOffset) : null;
    const prevMin = i > 0 ? (state.events[i-1].time ? toMinutes(state.events[i-1].time, state.events[i-1].dayOffset) : null) : null;
    
    // Calculate duration to linked event
    let duration = '-';
    if (ev.linkToEventId) {
      const linkedEvent = state.events.find(e => e.id === ev.linkToEventId);
      if (linkedEvent && linkedEvent.time && ev.time) {
        const linkedMin = toMinutes(linkedEvent.time, linkedEvent.dayOffset);
        duration = fmtHMDelta(diff(evMin, linkedMin)) || '-';
      }
    }
    
    x = 14;
    const row = [
      `${i + 1}`,
      evMin != null ? fmtTime(evMin) : '-',
      ev.title || '-',
      duration,
      fmtHMDelta(diff(evMin, prevMin)) || '-',
      fmtHMDelta(diff(evMin, ref1Min)) || '-',
      fmtHMDelta(diff(evMin, ref2Min)) || '-'
    ];
    
    row.forEach((cell, j) => {
      const text = j === 2 ? doc.splitTextToSize(cell, colWidths[j] - 2) : [cell];
      doc.text(text, x, y);
      x += colWidths[j];
    });
    
    y += lineHeight;
  });
  
  // Save PDF
  const filename = state.meta.identifier ? 
    `flight_timeline_${state.meta.identifier}_${new Date().toISOString().split('T')[0]}.pdf` : 
    `timeline_${new Date().toISOString().split('T')[0]}.pdf`;
  
  doc.save(filename);
  setStatus("PDF exported successfully!");
  setTimeout(() => setStatus(""), 3000);
}

function setStatus(msg, isError = false) {
  statusMsg.textContent = msg;
  if (isError) {
    statusMsg.classList.add("error-text");
  } else {
    statusMsg.classList.remove("error-text");
  }
}

// ========= Charts =========
let timelineChart = null;
let durationsChart = null;
let delayChart = null;

function initCharts() {
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: true,
    plugins: {
      legend: {
        display: true,
        labels: {
          color: '#e9eeff'
        }
      }
    },
    scales: {
      x: {
        ticks: { color: '#a8b4ff' },
        grid: { color: '#23305c' }
      },
      y: {
        ticks: { color: '#a8b4ff' },
        grid: { color: '#23305c' }
      }
    }
  };

  const ctx1 = document.getElementById('timelineChart').getContext('2d');
  timelineChart = new Chart(ctx1, {
    type: 'bar',
    data: { labels: [], datasets: [] },
    options: {
      ...chartOptions,
      indexAxis: 'y',
      scales: {
        x: {
          ticks: { color: '#a8b4ff' },
          grid: { color: '#23305c' },
          title: {
            display: true,
            text: 'Time (minutes from midnight)',
            color: '#e9eeff'
          }
        },
        y: {
          ticks: { color: '#a8b4ff' },
          grid: { color: '#23305c' }
        }
      }
    }
  });

  const ctx2 = document.getElementById('durationsChart').getContext('2d');
  durationsChart = new Chart(ctx2, {
    type: 'bar',
    data: { labels: [], datasets: [] },
    options: {
      ...chartOptions,
      scales: {
        x: {
          ticks: { color: '#a8b4ff' },
          grid: { color: '#23305c' }
        },
        y: {
          ticks: { color: '#a8b4ff' },
          grid: { color: '#23305c' },
          title: {
            display: true,
            text: 'Minutes',
            color: '#e9eeff'
          }
        }
      }
    }
  });

  const ctx3 = document.getElementById('delayChart').getContext('2d');
  delayChart = new Chart(ctx3, {
    type: 'bar',
    data: { labels: [], datasets: [] },
    options: {
      ...chartOptions,
      scales: {
        x: {
          ticks: { color: '#a8b4ff' },
          grid: { color: '#23305c' }
        },
        y: {
          ticks: { color: '#a8b4ff' },
          grid: { color: '#23305c' },
          title: {
            display: true,
            text: 'Minutes',
            color: '#e9eeff'
          }
        }
      }
    }
  });
}

function drawTimeProgressChart() {
  const container = document.getElementById('timeProgressChart');
  if (!container) return;
  
  container.innerHTML = '';
  const canvas = document.createElement('div');
  canvas.className = 'timeline-canvas';
  
  // Draw hour markers (0-23)
  for (let h = 0; h < 24; h++) {
    const hourDiv = document.createElement('div');
    hourDiv.className = 'timeline-hour';
    hourDiv.style.left = `${(h / 24) * 100}%`;
    hourDiv.textContent = `${h.toString().padStart(2, '0')}:00`;
    canvas.appendChild(hourDiv);
  }
  
  // Draw reference times
  const refs = [
    { time: state.refs.ref1, label: 'SCH Dep', class: 'ref' },
    { time: state.refs.ref2, label: 'Actual Dep', class: 'actual' },
    { time: state.refs.ref3, label: 'Tow Start', class: 'ref' },
    { time: state.refs.ref4, label: 'Tow End', class: 'ref' }
  ];
  
  refs.forEach(ref => {
    if (ref.time) {
      const minutes = toMinutes(ref.time, 0);
      if (minutes !== null) {
        const eventDiv = document.createElement('div');
        eventDiv.className = `timeline-event ${ref.class}`;
        eventDiv.style.left = `${(minutes / 1440) * 100}%`;
        eventDiv.style.top = '20%';
        eventDiv.textContent = `${ref.label}: ${ref.time}`;
        eventDiv.title = `${ref.label}: ${ref.time}`;
        canvas.appendChild(eventDiv);
      }
    }
  });
  
  // Draw events
  state.events.forEach((ev, i) => {
    if (ev.time && ev.title) {
      const minutes = toMinutes(ev.time, ev.dayOffset);
      if (minutes !== null) {
        const eventDiv = document.createElement('div');
        eventDiv.className = 'timeline-event';
        eventDiv.style.left = `${Math.min(99, (minutes / 1440) * 100)}%`;
        eventDiv.style.top = '60%';
        eventDiv.style.backgroundColor = ev.color || '#2a6dfc';
        eventDiv.textContent = `${ev.title}: ${ev.time}`;
        eventDiv.title = `${ev.title}: ${ev.time}${ev.note ? ' - ' + ev.note : ''}`;
        canvas.appendChild(eventDiv);
      }
    }
  });
  
  container.appendChild(canvas);
}

function updateCharts() {
  if (!timelineChart || !durationsChart || !delayChart) return;
  
  const ref1Min = toMinutes(state.refs.ref1, 0);
  const ref2Min = toMinutes(state.refs.ref2, 0);
  
  const eventLabels = [];
  const eventTimes = [];
  const sincePrevTimes = [];
  const sinceSchDepTimes = [];
  const sinceActDepTimes = [];
  
  state.events.forEach((ev, i) => {
    if (ev.title && ev.time) {
      const evMin = toMinutes(ev.time, ev.dayOffset);
      const prevMin = i > 0 && state.events[i-1].time ? toMinutes(state.events[i-1].time, state.events[i-1].dayOffset) : null;
      
      eventLabels.push(ev.title);
      eventTimes.push(evMin);
      sincePrevTimes.push(prevMin !== null ? evMin - prevMin : 0);
      sinceSchDepTimes.push(ref1Min !== null ? evMin - ref1Min : null);
      sinceActDepTimes.push(ref2Min !== null ? evMin - ref2Min : null);
    }
  });
  
  timelineChart.data.labels = eventLabels;
  timelineChart.data.datasets = [{
    label: 'Event Time',
    data: eventTimes,
    backgroundColor: '#2a6dfc',
    borderColor: '#4285F4',
    borderWidth: 1
  }];
  timelineChart.update();
  
  durationsChart.data.labels = eventLabels;
  durationsChart.data.datasets = [{
    label: 'Since Previous (min)',
    data: sincePrevTimes,
    backgroundColor: '#3ed18c',
    borderColor: '#34A853',
    borderWidth: 1
  }];
  durationsChart.update();
  
  const delayLabels = [];
  const delayData = [];
  
  if (ref1Min !== null && ref2Min !== null) {
    delayLabels.push('Departure Delay');
    delayData.push(ref2Min - ref1Min);
  }
  
  eventLabels.forEach((label, i) => {
    if (sinceSchDepTimes[i] !== null) {
      delayLabels.push(label + ' vs SCH');
      delayData.push(sinceSchDepTimes[i]);
    }
  });
  
  delayChart.data.labels = delayLabels;
  delayChart.data.datasets = [{
    label: 'Delay/Difference (min)',
    data: delayData,
    backgroundColor: delayData.map(d => d >= 0 ? '#ffb84d' : '#3ed18c'),
    borderColor: delayData.map(d => d >= 0 ? '#e2952a' : '#2b9b66'),
    borderWidth: 1
  }];
  delayChart.update();
}

// ========= Toggle Guidelines =========
const toggleGuidelinesBtn = document.getElementById("toggleGuidelinesBtn");
const guidelinesContent = document.getElementById("guidelinesContent");

toggleGuidelinesBtn.addEventListener("click", () => {
  const isHidden = guidelinesContent.style.display === "none";
  guidelinesContent.style.display = isHidden ? "block" : "none";
  toggleGuidelinesBtn.textContent = isHidden ? "Hide" : "Show";
});

// ========= Initialize =========
updateRefColumns();
recalc();

if (typeof Chart !== 'undefined') {
  initCharts();
}

const autoLoad = localStorage.getItem("timelineState");
if (autoLoad) {
  loadState();
}

// ========= Service Worker Registration =========
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then(registration => {
        console.log('ServiceWorker registered:', registration.scope);
      })
      .catch(err => {
        console.log('ServiceWorker registration failed:', err);
      });
  });
}
