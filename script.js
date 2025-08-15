document.addEventListener("DOMContentLoaded", function () {
  const SCENARIO = {
    start: "start",
    nodes: {
      start: {
        id: "start",
        text: "Du skal nu lave en ny adgangskode til din e-mail.",
        hint: "Vælg din tilgang til adgangskoden.",
        choices: [
          { label: "Bruger min fødselsdag", to: "A", consequence: "Nem at gætte → høj risiko." },
          { label: "Finder selv på kode med ord og tal", to: "B", consequence: "Fin start, men fristelsen for genbrug er stor." },
          { label: "Bruger en automatisk genereret kode", to: "C", consequence: "Meget stærk, men kan være svær at huske." }
        ]
      },
      A: {
        id: "A",
        text: "Du får en besked om, at din adgangskode optræder i et datalæk.",
        hint: "Hvad gør du nu?",
        choices: [
          { label: "Ignorer advarsel", to: "END_EASY", consequence: "Sandsynlig kontoovertagelse." },
          { label: "Skifter til en anden simpel kode", to: "END_MEDIUM", consequence: "En anelse bedre, men stadig udsat." }
        ]
      },
      B: {
        id: "B",
        text: "Overvejer du at genbruge koden til Facebook?",
        hint: "Genbrug gør dig sårbar for domino-angreb.",
        choices: [
          { label: "Genbruger koden til flere konti", to: "END_MEDIUM", consequence: "Et brud ét sted rammer flere konti." },
          { label: "Laver en ny, unik kode", to: "B_2FA", consequence: "Stærkere praksis. Næste skridt: ekstra beskyttelse." }
        ]
      },
      B_2FA: {
        id: "B_2FA",
        text: "Vil du slå 2-trins-godkendelse til på e-mailen?",
        hint: "2-trins-godkendelse stopper de fleste forsøg, selv ved kode-læk.",
        choices: [
          { label: "Ja, slå 2-trins-godkendelse til", to: "END_HARD", consequence: "Markant øget sikkerhed." },
          { label: "Nej, springer over", to: "END_MEDIUM", consequence: "Ok sikkerhed, men sårbar ved læk." }
        ]
      },
      C: {
        id: "C",
        text: "Du bruger en stærk, automatisk genereret kode. Hvor vil du gemme den?",
        hint: "En kode-app (password manager) reducerer risikoen for genbrug.",
        choices: [
          { label: "Gemmer den i en kode-app + slår 2-trins-godkendelse til", to: "END_HARD", consequence: "Maksimal beskyttelse." },
          { label: "Gemmer den i en kode-app (uden 2-trins-godkendelse)", to: "END_MEDIUM", consequence: "Godt, men ikke optimalt." }
        ]
      }
    },
    endings: {
      END_EASY: {
        id: "END_EASY",
        level: "easy",
        title: "Nem slutning",
        summary: "Kontoen bliver sandsynligvis kompromitteret pga. svag eller lækket kode.",
        tips: [
          "Undgå personlige oplysninger i koder.",
          "Skift straks lækkede koder og aktivér 2-trins-godkendelse."
        ]
      },
      END_MEDIUM: {
        id: "END_MEDIUM",
        level: "medium",
        title: "Middel slutning",
        summary: "Du har nogenlunde sikkerhed, men mangler stadig unikke koder og 2-trins-godkendelse.",
        tips: [
          "Brug unikke koder til hver tjeneste.",
          "Aktivér 2-trins-godkendelse hvor det er muligt."
        ]
      },
      END_HARD: {
        id: "END_HARD",
        level: "hard",
        title: "Svær slutning",
        summary: "Du følger bedste praksis med stærke, unikke koder, kode-app og 2-trins-godkendelse.",
        tips: [
          "Hold din adgangskode stærk og hemmelig.",
          "Tjek jævnligt for læk i dine konti."
        ]
      }
    }
  };

  const STORAGE_KEY = "pwScenarioRun";
  let state = { current: SCENARIO.start, path: [] };

  function saveToStorage() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }
  function loadFromStorage() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    try { state = JSON.parse(raw); return true; } catch { return false; }
  }

  const situationCard = document.getElementById("situationCard");
  const progressEl    = document.getElementById("progress");
  const endPanel      = document.getElementById("endPanel");

  function render() {
    if (state.current.indexOf("END_") === 0) renderEnding();
    else renderNode();
    renderPath();
  }

  function renderNode() {
    const node = SCENARIO.nodes[state.current];
    if (!node) return;

    let html = '<div class="situation">' + node.text + '</div>';
    html += '<p class="hint">' + (node.hint || "") + '</p>';
    html += '<div class="choices">';
    for (let i = 0; i < node.choices.length; i++) {
      const c = node.choices[i];
      html += '<button class="choice" data-to="' + c.to + '" data-label="' + encodeURIComponent(c.label) + '" data-cons="' + encodeURIComponent(c.consequence || "") + '">';
      html += c.label;
      html += '<div class="consequence">' + (c.consequence || "") + '</div>';
      html += '</button>';
    }
    html += '</div>';

    situationCard.innerHTML = html;

    const btns = situationCard.querySelectorAll(".choice");
    for (let i = 0; i < btns.length; i++) {
      btns[i].addEventListener("click", function () {
        const to = this.getAttribute("data-to");
        const label = decodeURIComponent(this.getAttribute("data-label"));
        const consequence = decodeURIComponent(this.getAttribute("data-cons"));
        choose(to, label, consequence);
      });
    }

    endPanel.innerHTML = "";
  }

  function renderEnding() {
    const end = SCENARIO.endings[state.current];
    if (!end) return;
    const levelClass = end.level === "easy" ? "easy" : (end.level === "hard" ? "hard" : "medium");

    let html = '<div class="endcard ' + levelClass + '">';
    html += '<p class="endTitle"><span class="tag ' + levelClass + '">' + end.title + '</span></p>';
    html += '<p>' + end.summary + '</p>';
    html += '<ul class="small">';
    for (let i = 0; i < end.tips.length; i++) html += '<li>' + end.tips[i] + '</li>';
    html += '</ul>';
    html += '<div style="margin-top:10px"><button class="btn" id="againBtn">Start forfra</button></div>';
    html += '</div>';

    situationCard.innerHTML = html;

    let table = '<h4 style="margin:12px 0 6px">Oversigt over dine valg</h4>';
    table += '<table><thead><tr><th>Trin</th><th>Valg</th><th>Konsekvens</th><th>Tid</th></tr></thead><tbody>';
    for (let i = 0; i < state.path.length; i++) {
      const p = state.path[i];
      table += '<tr><td>' + (i + 1) + '</td><td>' + p.choiceLabel + '</td><td>' + (p.consequence || "") + '</td><td>' + new Date(p.at).toLocaleString() + '</td></tr>';
    }
    table += '</tbody></table>';
    endPanel.innerHTML = table;

    const againBtn = document.getElementById("againBtn");
    if (againBtn) againBtn.addEventListener("click", restart);
  }

  function renderPath() {
    let html = "";
    for (let i = 0; i < state.path.length; i++) {
      const p = state.path[i];
      html += '<div class="crumb"><span class="dot"></span><div><div><strong>Trin ' + (i + 1) + ':</strong> ' + p.choiceLabel + '</div><div class="small">' + (p.consequence || "") + '</div></div><span class="line"></span></div>';
    }
    progressEl.innerHTML = html;
  }

  function choose(to, label, consequence) {
    state.path.push({ nodeId: state.current, choiceLabel: label, consequence: consequence, at: new Date().toISOString() });
    state.current = to;
    saveToStorage();
    render();
  }
  function undo() {
    if (state.path.length === 0) return;
    const last = state.path.pop();
    state.current = last.nodeId;
    saveToStorage();
    render();
  }
  function restart() {
    state = { current: SCENARIO.start, path: [] };
    saveToStorage();
    render();
  }
  function loadRun() {
    if (!loadFromStorage()) { alert("Ingen gemt data fundet."); return; }
    render();
  }
  function exportJSON() {
    const payload = {
      scenarioVersion: 1,
      finished: state.current.indexOf("END_") === 0,
      end: state.current.indexOf("END_") === 0 ? SCENARIO.endings[state.current] : null,
      path: state.path
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {type: "application/json"});
    const a = document.createElement("a");
    const ts = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15);
    a.href = URL.createObjectURL(blob);
    a.download = "adgangskode-scenario-run-" + ts + ".json";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 100);
  }

  const btnRestart = document.getElementById("restart");
  const btnUndoTop = document.getElementById("undo");
  const btnUndoBot = document.getElementById("undoBottom");
  const btnUndoInside = document.getElementById("undoInside");
  const btnRestartInside = document.getElementById("restartInside");
  const btnLoad = document.getElementById("load");
  const btnExport = document.getElementById("exportBtn");
  const btnToggle = document.getElementById("toggleProgress");

  if (btnRestart) btnRestart.addEventListener("click", restart);
  if (btnUndoTop) btnUndoTop.addEventListener("click", undo);
  if (btnUndoBot) btnUndoBot.addEventListener("click", undo);
  if (btnUndoInside) btnUndoInside.addEventListener("click", undo);
  if (btnRestartInside) btnRestartInside.addEventListener("click", restart);
  if (btnLoad) btnLoad.addEventListener("click", loadRun);
  if (btnExport) btnExport.addEventListener("click", exportJSON);
  if (btnToggle) btnToggle.addEventListener("click", function () {
    const visible = progressEl.classList.toggle("is-visible");
    this.textContent = visible ? "Skjul min rute" : "Vis min rute";
  });

  document.addEventListener("keydown", function (e) {
    const t = (e.target && e.target.tagName || "").toLowerCase();
    if (t === "input" || t === "textarea") return;
    if (!/^[123]$/.test(e.key)) return;
    const idx = parseInt(e.key, 10) - 1;
    const btns = situationCard.querySelectorAll(".choice");
    if (btns[idx]) btns[idx].click();
  });

  window.addEventListener("beforeunload", saveToStorage);
  if (loadFromStorage()) render(); else render();
});
