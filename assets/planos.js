(() => {
  const box = document.getElementById("cost");
  const result = box.querySelector("output");
  const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  function cents(raw) {
    const value = raw.trim().replace(/^R\$\s*/, "");
    if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(value) && !/^\d+\.\d{1,2}$/.test(value)) return 0;
    const decimal = /^\d+\.\d{1,2}$/.test(value) ? value : value.replace(/\./g, "").replace(",", ".");
    return Math.round(Number(decimal) * 100);
  }
  box.addEventListener("input", () => {
    const [month, year] = [...box.querySelectorAll("input")].map(i => cents(i.value));
    if (!month || !year) {
      result.textContent = "Informe dois preços maiores que zero, como 19,90.";
      return;
    }
    const delta = month * 12 - year;
    const from = Math.floor(year / month) + 1;
    result.textContent = "12 mensalidades custam " + money.format(month * 12 / 100) + ". " +
      (delta > 0 ? "O anual economiza " + money.format(delta / 100) + " em um ano e sai mais barato " +
        (from === 1 ? "desde o primeiro mês." : "a partir do " + from + "º mês.") :
        delta < 0 ? "No mensal, você economiza " + money.format(-delta / 100) + " em um ano." :
        "Os dois planos custam o mesmo por um ano.");
  });
  box.hidden = false;
})();
