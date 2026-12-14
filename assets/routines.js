(() => {
  const check = document.getElementById("routine-check");
  const fields = [...check.querySelectorAll("input")];
  const summary = check.querySelector("#summary");
  const limits = check.querySelector("#limits");

  function verdict(id, fits, text) {
    const result = check.querySelector(id);
    result.dataset.fits = String(fits);
    result.textContent = (fits ? "무료 범위" : "한도 초과") + " · " + text;
  }
  function update() {
    const counts = fields.map(field => field.valueAsNumber);
    const groups = counts.filter(n => n > 0).length;
    const total = counts.reduce((sum, n) => sum + n, 0);
    const valid = fields.every(field => field.validity.valid);
    limits.hidden = !valid || !groups;
    if (limits.hidden) {
      summary.textContent = valid ? "습관을 하나 이상 넣어 보세요." : "세 칸에 0부터 99까지 정수를 입력하세요.";
      return;
    }
    summary.textContent = "시간대 " + groups + "개 · 습관 총 " + total + "개";
    const issues = [];
    if (groups > 2) issues.push("루틴 1개 초과");
    if (Math.max(...counts) > 10) issues.push("한 루틴에 최대 10개");
    verdict("#routinery", !issues.length, issues.join(", ") || "루틴 " + groups + "개, 각 10개 이내");
    verdict("#myroutine", total <= 10, total > 10 ? "습관 " + (total - 10) + "개 초과" :
      total === 10 ? "10개 모두 사용" : "습관 " + (10 - total) + "개 남음");
  }
  check.addEventListener("input", update);
  // Count a valid manual edit once per visit to the page. No values or results.
  let counted = false;
  check.addEventListener("change", () => {
    if (counted || limits.hidden) return;
    try {
      if (localStorage.getItem("obo-analytics") === "no") return;
      window.posthog?.capture?.("routine_limits_edited");
      counted = true;
    } catch (_) { /* The comparison is independent of analytics. */ }
  });
  check.querySelectorAll("[data-counts]").forEach(button => {
    button.addEventListener("click", () => {
      button.dataset.counts.split(",").forEach((value, i) => fields[i].value = value);
      update();
    });
  });
  update();
  check.hidden = false;
})();
