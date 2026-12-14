(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const tasks = $("tasks");
  let single = false;
  let restore;
  const done = [];
  const previous = new Set();
  const rows = () => Array.from(tasks.children);
  const label = row => row.querySelector(".name").value.trim();
  const clock = minutes => {
    const hour = Math.floor(minutes / 60) % 24;
    return (hour % 12 || 12) + ":" + String(minutes % 60).padStart(2, "0") + (hour < 12 ? " am" : " pm");
  };
  function add(name = "", minutes = 10) {
    const row = $("row").content.firstElementChild.cloneNode(true);
    row.querySelector(".name").value = name;
    row.querySelector("input[type=number]").value = minutes;
    tasks.append(row);
    return row;
  }
  function updateRows() {
    rows().forEach((row, i) => {
      const n = i + 1;
      row.querySelector(".name").setAttribute("aria-label", "Task " + n);
      row.querySelector("input[type=number]").setAttribute("aria-label", "Minutes for task " + n);
      row.querySelector(".remove").setAttribute("aria-label", "Remove task " + n);
      const up = row.querySelector(".up");
      up.disabled = !i;
      up.setAttribute("aria-label", "Move task " + n + " up");
    });
    render();
  }
  function part(parent, tag, text) {
    const el = document.createElement(tag);
    el.textContent = text;
    parent.append(el);
    return el;
  }
  function render() {
    const start = $("start").valueAsNumber / 60000;
    const end = $("end").valueAsNumber / 60000;
    const span = (end - start + 1440) % 1440;
    const named = rows().filter(label);
    const error = !span ? "Choose two different times." :
      !named.length ? "Type a task to see what fits." :
      named.some(row => !row.querySelector("input[type=number]").validity.valid) ?
        "Use whole minutes from 1 to 1,439 for each task." : "";
    $("output").hidden = $("print").disabled = !!error;
    $("summary").textContent = error;
    if (error) return;

    let used = 0;
    const planned = [], later = [];
    for (const row of [...done, ...named.filter(row => !done.includes(row))]) {
      const minutes = row.querySelector("input[type=number]").valueAsNumber;
      const item = { row, minutes, name: label(row), time: start + used };
      if (previous.has(row) || (done.includes(row) && minutes > span - used)) {
        planned.push({ ...item, time: null });
      } else if (minutes <= span - used) {
        planned.push(item);
        used += minutes;
      } else {
        later.push(item);
      }
    }
    const active = planned.filter(item => !done.includes(item.row));
    $("summary").textContent = used + " of " + span + " min planned";
    $("scale").replaceChildren();
    for (const item of planned.filter(item => item.time !== null)) part($("scale"), "span", "").style.flexGrow = item.minutes;
    if (span > used) part($("scale"), "i", "").style.flexGrow = span - used;
    $("window").textContent = clock(start) + " – " + clock(end) +
      (end < start ? " tomorrow" : "") + " · " + (span - used) + " min spare";
    $("queue").replaceChildren();
    $("fits").textContent = single ? "Current task" : done.length ? "Your tasks" : "Fits now";
    $("focus").textContent = single ? "Show all" : "One at a time";
    $("focus").setAttribute("aria-pressed", String(single));
    $("focus").hidden = !planned.length && !single;
    $("plan").classList.toggle("single", single);
    if (!planned.length) part($("queue"), "li", "Nothing fits yet. Try a smaller first step.");
    else if (single && !active.length) part($("queue"), "li", "All planned tasks done.").className = "finished";
    for (const item of planned) {
      const li = part($("queue"), "li", "");
      li.classList.toggle("offstage", single && item !== active[0]);
      const check = part(li, "button", "");
      const checked = done.includes(item.row);
      check.setAttribute("role", "checkbox");
      check.setAttribute("aria-checked", String(checked));
      check.setAttribute("aria-label", item.name);
      check.textContent = checked ? "✓" : "";
      check.onclick = () => {
        changed();
        if (checked) { done.splice(done.indexOf(item.row), 1); previous.delete(item.row); }
        else done.push(item.row);
        render();
        ($("queue").querySelector('li:not(.offstage) button[aria-checked="false"]') || $("undo")).focus({preventScroll:true});
      };
      const text = part(li, "div", "");
      part(text, "strong", item.name);
      part(text, "small", item.time === null ? "Already done" : clock(item.time) + " – " + clock(item.time + item.minutes));
      part(li, "span", item.minutes + " min");
    }
    $("later").replaceChildren();
    $("overflow").hidden = !later.length;
    for (const item of later) {
      const li = part($("later"), "li", "");
      part(li, "strong", item.name);
      part(li, "span", item.minutes + " min");
    }
    $("completed").textContent = done.length ? done.length + " done" : "";
    $("undo").hidden = !done.length;
  }
  function remove(targets) {
    const old = rows(), completed = done.slice(), before = [...previous];
    targets.forEach(row => { previous.delete(row); row.remove(); });
    if (!tasks.children.length) add();
    done.splice(0, done.length, ...completed.filter(row => !targets.includes(row)));
    restore = () => {
      previous.clear();
      before.forEach(row => previous.add(row));
      tasks.replaceChildren(...old);
      done.splice(0, done.length, ...completed);
      updateRows();
    };
    $("restore").hidden = false;
    $("restore").textContent = targets.length > 1 ? "Undo clear" : "Undo remove";
    updateRows();
    tasks.querySelector(".name").focus({preventScroll:true});
  }
  function changed() {
    $("restore").hidden = true;
    restore = null;
  }
  tasks.onclick = event => {
    const button = event.target.closest("button");
    if (!button) return;
    const row = button.closest("li");
    if (button.matches(".remove")) remove([row]);
    else if (row.previousElementSibling) {
      changed();
      tasks.insertBefore(row, row.previousElementSibling);
      updateRows();
      (button.disabled ? row.querySelector(".name") : button).focus();
    }
  };
  $("planner").oninput = event => {
    changed();
    if (event.target.id === "start") done.forEach(row => previous.add(row));
    const row = event.target.closest("li");
    if (row && done.includes(row) && !label(row)) {
      done.splice(done.indexOf(row), 1);
      previous.delete(row);
    }
    render();
  };
  $("now").onclick = () => {
    done.forEach(row => previous.add(row));
    const date = new Date();
    $("start").valueAsNumber = (date.getHours() * 60 + date.getMinutes()) * 60000;
    changed();
    render();
  };
  $("reset").onclick = () => remove(rows());
  $("restore").onclick = () => { restore(); $("restore").hidden = true; };
  $("add").onclick = () => {
    changed();
    const row = add();
    updateRows();
    row.querySelector(".name").focus();
  };
  $("focus").onclick = () => {
    single = !single;
    render();
    $(single ? "plan" : "planner").scrollIntoView({ block: "nearest" });
  };
  $("undo").onclick = () => { previous.delete(done.pop()); render(); };
  $("print").onclick = () => window.print();
  add("Reply to Jo", 10);
  add("Pack bag", 15);
  add("Draft report", 30);
  updateRows();
  $("planner").hidden = false;
})();
