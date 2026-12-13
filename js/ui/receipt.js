"use strict";

/** White transaction receipt, shown after money leaves the wallet and from any Activity row. */
const Receipt = (() => {
  const HEADINGS = {
    send: "Money sent",
    receive: "Money received",
    bill: "Bill payment successful",
    "bank-out": "Cash out successful",
    "bank-in": "Cash in successful",
    "savings-deposit": "Savings deposit successful",
    "savings-withdrawal": "Savings withdrawal successful",
    "invest-deposit": "Invest deposit successful",
    "invest-withdrawal": "Invest withdrawal successful",
    bonus: "Welcome credit",
    intl: "Money received",
    card: "Payment successful",
    load: "Load order successful (demo)",
    loan: "Pay Later credit (demo)",
  };

  const heading = (tx) => tx.type === "load" && tx.details?.some(([key, value]) => key === "Payment method" && value === "Vipara Pay Later")
    ? "Pay Later load recorded (demo)"
    : HEADINGS[tx.type] || "Transaction";

  /** 1234567890123 → "1234 567 890 123" (legacy entries fall back to their short id). */
  const refNo = (tx) => (tx.refNo ? tx.refNo.replace(/(\d{4})(\d{3})(\d{3})(\d{3})/, "$1 $2 $3 $4") : tx.id);

  const rows = (tx) => {
    const list = tx.details?.length ? [...tx.details] : [["Description", tx.title]];
    if (tx.note) list.push(["Message", tx.note]);
    return list;
  };

  const amount = (tx) => Fmt.money(Math.abs(tx.amt));

  function html(tx) {
    const list = rows(tx).map(([label, value]) => UI.render("ui-receipt-row", { label, value })).join("");
    const fee = tx.details?.find(([key]) => key === "Pay Later fee (3%)")?.[1] || Fmt.money(0);
    const repaymentTotal = tx.details?.find(([key]) => key === "Repayment total")?.[1] || amount(tx);
    return UI.render("ui-receipt", {
      heading: heading(tx),
      brand: Config.brand,
      amount: amount(tx),
      when: Fmt.receiptTime(tx.ts),
      rows: list,
      fee,
      totalLabel: tx.details?.some(([key]) => key === "Repayment total") ? "Repayment total" : "Total",
      repaymentTotal,
      balanceRow: typeof tx.bal === "number"
        ? UI.render("ui-receipt-row", { label: "Balance after", value: Fmt.money(tx.bal) })
        : "",
      refNo: refNo(tx),
      id: tx.id,
    });
  }

  /** Plain-text version for the clipboard. */
  function text(tx) {
    return [
      `${Config.brand}: ${heading(tx)}`,
      `Amount: ${amount(tx)}`,
      ...rows(tx).map(([k, v]) => `${k}: ${v}`),
      ...(typeof tx.bal === "number" ? [`Balance after: ${Fmt.money(tx.bal)}`] : []),
      `Date and time: ${Fmt.receiptTime(tx.ts)}`,
      `Reference No.: ${refNo(tx)}`,
    ].join("\n");
  }

  return { html, text, show: (tx) => Dom.dialog(html(tx), "Done", "is-receipt") };
})();
