document.addEventListener("DOMContentLoaded", () => {
  // DOM Elements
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

  // Mode & Theme Controls
  const btnModeCalc = document.getElementById("btnModeCalc");
  const btnModeQuiz = document.getElementById("btnModeQuiz");
  const calculatorView = document.getElementById("calculatorView");
  const quizView = document.getElementById("quizView");
  const btnThemeToggle = document.getElementById("btnThemeToggle");
  const themeIcon = document.getElementById("themeIcon");

  // Quiz Elements
  const quizPromptIp = document.getElementById("quizPromptIp");
  const quizScoreBadge = document.getElementById("quizScoreBadge");
  const btnNewQuestion = document.getElementById("btnNewQuestion");
  const quizForm = document.getElementById("quizForm");
  const btnInspectInTutor = document.getElementById("btnInspectInTutor");

  let quizState = {
    currentSolution: null,
    correctCount: 0,
    attemptCount: 0,
  };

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
    ipClassBadge.textContent = `${data.classInfo.ipClass} • ${data.classInfo.scope}`;

    const rows = [
      ["Network Address", `${data.network}/${data.cidr}`],
      ["Usable Host Range", `${data.firstHost} — ${data.lastHost}`],
      ["Broadcast Address", data.broadcast],
      ["Subnet Mask", data.mask],
      ["Wildcard Mask", data.wildcard],
      [
        "Usable / Total Hosts",
        `${data.usableHosts.toLocaleString()} / ${data.totalAddresses.toLocaleString()}`,
      ],
      ["Network / Host Bits", `${data.cidr} network bits • ${data.hostBits} host bits`],
    ];

    summaryTableBody.innerHTML = rows
      .map(
        ([label, value]) => `
        <tr>
          <td class="text-secondary small fw-semibold ps-3">${label}</td>
          <td class="font-monospace fw-semibold text-end pe-3">
            <span>${value}</span>
            <button class="btn btn-link btn-sm text-secondary p-0 ms-2 copy-btn" data-copy="${value}" title="Copy">
              <i class="bi bi-clipboard"></i>
            </button>
          </td>
        </tr>`
      )
      .join("");

    document.querySelectorAll(".copy-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        navigator.clipboard.writeText(btn.dataset.copy);
        const icon = btn.querySelector("i");
        icon.className = "bi bi-check2 text-success";
        setTimeout(() => (icon.className = "bi bi-clipboard"), 1200);
      });
    });
  }

  function renderBinaryGrid(data) {
    const bitWeights = [128, 64, 32, 16, 8, 4, 2, 1];

    function buildRow(label, octets) {
      let html = `<tr><td class="fw-semibold small text-nowrap pe-2">${label}</td><td><div class="d-flex flex-wrap gap-2">`;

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
      <table class="table table-borderless align-middle mb-0">
        <tbody>
          ${buildRow("IPv4 Address", data.ipBinOctets)}
          ${buildRow("Subnet Mask", data.maskBinOctets)}
          ${buildRow("Network ID (AND)", data.netBinOctets)}
        </tbody>
      </table>`;

    binaryGridContainer.querySelectorAll(".bit-box").forEach((el) => {
      const inspect = () => {
        bitInspector.innerHTML = `
          <i class="bi bi-info-circle-fill text-primary"></i>
          <span>
            <strong>Bit #${el.dataset.bitPos}</strong> (Octet ${el.dataset.octet}, Weight <code>${el.dataset.weight}</code>) •
            <span class="fw-semibold">${el.dataset.role}</span> •
            Bitwise Op: <code>${el.dataset.op}</code>
          </span>`;
      };
      el.addEventListener("mouseenter", inspect);
      el.addEventListener("click", inspect);
    });
  }

  function renderTutorSteps(data) {
    const steps = TutorEngine.generateSteps(data);
    tutorStepsContainer.innerHTML = steps
      .map(
        (s) => `
        <div class="col-12">
          <div class="card step-card bg-body-tertiary border-0">
            <div class="card-body py-3">
              <h6 class="fw-bold mb-1">
                <span class="badge text-bg-primary me-2">Step ${s.step}</span>${s.title}
              </h6>
              <div class="small text-body-secondary">${s.body}</div>
            </div>
          </div>
        </div>`
      )
      .join("");
  }

  function renderPossibleNetworks(data) {
    const info = SubnetMath.getPossibleNetworks(data);
    possibleNetworksTitle.innerHTML = `<i class="bi bi-list-ul me-2 text-primary"></i>All ${info.totalSubnets.toLocaleString()} of the Possible /${data.cidr} Networks for ${info.parentLabel}`;
    possibleNetworksMeta.textContent = info.truncated
      ? `Showing first ${info.subnets.length} of ${info.totalSubnets.toLocaleString()}`
      : `${info.totalSubnets.toLocaleString()} subnet(s)`;

    possibleNetworksBody.innerHTML = info.subnets
      .map(
        (row) => `
        <tr class="${row.isCurrent ? "table-primary fw-bold" : ""}">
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
  }

  function runCalculation() {
    const ipVal = ipInput.value.trim();
    if (!SubnetMath.isValidIp(ipVal)) {
      ipInput.classList.add("is-invalid");
      return;
    }
    ipInput.classList.remove("is-invalid");

    const cidr = parseInt(cidrSelect.value, 10);
    const result = SubnetMath.calculate(ipVal, cidr);

    renderSummary(result);
    renderBinaryGrid(result);
    renderTutorSteps(result);
    renderPossibleNetworks(result);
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

  // Theme Toggle
  btnThemeToggle.addEventListener("click", () => {
    const html = document.documentElement;
    const isDark = html.getAttribute("data-bs-theme") === "dark";
    html.setAttribute("data-bs-theme", isDark ? "light" : "dark");
    themeIcon.className = isDark ? "bi bi-moon-stars-fill" : "bi bi-sun-fill";
  });

  // Mode Switching
  btnModeCalc.addEventListener("click", () => {
    calculatorView.classList.remove("d-none");
    quizView.classList.add("d-none");
    btnModeCalc.classList.replace("btn-outline-primary", "btn-primary");
    btnModeQuiz.classList.replace("btn-primary", "btn-outline-primary");
  });

  btnModeQuiz.addEventListener("click", () => {
    calculatorView.classList.add("d-none");
    quizView.classList.remove("d-none");
    btnModeQuiz.classList.replace("btn-outline-primary", "btn-primary");
    btnModeCalc.classList.replace("btn-primary", "btn-outline-primary");
    if (!quizState.currentSolution) generateQuizQuestion();
  });

  // Practice Quiz Logic
  function generateQuizQuestion() {
    const prefixes = [
      [192, 168, Math.floor(Math.random() * 255)],
      [172, 16 + Math.floor(Math.random() * 16), Math.floor(Math.random() * 255)],
      [10, Math.floor(Math.random() * 255), Math.floor(Math.random() * 255)],
    ];
    const base = prefixes[Math.floor(Math.random() * prefixes.length)];
    const lastOctet = 1 + Math.floor(Math.random() * 253);
    const ip = `${base[0]}.${base[1]}.${base[2]}.${lastOctet}`;
    const cidr = 24 + Math.floor(Math.random() * 7); // /24 to /30 for clean practice

    quizState.currentSolution = SubnetMath.calculate(ip, cidr);
    quizPromptIp.textContent = `${ip} /${cidr}`;

    ["ansNetwork", "ansBroadcast", "ansFirstHost", "ansLastHost"].forEach((id) => {
      const el = document.getElementById(id);
      el.value = "";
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

    quizState.attemptCount++;
    if (allCorrect) quizState.correctCount++;
    quizScoreBadge.textContent = `Score: ${quizState.correctCount} / ${quizState.attemptCount}`;
    btnInspectInTutor.classList.remove("d-none");
  });

  btnNewQuestion.addEventListener("click", generateQuizQuestion);

  btnInspectInTutor.addEventListener("click", () => {
    const sol = quizState.currentSolution;
    if (!sol) return;
    ipInput.value = sol.ip;
    cidrSelect.value = sol.cidr;
    maskSelect.value = sol.cidr;
    btnModeCalc.click();
    runCalculation();
  });

  // Initial Boot
  initDropdowns();
  runCalculation();
});
