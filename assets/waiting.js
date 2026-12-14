(() => {
  "use strict";
  const get = id => document.getElementById(id);
  const form = get("inputs");
  const choices = Array.from(document.querySelectorAll("#calculator .choice button"));
  const ideas = [
    ["Find the message and read the question.", "Draft the answer in one sentence.", "Write a rough reply. Cut it down to the answer and one next step.", "A draft is enough. Decide when to send it later."],
    ["Put one spoon in the sink.", "Wash a cup and a spoon.", "Wash the cups first. Leave the pans for later.", "Turn off the tap before you go."],
    ["Open the file.", "Type a heading and one fact you know.", "Write three rough bullets. Pick one to expand later.", "Leave yourself a note about where to resume."],
    ["Take a breath.", "Sit down and let your shoulders drop.", "Put the phone down and rest until the alarm rings.", "You can leave this time empty."]
  ];
  let choice = 0;
  let lastTravel = get("travel").defaultValue;
  let copyText = "";
  const counted = new Set();
  // Only record actions, once per page. Never attach entered or computed values.
  function count(event) {
    if (counted.has(event)) return;
    try {
      if (localStorage.getItem("obo-analytics") === "no") return;
      window.posthog?.capture?.(event);
      counted.add(event);
    } catch (_) { /* The calculator also works without analytics or storage. */ }
  }
  function clock(t) {
    const n = ((t % 1440) + 1440) % 1440;
    const day = t >= 1440 ? " next day" : t < 0 ? " previous day" : "";
    return (Math.floor(n / 60) % 12 || 12) + ":" + String(n % 60).padStart(2, "0") +
      (n < 720 ? " am" : " pm") + day;
  }
  function duration(n) {
    return [n >= 60 && Math.floor(n / 60) + " hr", n % 60 && (n % 60) + " min"].filter(Boolean).join(" ");
  }
  function update() {
    const start = get("begin").valueAsNumber / 60000;
    const end = get("end").valueAsNumber / 60000 + (get("tomorrow").checked ? 1440 : 0);
    const video = get("remote").checked;
    const prep = get("prep").valueAsNumber;
    const travel = video ? 0 : get("travel").valueAsNumber;
    const buffer = get("buffer").valueAsNumber;
    const arrive = end - buffer;
    const leave = arrive - travel;
    const stop = leave - prep;
    const free = stop - start;
    const valid = form.checkValidity() && end > start;
    get("actions").hidden = get("times").hidden = !valid;
    get("options").hidden = !valid || free <= 0;
    get("copied").textContent = "";
    copyText = "";
    if (!valid) {
      get("room").textContent = "Check your times";
      get("message").textContent = end <= start
        ? "Choose a later appointment or select Next day."
        : "Enter both times and whole minutes from 0 to 720.";
      return false;
    }
    get("room").textContent = free > 0 ? duration(free) + " available" :
      free === 0 ? "Time to get ready" : duration(-free) + " short";
    get("message").textContent = free > 0 ? "Set a stop alarm for " + clock(stop) + "." :
      free === 0 ? "Start getting ready now." :
      end - start >= prep + travel ? "Start now. You’ll use some of your buffer." :
      "Even without a buffer, this plan runs late. Let them know.";
    get("departure").hidden = travel === 0;
    get("arrival-label").textContent = travel === 0 ? "Be ready" : "Aim to arrive";
    get("stop").textContent = clock(stop);
    get("leave").textContent = clock(leave);
    get("arrive").textContent = clock(arrive);
    const parts = [Math.max(0, free), prep, travel, buffer];
    document.querySelectorAll("#calculator .band i").forEach((part, i) => {
      part.hidden = parts[i] === 0;
      part.style.flexGrow = parts[i];
    });
    get("suggest").textContent = ideas[choice][free < 3 ? 0 : free < 10 ? 1 : 2];
    get("finish").textContent = ideas[choice][3];
    copyText = [
      get("room").textContent + " from " + clock(start),
      "Get ready · " + clock(stop),
      travel && "Leave · " + clock(leave),
      get("arrival-label").textContent + " · " + clock(arrive),
      "Appointment · " + clock(end)
    ].filter(Boolean).join("\n");
    return true;
  }
  function edit() {
    get("mode").textContent = "Your times";
    update();
  }
  function recordEdit() {
    if (copyText && Array.from(form.elements).some(input =>
      input.tagName === "INPUT" && (input.type === "checkbox"
        ? input.checked !== input.defaultChecked : input.value !== input.defaultValue))) {
      count("waiting_plan_changed");
    }
  }
  form.addEventListener("submit", e => e.preventDefault());
  form.addEventListener("input", edit);
  form.addEventListener("change", recordEdit);
  get("remote").addEventListener("input", () => {
    const travel = get("travel");
    if (get("remote").checked) lastTravel = travel.value;
    travel.disabled = get("remote").checked;
    travel.value = travel.disabled ? "0" : lastTravel;
  });
  get("now").addEventListener("click", () => {
    const now = new Date();
    get("begin").value = [now.getHours(), now.getMinutes()].map(n => String(n).padStart(2,"0")).join(":");
    edit();
    recordEdit();
  });
  function select(index) {
    choice = index;
    choices.forEach((b, i) => b.setAttribute("aria-pressed", String(index === i)));
    update();
  }
  get("restore-example").addEventListener("click", () => {
    form.reset();
    get("travel").disabled = false;
    get("mode").textContent = "Example";
    select(0);
  });
  choices.forEach((b, i) => b.addEventListener("click", () => select(i)));
  get("copy-times").addEventListener("click", async () => {
    if (!copyText) return;
    try {
      await navigator.clipboard.writeText(copyText);
      get("copied").textContent = "Times copied";
      count("waiting_times_copied");
    } catch (_) {
      get("copied").textContent = "Select the times above to copy them.";
    }
  });
  get("print-plan").addEventListener("click", () => window.print());
  get("interactive").hidden = false;
  select(0);
})();
