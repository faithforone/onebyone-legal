(() => {
  "use strict";
  const byId = id => document.getElementById(id);
  const sheet = byId("worksheet");
  const choices = [...sheet.querySelectorAll(".modes button")];
  const fields = [...sheet.querySelectorAll("textarea")];
  const checks = [...sheet.querySelectorAll('input[type="checkbox"]')];
  const actions = fields.slice(2, 5);
  const examples = [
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
    byId("progress").textContent = total ? complete + " of " + total + " done" : "Add a first move";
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
    byId("sheet-name").textContent = index ? name + " example" : "My task";
    byId("clear-plan").textContent = index ? "Reset example" : "Clear sheet";
    byId("draft-info").textContent = index ?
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
    notice.textContent = current ? "Example reset." : "Sheet cleared.";
  });
  byId("undo-clear").addEventListener("click", () => {
    drafts[current] = undo.get(current);
    undo.delete(current);
    show(current);
    notice.textContent = "Restored.";
  });

  const labels = ["Task", "Done when", "First move", "Then", "Last move", "When I return"];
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
      notice.textContent = "Plan copied.";
      count("breakdown_plan_copied");
    } catch (_) {
      notice.textContent = "Copy is unavailable. Use Print / Save PDF to keep your plan.";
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
