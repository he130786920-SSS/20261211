// bridge.js — 知識樹測驗（監聽 H5P iframe xAPI 事件，連動 p5.js 知識樹與作答紀錄）
(function () {
  const records = [];
  const xapiStatements = [];
  let attemptCount = 0;

  const studentNameInput = document.getElementById("student-name");
  const recordsTbody = document.getElementById("records-tbody");
  const btnExportCsv = document.getElementById("btn-export-csv");
  const btnExportXapi = document.getElementById("btn-export-xapi");
  const btnClearRecords = document.getElementById("btn-clear-records");

  function stripHtml(html) {
    const div = document.createElement("div");
    div.innerHTML = html || "";
    return (div.textContent || div.innerText || "").replace(/\s+/g, " ").trim();
  }

  function renderRecords() {
    if (!recordsTbody) return;
    if (records.length === 0) {
      recordsTbody.innerHTML = `
        <tr class="empty-row">
          <td colspan="6">尚未有作答紀錄，請從左側開始作答！</td>
        </tr>
      `;
      return;
    }

    recordsTbody.innerHTML = records
      .map(
        (r) => `
        <tr>
          <td>第 ${r.attempt} 次</td>
          <td>${r.questionNo}</td>
          <td>${r.question}</td>
          <td>${r.answer}</td>
          <td class="${r.isCorrect ? "status-correct" : "status-wrong"}">
            ${r.isCorrect ? "✔ 答對" : "✘ 答錯"}
          </td>
          <td>${r.time}</td>
        </tr>
      `
      )
      .join("");
  }

  function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  // 匯出 CSV
  if (btnExportCsv) {
    btnExportCsv.addEventListener("click", () => {
      if (records.length === 0) {
        alert("目前沒有作答紀錄可以匯出！");
        return;
      }
      const student = (studentNameInput?.value || "").trim() || "未填寫";
      const headers = ["姓名", "第幾次", "題號", "題目", "作答", "結果", "時間"];
      const rows = records.map((r) => [
        `"${student.replace(/"/g, '""')}"`,
        `第 ${r.attempt} 次`,
        r.questionNo,
        `"${r.question.replace(/"/g, '""')}"`,
        `"${r.answer.replace(/"/g, '""')}"`,
        r.isCorrect ? "答對" : "答錯",
        r.time
      ]);
      const csv = "\uFEFF" + [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
      downloadFile(csv, "知識樹測驗_作答紀錄.csv", "text/csv;charset=utf-8;");
    });
  }

  // 匯出 xAPI JSON
  if (btnExportXapi) {
    btnExportXapi.addEventListener("click", () => {
      if (xapiStatements.length === 0) {
        alert("目前沒有 xAPI 紀錄可以匯出！");
        return;
      }
      const student = (studentNameInput?.value || "").trim() || "匿名學習者";
      const payload = xapiStatements.map((stmt) => ({
        ...stmt,
        actor: {
          name: student,
          objectType: "Agent"
        }
      }));
      downloadFile(
        JSON.stringify(payload, null, 2),
        "知識樹測驗_xAPI紀錄.json",
        "application/json;charset=utf-8;"
      );
    });
  }

  // 清除紀錄並重設知識樹
  if (btnClearRecords) {
    btnClearRecords.addEventListener("click", () => {
      records.length = 0;
      xapiStatements.length = 0;
      attemptCount = 0;
      renderRecords();
      if (typeof window.resetTree === "function") {
        window.resetTree();
      }
    });
  }

  // 監聽 H5P iframe 的 xAPI 事件
  async function initBridge() {
    if (!window.h5pReady) return;
    const iframe = await window.h5pReady;
    if (!iframe || !iframe.contentWindow) return;

    const attachDispatcher = () => {
      const H5P = iframe.contentWindow.H5P;
      if (!H5P || !H5P.externalDispatcher) {
        setTimeout(attachDispatcher, 150);
        return;
      }

      H5P.externalDispatcher.on("xAPI", (event) => {
        const statement = event?.data?.statement;
        if (!statement) return;

        const verbId = statement.verb?.id || "";
        const isAnswered = verbId.endsWith("/answered");
        const result = statement.result;

        // 僅處理單題作答完成事件（排除整份 QuestionSet 總結事件）
        const isSubQuestion = Boolean(statement.context?.contextActivities?.parent);
        if (!isAnswered || !result || !isSubQuestion) return;

        attemptCount++;
        xapiStatements.push(statement);

        const isCorrect =
          typeof result.success === "boolean"
            ? result.success
            : (result.score?.raw || 0) >= (result.score?.max || 1);

        const rawDesc =
          statement.object?.definition?.description?.["zh-Hant"] ||
          statement.object?.definition?.description?.["en-US"] ||
          statement.object?.definition?.name?.["zh-Hant"] ||
          statement.object?.definition?.name?.["en-US"] ||
          "測驗題目";
        const questionText = stripHtml(rawDesc);

        // 解析使用者選擇的選項文字
        let userAnswerText = result.response || "";
        const choices = statement.object?.definition?.choices || [];
        if (choices.length > 0 && result.response !== undefined) {
          const selectedIds = String(result.response).split("[,]");
          const labels = selectedIds.map((id) => {
            const found = choices.find((c) => String(c.id) === String(id));
            return found
              ? stripHtml(found.description?.["zh-Hant"] || found.description?.["en-US"] || id)
              : id;
          });
          userAnswerText = labels.join("、");
        }

        // 取得題號（從 subContentId 或順序推算）
        const questionNo = `第 ${attemptCount} 題`;
        const nowTime = new Date().toLocaleTimeString("zh-TW", { hour12: false });

        // 呼叫 p5.js 知識樹動畫
        if (isCorrect) {
          if (typeof window.addFruit === "function") {
            window.addFruit({ question: questionText, answer: userAnswerText });
          }
        } else {
          if (typeof window.dropLeaves === "function") {
            window.dropLeaves(6);
          }
        }

        records.unshift({
          attempt: attemptCount,
          questionNo,
          question: questionText,
          answer: userAnswerText || (isCorrect ? "正確選項" : "錯誤選項"),
          isCorrect,
          time: nowTime
        });

        renderRecords();
      });
    };

    attachDispatcher();
  }

  initBridge();
})();