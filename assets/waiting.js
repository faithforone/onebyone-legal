(() => {
  "use strict";
  const get = id => document.getElementById(id);
  const form = get("inputs");
  const choices = Array.from(document.querySelectorAll("#calculator .choice button"));
  const ja = document.documentElement.lang === "ja";
  const ideas = ja ? [
    ["メッセージを開いて質問を確認する。", "返事を一文だけ書く。", "返事を下書きして、次の予定を一つ提案する。", "送信はあとでも大丈夫です。"],
    ["スプーンを一本、流しに運ぶ。", "コップとスプーンを洗う。", "コップから洗う。鍋は帰ってから。", "離れる前に水を止めましょう。"],
    ["ファイルを開く。", "見出しと、わかっていることを一つ書く。", "要点を三つ書き、次に続きを書く箇所を決める。", "再開する場所をメモしておきましょう。"],
    ["一息つく。", "椅子に座って肩の力を抜く。", "スマホを置いて、支度の時間まで休む。", "何もしない時間があっても大丈夫です。"]
  ] : [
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
    if (ja) {
      const prefix = t >= 1440 ? "翌日 " : t < -1440 ? "前々日 " : t < 0 ? "前日 " : "";
      return prefix + String(Math.floor(n / 60)).padStart(2, "0") + ":" + String(n % 60).padStart(2, "0");
    }
    const day = t >= 1440 ? " next day" : t < -1440 ? " two days earlier" : t < 0 ? " previous day" : "";
    return (Math.floor(n / 60) % 12 || 12) + ":" + String(n % 60).padStart(2, "0") +
      (n < 720 ? " am" : " pm") + day;
  }
  function duration(n) {
    if (ja) return (n >= 60 ? Math.floor(n / 60) + "時間" : "") + (n % 60 ? (n % 60) + "分" : "");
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
      get("room").textContent = ja ? "入力を確認" : "Check your times";
      get("message").textContent = end <= start
        ? (ja ? "今より後の時刻か「翌日の予定」を選んでください。" : "Choose a later appointment or select Next day.")
        : ja ? "時刻を二つ入力し、分は0から720までの整数にしてください。" : "Enter both times and whole minutes from 0 to 720.";
      return false;
    }
    get("room").textContent = ja ?
      (free > 0 ? "あと" + duration(free) : free === 0 ? "今すぐ支度" : duration(-free) + "不足") :
      free > 0 ? duration(free) + " available" :
      free === 0 ? "Time to get ready" : duration(-free) + " short";
    get("message").textContent = ja ?
      (free > 0 ? clock(stop) + " にアラームを設定しましょう。" :
        free === 0 ? "今から支度を始めましょう。" :
        end - start >= prep + travel ? "今から始めると、余裕が少し減ります。" :
        "余裕をなくしても間に合いません。相手に連絡しましょう。") :
      free > 0 ? "Set a stop alarm for " + clock(stop) + "." :
      free === 0 ? "Start getting ready now." :
      end - start >= prep + travel ? "Start now. You’ll use some of your buffer." :
      "Even without a buffer, this plan runs late. Let them know.";
    get("departure").hidden = travel === 0;
    get("arrival-label").textContent = ja ? (travel === 0 ? "準備完了" : "到着の目安") : travel === 0 ? "Be ready" : "Aim to arrive";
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
      ja ? clock(start) + " 時点で支度まで " + get("room").textContent : get("room").textContent + " from " + clock(start),
      (ja ? "支度開始　" : "Get ready · ") + clock(stop),
      travel && (ja ? "出発　" : "Leave · ") + clock(leave),
      get("arrival-label").textContent + " · " + clock(arrive),
      (ja ? "予定　" : "Appointment · ") + clock(end)
    ].filter(Boolean).join("\n");
    return true;
  }
  function edit() {
    get("mode").textContent = ja ? "入力した時刻" : "Your times";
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
    get("mode").textContent = ja ? "記入例" : "Example";
    select(0);
  });
  choices.forEach((b, i) => b.addEventListener("click", () => select(i)));
  get("copy-times").addEventListener("click", async () => {
    if (!copyText) return;
    try {
      await navigator.clipboard.writeText(copyText);
      get("copied").textContent = ja ? "コピーしました" : "Times copied";
      count("waiting_times_copied");
    } catch (_) {
      get("copied").textContent = ja ? "時刻を選択してコピーしてください。" : "Select the times above to copy them.";
    }
  });
  get("print-plan").addEventListener("click", () => window.print());
  get("interactive").hidden = false;
  select(0);
})();
