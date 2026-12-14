(() => {
  "use strict";
  const byId = id => document.getElementById(id);
  const sheet = byId("worksheet");
  const choices = [...sheet.querySelectorAll(".modes button")];
  const fields = [...sheet.querySelectorAll("textarea")];
  const checks = [...sheet.querySelectorAll('input[type="checkbox"]')];
  const actions = fields.slice(2, 5);
  const ja = document.documentElement.lang === "ja";
  const examples = ja ? [
    ["", "", "", "", "", ""],
    ["授業のレポートに取りかかる", "下書きに見出しが三つある。",
      "課題文をコピーする。", "新しい文書に課題文を貼り付ける。",
      "仮の見出しを三つ書く。", "下書きを開いて、最初の見出しの下に一文書く。"],
    ["日程調整のメールに返信する", "候補日を二つ送った。",
      "受信箱で相手の名前を検索する。", "予定表で空いている日を二つ探す。",
      "候補日を二つ書いて返信する。", "返信の下書きを開いて、木曜日の候補を追記する。"],
    ["洗濯物を片づける", "洗濯かごが空になった。",
      "かごからシャツを一枚取り出す。", "シャツをハンガーにかける。",
      "残ったタオルを棚にしまう。", "洗面所にあるかごからタオルを一枚取る。"]
  ] : [
    ["", "", "", "", "", ""],
    [
      "Reply to the email I’ve been avoiding",
      "I’ve sent two times that work for me.",
      "Open the thread and find the question.",
      "Check my calendar for two free times.",
      "Send a two-line reply with both options.",
      "Open the Thursday visit draft. Add the 2 pm option."
    ],
    [
      "Get ready to call the dentist",
      "Monday’s reminder has the number and two dates.",
      "Save the office number in my contacts.",
      "Pick two mornings when I’m free.",
      "Put the number and dates in a Monday reminder.",
      "Open the reminder. Call and ask about the first date."
    ],
    [
      "Put away the clean laundry",
      "The laundry basket is empty.",
      "Take one shirt out of the basket.",
      "Hang the shirts in the closet.",
      "Put the socks and towels in their drawers.",
      "Start with the socks left in the basket by the bed."
    ]
  ];
  const initial = index => ({ text: [...examples[index]], done: [false, false, false] });
  const drafts = examples.map((_, index) => initial(index));
  const undo = new Map();
  let current = 1;
  const notice = byId("notice");
  const used = new Set();

  // Only event names leave this component. No draft content or example selections.
  function count(event) {
    if (used.has(event)) return;
    try {
      if (localStorage.getItem("obo-analytics") === "no") return;
      window.posthog?.capture?.(event);
      used.add(event);
    } catch (_) { /* Storage and analytics are optional. */ }
  }

  function fit() {
    fields.forEach(field => {
      field.style.height = "auto";
      field.style.height = (field.scrollHeight + 2) + "px";
    });
  }

  function refresh() {
    checks.forEach((box, i) => {
      box.disabled = !actions[i].value.trim();
      if (box.disabled) box.checked = false;
    });
    const total = checks.filter(box => !box.disabled).length;
    const complete = checks.filter(box => box.checked).length;
    byId("progress").textContent = ja ?
      (total ? total + "件中" + complete + "件完了" : "最初の一歩を入力") :
      total ? complete + " of " + total + " done" : "Add a first move";
    byId("copy-plan").disabled = !fields.some(field => field.value.trim());
    byId("undo-clear").hidden = !undo.has(current);
    drafts[current] = { text: fields.map(field => field.value), done: checks.map(box => box.checked) };
    fit();
  }

  function show(index) {
    current = index;
    const name = choices[index].textContent;
    choices.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
    fields.forEach((field, i) => field.value = drafts[index].text[i]);
    checks.forEach((box, i) => box.checked = drafts[index].done[i]);
    byId("sheet-name").textContent = ja ? (index ? name + "の例" : name) : index ? name + " example" : "My task";
    byId("clear-plan").textContent = ja ? (index ? "例に戻す" : "すべて消す") : index ? "Reset example" : "Clear sheet";
    byId("draft-info").textContent = ja ?
      (index ? "記入例は編集できます。白紙から始めるには「自分のタスク」を選んでください。" : "最初の一歩だけでも大丈夫です。残りは空欄でも使えます。") : index ?
      "Edit this example, or choose My task for a separate sheet." :
      "Start with one move. Leave any boxes you don’t need empty.";
    notice.textContent = "";
    refresh();
  }

  choices.forEach((button, i) => button.addEventListener("click", () => show(i)));
  fields.forEach((field, i) => {
    field.addEventListener("input", () => {
      undo.delete(current);
      if (i >= 2 && i <= 4) checks[i - 2].checked = false;
      notice.textContent = "";
      refresh();
    });
  });
  checks.forEach(box => box.addEventListener("change", () => {
    undo.delete(current);
    notice.textContent = "";
    refresh();
  }));
  sheet.addEventListener("change", () => {
    if (actions.some((field, i) => field.value.trim() && field.value !== examples[current][i + 2])) {
      count("breakdown_step_edited");
    }
  });
  byId("clear-plan").addEventListener("click", () => {
    const blank = initial(current);
    if (JSON.stringify(drafts[current]) === JSON.stringify(blank)) return;
    undo.set(current, drafts[current]);
    drafts[current] = blank;
    show(current);
    notice.textContent = ja ? (current ? "記入例に戻しました。" : "消去しました。") : current ? "Example reset." : "Sheet cleared.";
  });
  byId("undo-clear").addEventListener("click", () => {
    drafts[current] = undo.get(current);
    undo.delete(current);
    show(current);
    notice.textContent = ja ? "元に戻しました。" : "Restored.";
  });

  const labels = ja ? ["やること", "今日のゴール", "最初の一歩", "次にすること", "最後にすること", "再開するときのメモ"] :
    ["Task", "Done when", "First move", "Then", "Last move", "When I return"];
  function lines() {
    return fields.map((field, i) => {
      const box = checks[i - 2];
      const mark = box ? (box.checked ? "[x] " : "[ ] ") : "";
      return { label: labels[i], value: field.value.trim(), mark };
    });
  }
  byId("copy-plan").addEventListener("click", async () => {
    const text = lines().filter(row => row.value).map(row =>
      row.mark + row.label + ": " + row.value).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      notice.textContent = ja ? "コピーしました。" : "Plan copied.";
      count("breakdown_plan_copied");
    } catch (_) {
      notice.textContent = ja ? "コピーできません。「印刷・PDF保存」をお使いください。" : "Copy is unavailable. Use Print / Save PDF to keep your plan.";
    }
  });
  function printSheet() {
    const target = byId("print-sheet");
    target.replaceChildren();
    lines().forEach(({ label, value, mark }) => {
      const line = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = mark + label;
      line.append(title, document.createTextNode(value));
      target.append(line);
    });
  }
  byId("print-plan").addEventListener("click", () => {
    printSheet();
    window.print();
  });
  window.addEventListener("beforeprint", printSheet);
  window.addEventListener("afterprint", () => {
    byId("print-sheet").replaceChildren();
    fit();
  });
  window.addEventListener("resize", fit);
  byId("editor").hidden = false;
  show(current);
})();
