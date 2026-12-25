document.addEventListener("DOMContentLoaded", () => {
  // DOM Elements
  const brandHomeLink = document.getElementById("brandHomeLink");
  const ipInput = document.getElementById("ipInput");
  const cidrSelect = document.getElementById("cidrSelect");
  const maskSelect = document.getElementById("maskSelect");
  const btnCalculate = document.getElementById("btnCalculate");
  const btnRandom = document.getElementById("btnRandom");
  const staleInputBanner = document.getElementById("staleInputBanner");

  const summaryTableBody = document.getElementById("summaryTableBody");
  const ipClassBadge = document.getElementById("ipClassBadge");
  const specialScopeBanner = document.getElementById("specialScopeBanner");
  const binaryGridContainer = document.getElementById("binaryGridContainer");
  const bitInspector = document.getElementById("bitInspector");
  const tutorStepsContainer = document.getElementById("tutorStepsContainer");
  const possibleNetworksTitle = document.getElementById("possibleNetworksTitle");
  const possibleNetworksMeta = document.getElementById("possibleNetworksMeta");
  const possibleNetworksFirstColHeader = document.getElementById("possibleNetworksFirstColHeader");
  const possibleNetworksRangeColHeader = document.getElementById("possibleNetworksRangeColHeader");
  const possibleNetworksLastColHeader = document.getElementById("possibleNetworksLastColHeader");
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
  const btnBackToTop = document.getElementById("btnBackToTop");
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
  let lastValidIp = "192.168.1.99";
  let binaryRenderGeneration = 0;

  let quizState = {
    currentSolution: null,
    correctCount: 0,
    attemptCount: 0,
    scoredCurrent: false,
  };

  const defaultInspectorHTML = `
    <i class="bi bi-cursor-fill text-primary" aria-hidden="true"></i>
    <span>Hover, tap, or use Left/Right arrows on the grid to highlight a bitwise <code>AND</code> column and inspect its place value.</span>`;

  function scrollWindowToTop() {
    const prefersReducedMotion =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
  }

  // Show interactive term explanation modal dialog
  function showConceptExplanation(termKey, triggerEl = null) {
    const concept = ConceptsData.getByKey(termKey);
    if (!concept || !conceptModal) return;

    lastModalTrigger = triggerEl;
    let modalTitleText = concept.title;
    let modalDescText = concept.shortDesc;

    if (currentCalcData) {
      const info = currentCalcData.classInfo;
      const isNonAssignable = info.isNonAssignableBlock;
      const isSpecialSpace =
        info.behavior !== "public" && info.behavior !== "private" && info.behavior !== "cgnat";

      if (termKey === "networkAddress") {
        if (isNonAssignable || info.isInvalidLinkLocalSubnet) {
          modalTitleText = "Block Base Address (Reserved / Non-Assignable)";
          modalDescText =
            "The lowest address in this special-purpose block where all suffix bits are 0. Because this block is reserved or violates RFC 3927 link-local rules, it marks the start of the range rather than an ordinary assignable subnet.";
        } else if (currentCalcData.cidr === 32 && info.behavior === "anycast") {
          modalTitleText = "Anycast Service Address (/32)";
          modalDescText =
            "A /32 globally reachable anycast allocation reserved for specialized internet infrastructure (such as PCP, TURN, or AS112), not an ordinary host assignment.";
        }
      } else if (termKey === "usableRange") {
        if (isNonAssignable) {
          modalTitleText = "Calculated Inner Range (Theoretical Bounds)";
          modalDescText =
            "The mathematical address range between the block base (+1) and block end (−1). Because this IANA range is reserved or non-unicast, these addresses are not assignable to ordinary unicast hosts.";
        } else if (info.behavior === "link-local" && currentCalcData.cidr === 16) {
          modalTitleText = "APIPA Dynamic Range (RFC 3927)";
          modalDescText =
            "Under RFC 3927, IPv4 link-local auto-configuration selects addresses from 169.254.1.0 through 169.254.254.255 (65,024 addresses). The first and last 256 addresses (169.254.0.0/24 and 169.254.255.0/24) are reserved.";
        } else if (info.isInvalidLinkLocalSubnet) {
          modalTitleText = "Calculated Inner Range (Invalid RFC 3927 Subnet)";
          modalDescText =
            "RFC 3927 §2.8 forbids subnetting 169.254.0.0/16. This range reflects the mathematical bounds of the requested prefix rather than a valid link-local subnet.";
        } else if (info.behavior === "anycast") {
          modalTitleText = "Reserved Anycast Allocation";
          modalDescText =
            "This unicast block is reserved by IANA for anycast service infrastructure rather than general host addressing.";
        } else if (info.behavior === "loopback") {
          modalTitleText = "Loopback Unicast Range (RFC 1122)";
          modalDescText =
            "Addresses inside 127.0.0.0/8 are host-local loopback addresses. Traffic stays inside the local TCP/IP stack and is never transmitted onto a physical network.";
        }
      } else if (termKey === "usableTotalHosts") {
        if (isNonAssignable) {
          modalTitleText = "Theoretical Inner / Total IPs";
          modalDescText =
            "Total addresses in the block is 2^h, and theoretical inner addresses is 2^h − 2 (or 2 at /31, 1 at /32). Because this range is reserved or non-unicast, those counts are theoretical rather than assignable unicast devices.";
        } else if (info.behavior === "link-local" && currentCalcData.cidr === 16) {
          modalTitleText = "APIPA Pool / Math Inner / Total IPs";
          modalDescText =
            "Out of 65,536 total IPs (65,534 mathematical inner IPs), RFC 3927 reserves 512 addresses at the edges, leaving 65,024 usable addresses in the dynamic APIPA pool.";
        } else if (info.isInvalidLinkLocalSubnet) {
          modalTitleText = "Theoretical Inner / Total IPs (Invalid Subnet)";
          modalDescText =
            "Because RFC 3927 §2.8 forbids subnetting 169.254.0.0/16, these numbers represent mathematical block counts only.";
        }
      } else if (termKey === "broadcastAddress") {
        if (isNonAssignable || info.isInvalidLinkLocalSubnet) {
          modalTitleText = "Block End Address (Reserved / Non-Assignable)";
          modalDescText =
            "Because this address belongs to a reserved or non-subnettable range, this value marks the mathematical upper boundary of the block (all suffix bits set to 1) rather than an ordinary unicast broadcast address.";
        } else if (currentCalcData.cidr === 31 && isSpecialSpace) {
          modalTitleText = "Upper /31 Block Endpoint (Special-Purpose Space)";
          modalDescText =
            "Mathematically the second address in a /31 block, but because it sits inside a special-purpose IANA range (such as Loopback), it is not an ordinary RFC 3021 point-to-point link.";
        } else if (currentCalcData.cidr === 31) {
          modalTitleText = "Second Endpoint (/31 — RFC 3021)";
          modalDescText =
            "Under RFC 3021, a /31 point-to-point subnet has no broadcast address—both IP addresses are usable host endpoints on a direct link.";
        } else if (currentCalcData.cidr === 32 && info.behavior === "anycast") {
          modalTitleText = "Anycast Service Address (/32 — No Broadcast)";
          modalDescText =
            "A /32 anycast allocation identifies a specialized anycast service endpoint with no separate network or broadcast address.";
        } else if (currentCalcData.cidr === 32) {
          modalTitleText = "Host Address (/32 — Single Host Route)";
          modalDescText =
            "A /32 prefix locks all 32 bits to identify a single host address. There is no separate network or broadcast address.";
        }
      }
    }

    conceptTitle.textContent = modalTitleText;
    conceptCategory.textContent = concept.category;
    conceptDesc.textContent = modalDescText;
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
    const info = data.classInfo;
    const isNonAssignable = info.isNonAssignableBlock;
    const isBlockLabelMode = isNonAssignable || info.isInvalidLinkLocalSubnet;
    const isSpecialSpace =
      info.behavior !== "public" && info.behavior !== "private" && info.behavior !== "cgnat";

    ipClassBadge.innerHTML = `<span>${info.badgeText}</span><i class="bi bi-question-circle-fill ms-1 text-primary" aria-hidden="true"></i>`;

    if (info.warning) {
      specialScopeBanner.innerHTML = `<i class="bi bi-exclamation-triangle-fill me-1" aria-hidden="true"></i>${info.warning}`;
      specialScopeBanner.classList.remove("d-none");
    } else {
      specialScopeBanner.textContent = "";
      specialScopeBanner.classList.add("d-none");
    }

    const firstColLabel = isBlockLabelMode
      ? "Block Base Address"
      : data.cidr === 32 && info.behavior === "anycast"
      ? "Anycast Service IP"
      : "Network Address";

    const rangeColLabel = isBlockLabelMode
      ? "Calculated Inner Range"
      : info.behavior === "link-local" && data.cidr === 16
      ? "APIPA Dynamic Range"
      : info.behavior === "anycast"
      ? "Reserved Anycast Range"
      : "Usable Host Range";

    const rangeColValue =
      info.behavior === "link-local" && data.cidr === 16 && info.apipaRange
        ? info.apipaRange
        : `${data.firstHost} — ${data.lastHost}`;

    const lastColLabel = isBlockLabelMode
      ? data.cidr === 32
        ? "Reserved Address (/32)"
        : "Block End Address"
      : data.cidr === 32
      ? info.behavior === "anycast"
        ? "Anycast Address (/32)"
        : "Host Address (/32)"
      : data.cidr === 31
      ? isSpecialSpace
        ? "Upper /31 Endpoint"
        : "Second Endpoint (/31)"
      : "Broadcast Address";

    const hostCountLabel = isBlockLabelMode
      ? "Theoretical Inner / Total IPs"
      : info.behavior === "link-local" && data.cidr === 16
      ? "APIPA Pool / Math Inner / Total"
      : info.behavior === "anycast"
      ? "Allocated / Total IPs"
      : "Usable / Total Hosts";

    const hostCountValue =
      info.behavior === "link-local" && data.cidr === 16 && info.apipaPoolCount !== null
        ? `${info.apipaPoolCount.toLocaleString()} / ${data.usableHosts.toLocaleString()} / ${data.totalAddresses.toLocaleString()}`
        : `${data.usableHosts.toLocaleString()} / ${data.totalAddresses.toLocaleString()}`;

    const rows = [
      [firstColLabel, `${data.network}/${data.cidr}`, "networkAddress"],
      [rangeColLabel, rangeColValue, "usableRange"],
      [lastColLabel, data.broadcast, "broadcastAddress"],
      ["Subnet Mask", data.mask, "subnetMask"],
      ["Wildcard Mask", data.wildcard, "wildcardMask"],
      [hostCountLabel, hostCountValue, "usableTotalHosts"],
      [
        "Prefix / Host Bits",
        `${data.cidr} prefix ${data.cidr === 1 ? "bit" : "bits"} • ${data.hostBits} host ${data.hostBits === 1 ? "bit" : "bits"}`,
        "networkHostBits",
      ],
    ];

    summaryTableBody.innerHTML = rows
      .map(
        ([label, value, termKey]) => `
        <tr>
          <td class="text-secondary small fw-semibold ps-3">
            <span>${label}</span>
            <button type="button" class="btn btn-link btn-sm p-0 ms-1 term-help-btn" data-term="${termKey}" title="Explain ${label}" aria-label="Explain ${label}">
              <i class="bi bi-question-circle" aria-hidden="true"></i>
            </button>
          </td>
          <td class="font-monospace fw-semibold text-end pe-3">
            <span>${value}</span>
            <button type="button" class="btn btn-link btn-sm text-secondary p-0 ms-2 copy-btn" data-copy="${value}" title="Copy ${label}" aria-label="Copy ${label}">
              <i class="bi bi-clipboard" aria-hidden="true"></i>
            </button>
          </td>
        </tr>`
      )
      .join("");

    bindTermHelpButtons(summaryTableBody);
  }

  // Delegated clipboard copy handler on summaryTableBody
  summaryTableBody.addEventListener("click", async (e) => {
    const btn = e.target.closest(".copy-btn");
    if (!btn) return;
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
    setTimeout(() => {
      if (icon) icon.className = "bi bi-clipboard";
    }, 1200);
  });

  function renderBinaryGrid(data) {
    const gen = ++binaryRenderGeneration;
    bitInspector.innerHTML = defaultInspectorHTML;
    const bitWeights = [128, 64, 32, 16, 8, 4, 2, 1];

    function buildWeightHeaderRow() {
      let html = `<tr><td class="fw-semibold small text-secondary text-nowrap pe-2 binary-label-cell">
        Place Value
        <button type="button" class="btn btn-link btn-sm p-0 ms-1 term-help-btn" data-term="placeValue" title="Explain Place Values" aria-label="Explain Place Values">
          <i class="bi bi-question-circle" aria-hidden="true"></i>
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

    function buildRow(rowIndex, label, octets, termKey) {
      let html = `<tr><td class="fw-semibold small text-nowrap pe-2 binary-label-cell">
        ${label}
        <button type="button" class="btn btn-link btn-sm p-0 ms-1 term-help-btn" data-term="${termKey}" title="Explain ${label}" aria-label="Explain ${label}">
          <i class="bi bi-question-circle" aria-hidden="true"></i>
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
            if (!data.classInfo.isClassfulUnicast || bitIndex < data.classInfo.defaultPrefix) {
              roleClass = "bit-net";
              roleName = "Network Bit";
            } else {
              roleClass = "bit-sub";
              roleName = "Borrowed (Subnet) Bit";
            }
          }

          const boundaryClass = bitIndex === data.cidr - 1 && data.cidr < 32 ? "bit-boundary-end" : "";
          const ipBit = data.ipBinOctets[octetIdx][b];
          const maskBit = data.maskBinOctets[octetIdx][b];
          const netBit = data.netBinOctets[octetIdx][b];
          const isInitialTabStop = rowIndex === 0 && bitIndex === 0;

          html += `<span class="bit-box ${roleClass} ${boundaryClass}"
            tabindex="${isInitialTabStop ? "0" : "-1"}"
            role="button"
            aria-pressed="false"
            aria-label="${label}, Bit ${bitIndex + 1}, Octet ${octetIdx + 1}, Value ${bitVal}, ${roleName}"
            data-row="${rowIndex}"
            data-col="${bitIndex}"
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
          ${buildRow(0, "IPv4 Address", data.ipBinOctets, "ipv4")}
          ${buildRow(1, "Subnet Mask", data.maskBinOctets, "subnetMask")}
          ${buildRow(2, "Network ID (AND)", data.netBinOctets, "bitwiseAnd")}
        </tbody>
      </table>`;

    bindTermHelpButtons(binaryGridContainer);

    let lockedBitPos = null;

    const highlightColumn = (el) => {
      if (gen !== binaryRenderGeneration || !el || !el.isConnected) return;
      binaryGridContainer
        .querySelectorAll(".bit-box.bit-active")
        .forEach((b) => b.classList.remove("bit-active"));

      const pos = el.dataset.bitPos;
      binaryGridContainer
        .querySelectorAll(`.bit-box[data-bit-pos="${pos}"]`)
        .forEach((b) => b.classList.add("bit-active"));

      bitInspector.innerHTML = `
        <i class="bi bi-info-circle-fill text-primary" aria-hidden="true"></i>
        <span>
          <strong>Bit #${el.dataset.bitPos}</strong> (Octet ${el.dataset.octet}, Place Value <code>${el.dataset.weight}</code>) •
          <span class="fw-semibold">${el.dataset.role}</span> •
          Bitwise Op: <code>${el.dataset.op}</code>
        </span>`;
    };

    const clearGlow = () => {
      if (gen !== binaryRenderGeneration) return;
      binaryGridContainer
        .querySelectorAll(".bit-box.bit-active")
        .forEach((b) => b.classList.remove("bit-active"));
      bitInspector.innerHTML = defaultInspectorHTML;
    };

    const syncPressedState = () => {
      if (gen !== binaryRenderGeneration) return;
      binaryGridContainer.querySelectorAll(".bit-box").forEach((b) => {
        b.setAttribute("aria-pressed", lockedBitPos === b.dataset.bitPos ? "true" : "false");
      });
    };

    const moveRovingFocus = (currentEl, nextRow, nextCol) => {
      if (gen !== binaryRenderGeneration) return;
      const target = binaryGridContainer.querySelector(
        `.bit-box[data-row="${nextRow}"][data-col="${nextCol}"]`
      );
      if (!target) return;
      currentEl.setAttribute("tabindex", "-1");
      target.setAttribute("tabindex", "0");
      target.focus();
    };

    binaryGridContainer.querySelectorAll(".bit-box").forEach((el) => {
      el.addEventListener("mouseenter", () => highlightColumn(el));
      el.addEventListener("mouseleave", () => {
        if (gen !== binaryRenderGeneration) return;
        if (lockedBitPos) {
          const lockedEl = binaryGridContainer.querySelector(`.bit-box[data-bit-pos="${lockedBitPos}"]`);
          if (lockedEl) highlightColumn(lockedEl);
        } else {
          clearGlow();
        }
      });
      el.addEventListener("focus", () => {
        if (gen !== binaryRenderGeneration) return;
        highlightColumn(el);
      });
      el.addEventListener("blur", () => {
        if (gen !== binaryRenderGeneration) return;
        if (lockedBitPos) {
          const lockedEl = binaryGridContainer.querySelector(`.bit-box[data-bit-pos="${lockedBitPos}"]`);
          if (lockedEl) highlightColumn(lockedEl);
        } else {
          clearGlow();
        }
      });
      el.addEventListener("click", (e) => {
        if (gen !== binaryRenderGeneration) return;
        e.stopPropagation();
        if (lockedBitPos === el.dataset.bitPos) {
          lockedBitPos = null;
          syncPressedState();
          clearGlow();
        } else {
          lockedBitPos = el.dataset.bitPos;
          syncPressedState();
          highlightColumn(el);
        }
      });
      el.addEventListener("keydown", (e) => {
        if (gen !== binaryRenderGeneration) return;
        const row = Number(el.dataset.row);
        const col = Number(el.dataset.col);
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          el.click();
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          moveRovingFocus(el, row, Math.min(31, col + 1));
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          moveRovingFocus(el, row, Math.max(0, col - 1));
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          moveRovingFocus(el, Math.min(2, row + 1), col);
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          moveRovingFocus(el, Math.max(0, row - 1), col);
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
            <h2 class="h6 fw-bold mb-1">
              <span class="badge text-bg-primary me-2">Step ${s.step}</span>${s.title}
            </h2>
            <div class="small text-body-secondary">${s.body}</div>
          </div>
        </div>`
      )
      .join("");
  }

  function renderPossibleNetworks(data) {
    const info = SubnetMath.getPossibleNetworks(data);
    const isBlockLabelMode =
      data.classInfo.isNonAssignableBlock || data.classInfo.isInvalidLinkLocalSubnet;
    const isSpecialSpace =
      data.classInfo.behavior !== "public" &&
      data.classInfo.behavior !== "private" &&
      data.classInfo.behavior !== "cgnat";
    const noun = info.isNonClassfulBlock
      ? info.totalSubnets === 1
        ? "Block"
        : "Blocks"
      : info.totalSubnets === 1
      ? "Subnet"
      : "Subnets";

    possibleNetworksTitle.innerHTML = `<i class="bi bi-list-ul me-2 text-primary" aria-hidden="true"></i>${info.totalSubnets.toLocaleString()} Possible /${data.cidr} ${noun} — ${info.parentLabel}`;

    if (possibleNetworksFirstColHeader) {
      possibleNetworksFirstColHeader.textContent = isBlockLabelMode ? "Block Base Address" : "Network Address";
    }
    if (possibleNetworksRangeColHeader) {
      possibleNetworksRangeColHeader.textContent = isBlockLabelMode ? "Calculated Inner Range" : "Usable Host Range";
    }
    if (possibleNetworksLastColHeader) {
      possibleNetworksLastColHeader.textContent = isBlockLabelMode
        ? data.cidr === 32
          ? "Reserved Address (/32)"
          : "Block End Address"
        : data.cidr === 32
        ? "Host Address (/32)"
        : data.cidr === 31
        ? isSpecialSpace
          ? "Upper /31 Endpoint"
          : "Second Endpoint (/31)"
        : "Broadcast Address";
    }

    const baseMeta = info.truncated
      ? `Showing #${info.windowStart.toLocaleString()}–#${info.windowEnd.toLocaleString()} of ${info.totalSubnets.toLocaleString()}`
      : `${info.totalSubnets.toLocaleString()} ${info.isNonClassfulBlock ? "block(s)" : "subnet(s)"}`;
    possibleNetworksMeta.textContent = `${baseMeta} • Mathematical block boundaries`;

    const hasCurrentInWindow = info.subnets.some((r) => r.isCurrent);

    possibleNetworksBody.innerHTML = info.subnets
      .map(
        (row, idx) => `
        <tr class="network-row-clickable ${row.isCurrent ? "table-primary fw-bold" : ""}"
            data-network="${row.network}"
            title="Click to load ${row.network}/${data.cidr}">
          <td class="ps-3 text-secondary">${row.index}</td>
          <td>
            <button type="button"
              class="btn btn-link p-0 font-monospace fw-semibold text-decoration-none text-reset network-load-btn"
              tabindex="${row.isCurrent || (!hasCurrentInWindow && idx === 0) ? "0" : "-1"}"
              data-network="${row.network}">${row.network}</button>
            ${row.isCurrent ? '<span class="badge bg-primary ms-2">Current</span>' : ""}
          </td>
          <td>${row.range}</td>
          <td class="pe-3">${row.broadcast}</td>
        </tr>`
      )
      .join("");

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

  // Single delegated click & arrow-key handler for Possible Networks table
  possibleNetworksBody.addEventListener("click", (e) => {
    const tr = e.target.closest(".network-row-clickable");
    if (!tr) return;
    const isKeyboardActivation = e.detail === 0;
    const targetNet = tr.dataset.network;
    ipInput.value = targetNet;
    runCalculation({ parseCidrFromInput: false });
    if (isKeyboardActivation) {
      const activeBtn = possibleNetworksBody.querySelector(
        `.network-load-btn[data-network="${targetNet}"]`
      );
      if (activeBtn) activeBtn.focus();
    } else {
      scrollWindowToTop();
    }
  });

  possibleNetworksBody.addEventListener("keydown", (e) => {
    const btn = e.target.closest(".network-load-btn");
    if (!btn) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const buttons = Array.from(possibleNetworksBody.querySelectorAll(".network-load-btn"));
      const idx = buttons.indexOf(btn);
      const nextIdx = e.key === "ArrowDown" ? Math.min(buttons.length - 1, idx + 1) : Math.max(0, idx - 1);
      if (nextIdx !== idx && buttons[nextIdx]) {
        btn.setAttribute("tabindex", "-1");
        buttons[nextIdx].setAttribute("tabindex", "0");
        buttons[nextIdx].focus();
      }
    }
  });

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
      emptyCol.append('No matching subnetting concepts found for "');
      const strongQuery = document.createElement("strong");
      strongQuery.textContent = filterText;
      emptyCol.append(strongQuery, '".');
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
                <h2 class="h6 fw-bold mb-0">${c.title}</h2>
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

  function setInputInvalidState(isInvalid, showingStaleResults = false) {
    if (isInvalid) {
      ipInput.classList.add("is-invalid");
      ipInput.setAttribute("aria-invalid", "true");
      ipInput.setAttribute("aria-describedby", "ipError");
      if (showingStaleResults && lastValidIp) {
        staleInputBanner.innerHTML = `<i class="bi bi-exclamation-circle me-1" aria-hidden="true"></i>Input is invalid—results below show the last valid IP (<code>${lastValidIp}</code>) with the selected prefix.`;
        staleInputBanner.classList.remove("d-none");
      } else {
        staleInputBanner.textContent = "";
        staleInputBanner.classList.add("d-none");
      }
    } else {
      ipInput.classList.remove("is-invalid");
      ipInput.setAttribute("aria-invalid", "false");
      ipInput.removeAttribute("aria-describedby");
      staleInputBanner.textContent = "";
      staleInputBanner.classList.add("d-none");
    }
  }

  function runCalculation({ parseCidrFromInput = true, fallbackToLastValid = false } = {}) {
    let ipVal = ipInput.value.trim();
    let inputIsValid = true;

    if (ipVal.includes("/")) {
      const parts = ipVal.split("/");
      if (parts.length !== 2) {
        inputIsValid = false;
      } else {
        const [rawIp, rawPrefix] = parts;
        const parsedCidr = Number(rawPrefix);
        if (
          !SubnetMath.isValidIp(rawIp) ||
          !/^(0|[1-9]\d?)$/.test(rawPrefix) ||
          parsedCidr < 1 ||
          parsedCidr > 32
        ) {
          inputIsValid = false;
        } else {
          ipVal = rawIp.trim();
          ipInput.value = ipVal;
          if (parseCidrFromInput) {
            cidrSelect.value = String(parsedCidr);
            maskSelect.value = String(parsedCidr);
          }
        }
      }
    } else if (!SubnetMath.isValidIp(ipVal)) {
      inputIsValid = false;
    }

    if (!inputIsValid) {
      if (!fallbackToLastValid || !lastValidIp) {
        setInputInvalidState(true, Boolean(currentCalcData));
        return;
      }
      setInputInvalidState(true, true);
      ipVal = lastValidIp;
    } else {
      lastValidIp = ipVal;
      setInputInvalidState(false, false);
    }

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
    runCalculation({ parseCidrFromInput: false, fallbackToLastValid: true });
  });

  maskSelect.addEventListener("change", () => {
    cidrSelect.value = maskSelect.value;
    runCalculation({ parseCidrFromInput: false, fallbackToLastValid: true });
  });

  btnCalculate.addEventListener("click", () => runCalculation({ parseCidrFromInput: true }));
  ipInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") runCalculation({ parseCidrFromInput: true });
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
    const currentIp = ipInput.value.trim();
    const currentCidr = Number(cidrSelect.value);
    const candidates = presets.filter(
      ([ip, cidr]) => !(ip === currentIp && cidr === currentCidr)
    );
    const pool = candidates.length > 0 ? candidates : presets;
    const [randIp, randCidr] = pool[Math.floor(Math.random() * pool.length)];
    ipInput.value = randIp;
    cidrSelect.value = randCidr;
    maskSelect.value = randCidr;
    runCalculation({ parseCidrFromInput: false });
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
    const root = document.documentElement;
    root.classList.add("theme-switching");
    const isDark = root.getAttribute("data-bs-theme") === "dark";
    const nextTheme = isDark ? "light" : "dark";
    applyTheme(nextTheme);
    void root.offsetHeight;
    requestAnimationFrame(() => root.classList.remove("theme-switching"));
    try {
      localStorage.setItem("subnetTutorTheme", nextTheme);
    } catch {}
  });

  if (btnBackToTop) {
    btnBackToTop.addEventListener("click", () => scrollWindowToTop());
  }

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

    const placeholderMap = {
      ansNetwork: "Enter Network ID (e.g. x.x.x.x)",
      ansBroadcast: "Enter Broadcast Address (e.g. x.x.x.x)",
      ansFirstHost: "Enter First Usable Host (e.g. x.x.x.x)",
      ansLastHost: "Enter Last Usable Host (e.g. x.x.x.x)",
    };

    ["ansNetwork", "ansBroadcast", "ansFirstHost", "ansLastHost"].forEach((id) => {
      const el = document.getElementById(id);
      el.value = "";
      el.placeholder = placeholderMap[id];
      el.classList.remove("is-valid", "is-invalid");
      el.setAttribute("aria-invalid", "false");
      el.removeAttribute("aria-describedby");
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

    // Do not penalize score or spoil answers if any of the 4 fields is left blank
    const missingItems = checks.filter(({ inputId }) => document.getElementById(inputId).value.trim() === "");
    if (missingItems.length > 0) {
      checks.forEach(({ inputId, hintId }) => {
        const inputEl = document.getElementById(inputId);
        const hintEl = document.getElementById(hintId);
        if (inputEl.value.trim() === "") {
          inputEl.classList.remove("is-valid");
          inputEl.classList.add("is-invalid");
          inputEl.setAttribute("aria-invalid", "true");
          inputEl.setAttribute("aria-describedby", hintId);
          hintEl.innerHTML = `<span class="text-danger"><i class="bi bi-x-circle me-1" aria-hidden="true"></i>Please fill in all 4 fields before checking answers.</span>`;
        } else {
          inputEl.classList.remove("is-invalid");
          inputEl.setAttribute("aria-invalid", "false");
          hintEl.textContent = "";
        }
      });
      document.getElementById(missingItems[0].inputId).focus();
      return;
    }

    let allCorrect = true;
    checks.forEach(({ inputId, hintId, expected, hint }) => {
      const inputEl = document.getElementById(inputId);
      const hintEl = document.getElementById(hintId);
      const val = inputEl.value.trim();
      if (val === expected) {
        inputEl.classList.remove("is-invalid");
        inputEl.classList.add("is-valid");
        inputEl.setAttribute("aria-invalid", "false");
        inputEl.setAttribute("aria-describedby", hintId);
        hintEl.innerHTML = `<span class="text-success"><i class="bi bi-check-circle me-1" aria-hidden="true"></i>Correct!</span>`;
      } else {
        allCorrect = false;
        inputEl.classList.remove("is-valid");
        inputEl.classList.add("is-invalid");
        inputEl.setAttribute("aria-invalid", "true");
        inputEl.setAttribute("aria-describedby", hintId);
        hintEl.innerHTML = `<span class="text-danger"><i class="bi bi-x-circle me-1" aria-hidden="true"></i>${hint}</span>`;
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
