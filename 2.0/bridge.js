// bridge.js — 幼兒園數數樂園（p5.js 圓圈數量 ⇄ H5P.TrueFalse 是非題雙向連動）
(function () {
  let h5pIframe = null;
  let actualCircleCount = 0;
  let askedCircleCount = 0;
  let expectedIsTrue = true;
  let roundNumber = 1;
  let score = 0;
  let attemptCount = 0;
  let roundStartTime = Date.now();
  let autoNextTimer = null;
  const records = [];

  const roundBadge = document.getElementById("round-badge");
  const scoreBadge = document.getElementById("score-badge");
  const countedBadge = document.getElementById("counted-badge");
  const btnNewRound = document.getElementById("btn-new-round");
  const studentNameInput = document.getElementById("student-name");
  const recordsTbody = document.getElementById("records-tbody");
  const btnExportCsv = document.getElementById("btn-export-csv");
  const btnClearRecords = document.getElementById("btn-clear-records");

  // 1. 接收 p5.js 新產生的圓圈數量
  window.onCirclesGenerated = function (count) {
    actualCircleCount = count;
    roundStartTime = Date.now();
    if (roundBadge) roundBadge.textContent = `第 ${roundNumber} 題`;
    if (countedBadge) countedBadge.textContent = `已點選：0 / ${count} 個`;
    syncQuestionToH5P(count);
  };

  // 2. 接收小朋友點擊圓圈的計數進度
  window.onCircleCountUpdated = function (counted, total) {
    if (countedBadge) {
      countedBadge.textContent = `已點選：${counted} / ${total} 個`;
    }
  };

  // 3. 將 p5.js 產生的圓圈數量動態寫入左側 H5P 是非題（H5P.TrueFalse）
  function syncQuestionToH5P(realCount) {
    if (autoNextTimer) {
      clearTimeout(autoNextTimer);
      autoNextTimer = null;
    }

    expectedIsTrue = Math.random() < 0.5;
    if (expectedIsTrue) {
      askedCircleCount = realCount;
    } else {
      const delta = Math.random() < 0.5 ? -1 : 1;
      askedCircleCount = Math.max(1, realCount + delta);
    }

    if (!h5pIframe || !h5pIframe.contentWindow) return;
    const doc = h5pIframe.contentDocument || h5pIframe.contentWindow.document;
    const H5P = h5pIframe.contentWindow.H5P;
    if (!doc || !H5P || !Array.isArray(H5P.instances) || H5P.instances.length === 0) return;

    const tfInstance = H5P.instances[0];
    if (tfInstance && tfInstance.params) {
      tfInstance.params.question = `<p>畫面上有 ${askedCircleCount} 個圓。</p>`;
      tfInstance.params.correct = expectedIsTrue ? "true" : "false";
    }

    // 重設 H5P 是非題狀態與題目文字
    if (typeof tfInstance.resetTask === "function") {
      tfInstance.resetTask();
    }
    const qEl = doc.querySelector(".h5p-question-introduction");
    if (qEl) {
      qEl.innerHTML = `<p>畫面上有 <strong>${askedCircleCount}</strong> 個圓。</p>`;
    }
  }

  function renderRecords() {
    if (!recordsTbody) return;
    if (records.length === 0) {
      recordsTbody.innerHTML = `
        <tr class="empty-row">
          <td colspan="6">尚未有作答紀錄，請先點圓圈數數再作答！</td>
        </tr>
      `;
      return;
    }

    recordsTbody.innerHTML = records
      .map(
        (r) => `
        <tr>
          <td>第 ${r.attempt} 次</td>
          <td>${r.question}</td>
          <td>${r.actual}</td>
          <td>${r.choice}</td>
          <td class="${r.isCorrect ? "status-correct" : "status-wrong"}">
            ${r.isCorrect ? "✔ 答對" : "✘ 答錯"}
          </td>
          <td>${r.time}</td>
        </tr>
      `
      )
      .join("");
  }

  // 手動換一組圓圈
  if (btnNewRound) {
    btnNewRound.addEventListener("click", () => {
      if (typeof window.regenerateCircles === "function") {
        window.regenerateCircles();
      }
    });
  }

  // 匯出 CSV
  if (btnExportCsv) {
    btnExportCsv.addEventListener("click", () => {
      if (records.length === 0) {
        alert("目前沒有作答紀錄可以匯出！");
        return;
      }
      const student = (studentNameInput?.value || "").trim() || "未填寫";
      const headers = ["姓名", "第幾次", "題目", "實際圓圈數", "作答", "結果", "時間"];
      const rows = records.map((r) => [
        `"${student.replace(/"/g, '""')}"`,
        `第 ${r.attempt} 次`,
        `"${r.question.replace(/"/g, '""')}"`,
        r.actual,
        r.choice,
        r.isCorrect ? "答對" : "答錯",
        r.time
      ]);
      const csv = "\uFEFF" + [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "幼兒園數數樂園_作答紀錄.csv";
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  // 清除紀錄
  if (btnClearRecords) {
    btnClearRecords.addEventListener("click", () => {
      records.length = 0;
      score = 0;
      roundNumber = 1;
      attemptCount = 0;
      if (scoreBadge) scoreBadge.textContent = "⭐ 得分：0 分";
      renderRecords();
      if (typeof window.regenerateCircles === "function") {
        window.regenerateCircles();
      }
    });
  }

  // 初始化並監聽 H5P 是非題作答事件
  async function initBridge() {
    if (!window.h5pReady) return;
    const iframe = await window.h5pReady;
    if (!iframe || !iframe.contentWindow) return;
    h5pIframe = iframe;

    const attachDispatcher = () => {
      const H5P = iframe.contentWindow.H5P;
      if (!H5P || !H5P.externalDispatcher || !H5P.instances || H5P.instances.length === 0) {
        setTimeout(attachDispatcher, 150);
        return;
      }

      // 若 p5.js 已經先產生好第一輪圓圈，立刻同步到 H5P 是非題
      const currentCount =
        typeof window.getActualCircleCount === "function"
          ? window.getActualCircleCount()
          : actualCircleCount;
      if (currentCount > 0) {
        actualCircleCount = currentCount;
        syncQuestionToH5P(currentCount);
      }

      H5P.externalDispatcher.on("xAPI", (event) => {
        const statement = event?.data?.statement;
        if (!statement) return;

        const verbId = statement.verb?.id || "";
        const result = statement.result;
        if (!verbId.endsWith("/answered") || !result) return;

        attemptCount++;
        const elapsedSec = Math.max(1, Math.round((Date.now() - roundStartTime) / 1000));
        const userChoseTrue = String(result.response) === "true";
        const isCorrect = userChoseTrue === expectedIsTrue;

        if (isCorrect) {
          score += 10;
          if (scoreBadge) scoreBadge.textContent = `⭐ 得分：${score} 分`;
          if (typeof window.setCirclesFeedbackState === "function") {
            window.setCirclesFeedbackState("correct");
          }
        } else {
          if (typeof window.setCirclesFeedbackState === "function") {
            window.setCirclesFeedbackState("wrong");
          }
        }

        const nowStr = new Date().toLocaleTimeString("zh-TW", { hour12: false });
        records.unshift({
          attempt: attemptCount,
          question: `畫面上有 ${askedCircleCount} 個圓。`,
          actual: `${actualCircleCount} 個`,
          choice: userChoseTrue ? "是" : "否",
          isCorrect,
          time: `${elapsedSec} 秒 (${nowStr})`
        });
        renderRecords();

        // 2 秒後自動進入下一題並重新隨機產生圓圈
        autoNextTimer = setTimeout(() => {
          roundNumber++;
          if (typeof window.regenerateCircles === "function") {
            window.regenerateCircles();
          }
        }, 2000);
      });
    };

    attachDispatcher();
  }

  initBridge();
})();