document.addEventListener("DOMContentLoaded", () => {
  // DOM Elements
  const brandHomeLink = document.getElementById("brandHomeLink");
  const ipInput = document.getElementById("ipInput");
  const cidrSelect = document.getElementById("cidrSelect");
  const maskSelect = document.getElementById("maskSelect");
  const btnCalculate = document.getElementById("btnCalculate");
  const btnRandom = document.getElementById("btnRandom");

  const summaryTableBody = document.getElementById("summaryTableBody");
  const ipClassBadge = document.getElementById("ipClassBadge");
  const binaryGridContainer = document.getElementById("binaryGridContainer");
  const bitInspector = document.getElementById("bitInspector");
  const tutorStepsContainer = document.getElementById("tutorStepsContainer");
  const possibleNetworksTitle = document.getElementById("possibleNetworksTitle");
  const possibleNetworksMeta = document.getElementById("possibleNetworksMeta");
  const possibleNetworksBody = document.getElementById("possibleNetworksBody");

  // Interactive Concept Modal
  const conceptModalEl = document.getElementById("conceptModal");
  const conceptModal = window.bootstrap ? new bootstrap.Modal(conceptModalEl) : null;
  const conceptTitle = document.getElementById("conceptTitle");
  const conceptCategory = document.getElementById("conceptCategory");
  const conceptDesc = document.getElementById("conceptDesc");
  const conceptExample = document.getElementById("conceptExample");
  let lastModalTrigger = null;

  if (conceptModalEl) {
    conceptModalEl.addEventListener("hidden.bs.modal", () => {
      if (lastModalTrigger && typeof lastModalTrigger.focus === "function") {
        lastModalTrigger.focus();
      }
    });
  }

  // Mode & Theme Controls
  const btnModeCalc = document.getElementById("btnModeCalc");
  const btnModeQuiz = document.getElementById("btnModeQuiz");
  const btnModeGuide = document.getElementById("btnModeGuide");
  const calculatorView = document.getElementById("calculatorView");
  const quizView = document.getElementById("quizView");
  const guideView = document.getElementById("guideView");
  const btnThemeToggle = document.getElementById("btnThemeToggle");
  const themeIcon = document.getElementById("themeIcon");

  // Glossary Elements
  const glossarySearch = document.getElementById("glossarySearch");
  const glossaryCardsContainer = document.getElementById("glossaryCardsContainer");

  // Quiz Elements
  const quizPromptIp = document.getElementById("quizPromptIp");
  const quizScoreBadge = document.getElementById("quizScoreBadge");
  const btnNewQuestion = document.getElementById("btnNewQuestion");
  const quizForm = document.getElementById("quizForm");
  const btnInspectInTutor = document.getElementById("btnInspectInTutor");

  let currentCalcData = null;

  let quizState = {
    currentSolution: null,
    correctCount: 0,
    attemptCount: 0,
    scoredCurrent: false,
  };

  const defaultInspectorHTML = `
    <i class="bi bi-cursor-fill text-primary"></i>
    <span>Hover or tap any bit above to highlight its vertical bitwise <code>AND</code> column and inspect its place value.</span>`;

  // Show interactive term explanation modal dialog
  function showConceptExplanation(termKey, triggerEl = null) {
    const concept = ConceptsData.getByKey(termKey);
    if (!concept || !conceptModal) return;

    lastModalTrigger = triggerEl;
    conceptTitle.textContent = concept.title;
    conceptCategory.textContent = concept.category;
    conceptDesc.textContent = concept.shortDesc;
    conceptExample.innerHTML = currentCalcData
      ? `<span class="text-primary fw-semibold">Live Example:</span> ${concept.liveExample(currentCalcData)}`
      : `<span class="text-primary fw-semibold">Example:</span> ${concept.staticExample}`;

    conceptModal.show();
  }

  function bindTermHelpButtons(root = document) {
    root.querySelectorAll(".term-help-btn").forEach((btn) => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = "true";
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        showConceptExplanation(btn.dataset.term, btn);
      });
    });
  }

  // Populate CIDR (/1 to /32) and Subnet Mask dropdowns
  function initDropdowns() {
    for (let cidr = 1; cidr <= 32; cidr++) {
      const maskStr = SubnetMath.intToIp(SubnetMath.cidrToMaskInt(cidr));

      const optCidr = document.createElement("option");
      optCidr.value = cidr;
      optCidr.textContent = `/${cidr}`;
      if (cidr === 28) optCidr.selected = true;
      cidrSelect.appendChild(optCidr);

      const optMask = document.createElement("option");
      optMask.value = cidr;
      optMask.textContent = maskStr;
      if (cidr === 28) optMask.selected = true;
      maskSelect.appendChild(optMask);
    }
  }

  function renderSummary(data) {
    ipClassBadge.innerHTML = `<span>${data.classInfo.ipClass} • ${data.classInfo.scope}</span><i class="bi bi-question-circle-fill ms-1 text-primary"></i>`;

    const rows = [
      ["Network Address", `${data.network}/${data.cidr}`, "networkAddress"],
      ["Usable Host Range", `${data.firstHost} — ${data.lastHost}`, "usableRange"],
      [data.cidr === 31 ? "Second Endpoint (/31)" : "Broadcast Address", data.broadcast, "broadcastAddress"],
      ["Subnet Mask", data.mask, "subnetMask"],
      ["Wildcard Mask", data.wildcard, "wildcardMask"],
      [
        "Usable / Total Hosts",
        `${data.usableHosts.toLocaleString()} / ${data.totalAddresses.toLocaleString()}`,
        "usableTotalHosts",
      ],
      [
        "Network / Host Bits",
        `${data.cidr} network bits • ${data.hostBits} host bits`,
        "networkHostBits",
      ],
    ];

    summaryTableBody.innerHTML = rows
      .map(
        ([label, value, termKey]) => `
        <tr>
          <td class="text-secondary small fw-semibold ps-3">
            <span>${label}</span>
            <button type="button" class="btn btn-link btn-sm p-0 ms-1 term-help-btn" data-term="${termKey}" title="Explain ${label}">
              <i class="bi bi-question-circle"></i>
            </button>
          </td>
          <td class="font-monospace fw-semibold text-end pe-3">
            <span>${value}</span>
            <button class="btn btn-link btn-sm text-secondary p-0 ms-2 copy-btn" data-copy="${value}" title="Copy">
              <i class="bi bi-clipboard"></i>
            </button>
          </td>
        </tr>`
      )
      .join("");

    bindTermHelpButtons(summaryTableBody);

    document.querySelectorAll(".copy-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const icon = btn.querySelector("i");
        try {
          if (!navigator.clipboard || !navigator.clipboard.writeText) {
            throw new Error("Clipboard API unavailable");
          }
          await navigator.clipboard.writeText(btn.dataset.copy);
          icon.className = "bi bi-check2 text-success";
        } catch {
          icon.className = "bi bi-exclamation-circle text-danger";
        }
        setTimeout(() => (icon.className = "bi bi-clipboard"), 1200);
      });
    });
  }

  function renderBinaryGrid(data) {
    const bitWeights = [128, 64, 32, 16, 8, 4, 2, 1];

    function buildWeightHeaderRow() {
      let html = `<tr><td class="fw-semibold small text-secondary text-nowrap pe-2 binary-label-cell">
        Place Value
        <button type="button" class="btn btn-link btn-sm p-0 ms-1 term-help-btn" data-term="placeValue" title="Explain Place Values">
          <i class="bi bi-question-circle"></i>
        </button>
      </td><td class="binary-grid-cell"><div class="octet-grid-2x2">`;
      for (let col = 0; col < 2; col++) {
        html += `<div class="octet-weight-group">`;
        for (let b = 0; b < 8; b++) {
          html += `<span class="bit-weight-box">${bitWeights[b]}</span>`;
        }
        html += `</div>`;
      }
      html += `</div></td></tr>`;
      return html;
    }

    function buildRow(label, octets, termKey) {
      let html = `<tr><td class="fw-semibold small text-nowrap pe-2 binary-label-cell">
        ${label}
        <button type="button" class="btn btn-link btn-sm p-0 ms-1 term-help-btn" data-term="${termKey}" title="Explain ${label}">
          <i class="bi bi-question-circle"></i>
        </button>
      </td><td class="binary-grid-cell"><div class="octet-grid-2x2">`;

      octets.forEach((octetStr, octetIdx) => {
        html += `<div class="octet-group">`;
        for (let b = 0; b < 8; b++) {
          const bitIndex = octetIdx * 8 + b;
          const bitVal = octetStr[b];
          let roleClass = "bit-host";
          let roleName = "Host Bit";

          if (bitIndex < data.cidr) {
            if (bitIndex < data.classInfo.defaultPrefix) {
              roleClass = "bit-net";
              roleName = "Network Bit";
            } else {
              roleClass = "bit-sub";
              roleName = "Borrowed (Subnet) Bit";
            }
          }

          const ipBit = data.ipBinOctets[octetIdx][b];
          const maskBit = data.maskBinOctets[octetIdx][b];
          const netBit = data.netBinOctets[octetIdx][b];

          html += `<span class="bit-box ${roleClass}"
            tabindex="0"
            role="button"
            aria-label="${label}, Bit ${bitIndex + 1}, Octet ${octetIdx + 1}, Value ${bitVal}"
            data-bit-pos="${bitIndex + 1}"
            data-octet="${octetIdx + 1}"
            data-weight="${bitWeights[b]}"
            data-role="${roleName}"
            data-op="${ipBit} AND ${maskBit} = ${netBit}">${bitVal}</span>`;
        }
        html += `</div>`;
      });

      html += `</div></td></tr>`;
      return html;
    }

    binaryGridContainer.innerHTML = `
      <table class="table table-borderless align-middle mb-0 binary-table">
        <tbody>
          ${buildWeightHeaderRow()}
          ${buildRow("IPv4 Address", data.ipBinOctets, "ipv4")}
          ${buildRow("Subnet Mask", data.maskBinOctets, "subnetMask")}
          ${buildRow("Network ID (AND)", data.netBinOctets, "bitwiseAnd")}
        </tbody>
      </table>`;

    bindTermHelpButtons(binaryGridContainer);

    let lockedBitPos = null;

    const highlightColumn = (el) => {
      binaryGridContainer
        .querySelectorAll(".bit-box.bit-active")
        .forEach((b) => b.classList.remove("bit-active"));

      const pos = el.dataset.bitPos;
      binaryGridContainer
        .querySelectorAll(`.bit-box[data-bit-pos="${pos}"]`)
        .forEach((b) => b.classList.add("bit-active"));

      bitInspector.innerHTML = `
        <i class="bi bi-info-circle-fill text-primary"></i>
        <span>
          <strong>Bit #${el.dataset.bitPos}</strong> (Octet ${el.dataset.octet}, Place Value <code>${el.dataset.weight}</code>) •
          <span class="fw-semibold">${el.dataset.role}</span> •
          Bitwise Op: <code>${el.dataset.op}</code>
        </span>`;
    };

    const clearGlow = () => {
      binaryGridContainer
        .querySelectorAll(".bit-box.bit-active")
        .forEach((b) => b.classList.remove("bit-active"));
      bitInspector.innerHTML = defaultInspectorHTML;
    };

    binaryGridContainer.querySelectorAll(".bit-box").forEach((el) => {
      el.addEventListener("mouseenter", () => highlightColumn(el));
      el.addEventListener("mouseleave", () => {
        if (lockedBitPos) {
          const lockedEl = binaryGridContainer.querySelector(`.bit-box[data-bit-pos="${lockedBitPos}"]`);
          if (lockedEl) highlightColumn(lockedEl);
        } else {
          clearGlow();
        }
      });
      el.addEventListener("focus", () => highlightColumn(el));
      el.addEventListener("blur", () => {
        if (!lockedBitPos) clearGlow();
      });
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        if (lockedBitPos === el.dataset.bitPos) {
          lockedBitPos = null;
          clearGlow();
        } else {
          lockedBitPos = el.dataset.bitPos;
          highlightColumn(el);
        }
      });
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          el.click();
        }
      });
    });
  }

  function renderTutorSteps(data) {
    const steps = TutorEngine.generateSteps(data);
    tutorStepsContainer.innerHTML = steps
      .map(
        (s) => `
        <div class="col-12">
          <div class="step-card p-3">
            <h6 class="fw-bold mb-1">
              <span class="badge text-bg-primary me-2">Step ${s.step}</span>${s.title}
            </h6>
            <div class="small text-body-secondary">${s.body}</div>
          </div>
        </div>`
      )
      .join("");
  }

  function renderPossibleNetworks(data) {
    const info = SubnetMath.getPossibleNetworks(data);
    possibleNetworksTitle.innerHTML = `<i class="bi bi-list-ul me-2 text-primary"></i>All ${info.totalSubnets.toLocaleString()} of the Possible /${data.cidr} Networks for ${info.parentLabel}`;
    possibleNetworksMeta.textContent = info.truncated
      ? `Showing #${info.windowStart.toLocaleString()}–#${info.windowEnd.toLocaleString()} of ${info.totalSubnets.toLocaleString()}`
      : `${info.totalSubnets.toLocaleString()} subnet(s)`;

    possibleNetworksBody.innerHTML = info.subnets
      .map(
        (row) => `
        <tr class="network-row-clickable ${row.isCurrent ? "table-primary fw-bold" : ""}"
            tabindex="0"
            role="button"
            aria-label="Load subnet ${row.network}/${data.cidr}"
            data-network="${row.network}"
            title="Click or press Enter to load ${row.network}/${data.cidr}">
          <td class="ps-3 text-secondary">${row.index}</td>
          <td>
            ${row.network}
            ${row.isCurrent ? '<span class="badge bg-primary ms-2">Current</span>' : ""}
          </td>
          <td>${row.range}</td>
          <td class="pe-3">${row.broadcast}</td>
        </tr>`
      )
      .join("");

    possibleNetworksBody.querySelectorAll(".network-row-clickable").forEach((tr) => {
      const loadRow = () => {
        ipInput.value = tr.dataset.network;
        runCalculation();
        window.scrollTo({ top: 0, behavior: "smooth" });
      };
      tr.addEventListener("click", loadRow);
      tr.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          loadRow();
        }
      });
    });

    // Center the active Current row inside the scroll container without moving the outer window
    const scrollContainer = possibleNetworksBody.closest(".possible-networks-scroll");
    const activeRow = possibleNetworksBody.querySelector("tr.table-primary");
    if (scrollContainer && activeRow) {
      scrollContainer.scrollTop = Math.max(
        0,
        activeRow.offsetTop - scrollContainer.clientHeight / 2 + activeRow.offsetHeight / 2
      );
    }
  }

  function renderGlossary(filterText = "") {
    const query = filterText.trim().toLowerCase();
    const items = ConceptsData.getAll().filter(
      (c) =>
        !query ||
        c.title.toLowerCase().includes(query) ||
        c.category.toLowerCase().includes(query) ||
        c.shortDesc.toLowerCase().includes(query)
    );

    if (items.length === 0) {
      glossaryCardsContainer.innerHTML = "";
      const emptyCol = document.createElement("div");
      emptyCol.className = "col-12 text-center text-secondary py-4";
      emptyCol.append("No matching subnetting concepts found for \"");
      const strongQuery = document.createElement("strong");
      strongQuery.textContent = filterText;
      emptyCol.append(strongQuery, "\".");
      glossaryCardsContainer.appendChild(emptyCol);
      return;
    }

    glossaryCardsContainer.innerHTML = items
      .map(
        (c) => `
        <div class="col-md-6">
          <div class="glossary-card h-100 p-3 shadow-sm d-flex flex-column justify-content-between">
            <div>
              <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
                <h6 class="fw-bold mb-0">${c.title}</h6>
                <span class="badge rounded-pill class-scope-badge">${c.category}</span>
              </div>
              <p class="small text-body-secondary mb-3">${c.shortDesc}</p>
            </div>
            <div class="p-2 px-3 rounded concept-example-box font-monospace small">
              <span class="text-primary fw-semibold">Example:</span> ${
                currentCalcData ? c.liveExample(currentCalcData) : c.staticExample
              }
            </div>
          </div>
        </div>`
      )
      .join("");
  }

  function runCalculation() {
    let ipVal = ipInput.value.trim();
    if (ipVal.includes("/")) {
      const [rawIp, rawPrefix] = ipVal.split("/");
      const parsedCidr = Number(rawPrefix);
      if (
        SubnetMath.isValidIp(rawIp) &&
        /^(0|[1-9]\d?)$/.test(rawPrefix) &&
        parsedCidr >= 1 &&
        parsedCidr <= 32
      ) {
        ipVal = rawIp.trim();
        ipInput.value = ipVal;
        cidrSelect.value = String(parsedCidr);
        maskSelect.value = String(parsedCidr);
      }
    }

    if (!SubnetMath.isValidIp(ipVal)) {
      ipInput.classList.add("is-invalid");
      return;
    }
    ipInput.classList.remove("is-invalid");

    const cidr = parseInt(cidrSelect.value, 10);
    const result = SubnetMath.calculate(ipVal, cidr);
    currentCalcData = result;

    renderSummary(result);
    renderBinaryGrid(result);
    renderTutorSteps(result);
    renderPossibleNetworks(result);
    renderGlossary(glossarySearch.value);
  }

  // Event Listeners
  cidrSelect.addEventListener("change", () => {
    maskSelect.value = cidrSelect.value;
    runCalculation();
  });

  maskSelect.addEventListener("change", () => {
    cidrSelect.value = maskSelect.value;
    runCalculation();
  });

  btnCalculate.addEventListener("click", runCalculation);
  ipInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") runCalculation();
  });

  btnRandom.addEventListener("click", () => {
    const presets = [
      ["10.24.196.77", 19],
      ["172.16.88.201", 22],
      ["192.168.50.142", 26],
      ["192.168.1.99", 28],
      ["10.0.5.33", 27],
      ["172.31.255.14", 30],
    ];
    const [randIp, randCidr] = presets[Math.floor(Math.random() * presets.length)];
    ipInput.value = randIp;
    cidrSelect.value = randCidr;
    maskSelect.value = randCidr;
    runCalculation();
  });

  glossarySearch.addEventListener("input", () => {
    renderGlossary(glossarySearch.value);
  });

  // Theme Toggle with localStorage persistence
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-bs-theme", theme);
    themeIcon.className = theme === "dark" ? "bi bi-sun-fill" : "bi bi-moon-stars-fill";
  }

  try {
    const savedTheme = localStorage.getItem("subnetTutorTheme");
    if (savedTheme === "light" || savedTheme === "dark") {
      applyTheme(savedTheme);
    }
  } catch {}

  btnThemeToggle.addEventListener("click", () => {
    const isDark = document.documentElement.getAttribute("data-bs-theme") === "dark";
    const nextTheme = isDark ? "light" : "dark";
    applyTheme(nextTheme);
    try {
      localStorage.setItem("subnetTutorTheme", nextTheme);
    } catch {}
  });

  // Mode Switching
  function setActiveTab(activeBtn, activeSection) {
    [btnModeCalc, btnModeQuiz, btnModeGuide].forEach((btn) => {
      btn.classList.remove("active");
      btn.setAttribute("aria-pressed", "false");
    });
    [calculatorView, quizView, guideView].forEach((sec) => sec.classList.add("d-none"));

    activeBtn.classList.add("active");
    activeBtn.setAttribute("aria-pressed", "true");
    activeSection.classList.remove("d-none");
  }

  brandHomeLink.addEventListener("click", (e) => {
    e.preventDefault();
    setActiveTab(btnModeCalc, calculatorView);
  });

  btnModeCalc.addEventListener("click", () => setActiveTab(btnModeCalc, calculatorView));

  btnModeQuiz.addEventListener("click", () => {
    setActiveTab(btnModeQuiz, quizView);
    if (!quizState.currentSolution) generateQuizQuestion();
  });

  btnModeGuide.addEventListener("click", () => {
    setActiveTab(btnModeGuide, guideView);
    renderGlossary(glossarySearch.value);
  });

  // Practice Quiz Logic
  function generateQuizQuestion() {
    const prefixes = [
      [192, 168, Math.floor(Math.random() * 255)],
      [172, 16 + Math.floor(Math.random() * 16), Math.floor(Math.random() * 255)],
      [10, Math.floor(Math.random() * 255), Math.floor(Math.random() * 255)],
    ];
    const base = prefixes[Math.floor(Math.random() * prefixes.length)];
    const cidr = 24 + Math.floor(Math.random() * 7);
    const blockSize = Math.pow(2, 32 - cidr);
    const subnetOffset = Math.floor(Math.random() * (256 / blockSize)) * blockSize;
    const hostOffset = 1 + Math.floor(Math.random() * (blockSize - 2));
    const lastOctet = subnetOffset + hostOffset;
    const ip = `${base[0]}.${base[1]}.${base[2]}.${lastOctet}`;

    quizState.currentSolution = SubnetMath.calculate(ip, cidr);
    quizState.scoredCurrent = false;
    quizPromptIp.textContent = `${ip} /${cidr}`;

    const netPrefix = `${base[0]}.${base[1]}.${base[2]}`;
    const placeholderMap = {
      ansNetwork: `e.g. ${netPrefix}.0`,
      ansBroadcast: `e.g. ${netPrefix}.255`,
      ansFirstHost: `e.g. ${netPrefix}.1`,
      ansLastHost: `e.g. ${netPrefix}.254`,
    };

    ["ansNetwork", "ansBroadcast", "ansFirstHost", "ansLastHost"].forEach((id) => {
      const el = document.getElementById(id);
      el.value = "";
      el.placeholder = placeholderMap[id];
      el.classList.remove("is-valid", "is-invalid");
    });
    ["hintNetwork", "hintBroadcast", "hintFirstHost", "hintLastHost"].forEach((id) => {
      document.getElementById(id).textContent = "";
    });
    btnInspectInTutor.classList.add("d-none");
  }

  quizForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const sol = quizState.currentSolution;
    if (!sol) return;

    const checks = [
      {
        inputId: "ansNetwork",
        hintId: "hintNetwork",
        expected: sol.network,
        hint: `Bitwise AND of IP and /${sol.cidr} mask gives ${sol.network}`,
      },
      {
        inputId: "ansBroadcast",
        hintId: "hintBroadcast",
        expected: sol.broadcast,
        hint: `Setting all ${sol.hostBits} host bits to 1 gives ${sol.broadcast}`,
      },
      {
        inputId: "ansFirstHost",
        hintId: "hintFirstHost",
        expected: sol.firstHost,
        hint: `Network ID + 1 = ${sol.firstHost}`,
      },
      {
        inputId: "ansLastHost",
        hintId: "hintLastHost",
        expected: sol.lastHost,
        hint: `Broadcast Address − 1 = ${sol.lastHost}`,
      },
    ];

    let allCorrect = true;
    checks.forEach(({ inputId, hintId, expected, hint }) => {
      const inputEl = document.getElementById(inputId);
      const hintEl = document.getElementById(hintId);
      if (inputEl.value.trim() === expected) {
        inputEl.classList.remove("is-invalid");
        inputEl.classList.add("is-valid");
        hintEl.innerHTML = `<span class="text-success"><i class="bi bi-check-circle me-1"></i>Correct!</span>`;
      } else {
        allCorrect = false;
        inputEl.classList.remove("is-valid");
        inputEl.classList.add("is-invalid");
        hintEl.innerHTML = `<span class="text-danger"><i class="bi bi-x-circle me-1"></i>${hint}</span>`;
      }
    });

    if (!quizState.scoredCurrent) {
      quizState.attemptCount++;
      if (allCorrect) quizState.correctCount++;
      quizState.scoredCurrent = true;
      quizScoreBadge.textContent = `Score: ${quizState.correctCount} / ${quizState.attemptCount}`;
    }
    btnInspectInTutor.classList.remove("d-none");
  });

  btnNewQuestion.addEventListener("click", generateQuizQuestion);

  btnInspectInTutor.addEventListener("click", () => {
    const sol = quizState.currentSolution;
    if (!sol) return;
    ipInput.value = sol.ip;
    cidrSelect.value = sol.cidr;
    maskSelect.value = sol.cidr;
    setActiveTab(btnModeCalc, calculatorView);
    runCalculation();
  });

  // Initial Boot
  bindTermHelpButtons();
  initDropdowns();
  runCalculation();
});
