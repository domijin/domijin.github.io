/* SOAR Finance — public case study.
 *
 * The example below is synthetic. The references, dates, payers, amounts and
 * the workbook layout are invented for this page; nothing here reproduces a
 * real reconciliation, and no figure on this page is a measured result.
 */
(function () {
  "use strict";

  var MONTHS = {
    en: [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December",
    ],
    zh: [
      "1 月", "2 月", "3 月", "4 月", "5 月", "6 月",
      "7 月", "8 月", "9 月", "10 月", "11 月", "12 月",
    ],
  };

  // Synthetic payments export: the month being closed is March 2026.
  var PAYMENTS = [
    { ref: "PAY-1041", payer: "Donor A", paid: "2026-02-27", amount: 120 },
    { ref: "PAY-1042", payer: "Donor B", paid: "2026-02-28", amount: 75 },
    { ref: "PAY-1043", payer: "Donor C", paid: "2026-03-02", amount: 200 },
    { ref: "PAY-1044", payer: "Donor D", paid: "2026-03-05", amount: 40 },
    { ref: "PAY-1045", payer: "Donor E", paid: "2026-03-28", amount: 150 },
    { ref: "PAY-1046", payer: "Donor F", paid: "2026-03-30", amount: 60 },
    { ref: "PAY-1047", payer: "Donor G", paid: "2026-03-31", amount: 25 },
  ];

  // Synthetic deposit export: what arrived, and when. One deposit can cover
  // several donations, which is why the deposit file cannot say on its own
  // which donations a month contains.
  var DEPOSITS = [
    { ref: "DEP-201", deposited: "2026-03-03", amount: 195, covers: ["PAY-1041", "PAY-1042"] },
    { ref: "DEP-202", deposited: "2026-03-07", amount: 200, covers: ["PAY-1043"] },
    { ref: "DEP-203", deposited: "2026-03-30", amount: 100, covers: ["PAY-1044", "PAY-1046"] },
    { ref: "DEP-204", deposited: "2026-03-31", amount: 25, covers: ["PAY-1047"] },
    { ref: "DEP-205", deposited: "2026-04-02", amount: 150, covers: ["PAY-1045"] },
  ];

  var CLOSING_MONTH = "2026-03";

  var state = {
    lang: new URLSearchParams(location.search).get("lang") === "zh" ? "zh" : "en",
    checkDate: 31,
    rule: "unset",
    approved: false,
    approvedAt: null,
    recorded: null,
  };

  // ---------------------------------------------------------------- helpers

  function t(en, zh) {
    return state.lang === "zh" ? zh : en;
  }

  function day(iso) {
    return parseInt(iso.slice(8), 10);
  }

  function month(iso) {
    return iso.slice(0, 7);
  }

  function monthName(iso) {
    var parts = iso.split("-");
    return MONTHS[state.lang][parseInt(parts[1], 10) - 1];
  }

  function shortDate(iso) {
    if (state.lang === "zh") return iso.slice(0, 4) + " 年 " + monthName(iso) + " " + day(iso) + " 日";
    return day(iso) + " " + monthName(iso) + " " + iso.slice(0, 4);
  }

  function money(value) {
    return value.toFixed(2);
  }

  function depositFor(ref) {
    for (var i = 0; i < DEPOSITS.length; i++) {
      if (DEPOSITS[i].covers.indexOf(ref) !== -1) return DEPOSITS[i];
    }
    return null;
  }

  // Each row is judged twice: once by the date the donor paid, once by the
  // date the money arrived. Where the two answers differ the row needs a
  // reviewer, and the tool does not settle it.
  function inReviewPeriod(iso) {
    return month(iso) === CLOSING_MONTH && day(iso) <= state.checkDate;
  }

  function classify(payment) {
    var deposit = depositFor(payment.ref);
    var byPayment = inReviewPeriod(payment.paid);
    var byDeposit = deposit !== null && inReviewPeriod(deposit.deposited);
    var status;
    if (byPayment === byDeposit) {
      status = byPayment ? "counted" : "open";
    } else {
      status = "review";
    }
    var settled = null;
    if (status === "review" && state.rule !== "unset") {
      settled = state.rule === "payment" ? byPayment : byDeposit;
      status = settled ? "counted" : "open";
    }
    return {
      payment: payment,
      deposit: deposit,
      byPayment: byPayment,
      byDeposit: byDeposit,
      status: status,
      settled: settled,
      settledBy: settled === null ? null : state.rule,
    };
  }

  function rows() {
    return PAYMENTS.map(classify);
  }

  function totals() {
    var counted = 0,
      countedAmount = 0,
      open = 0,
      review = 0;
    rows().forEach(function (row) {
      if (row.status === "counted") {
        counted += 1;
        countedAmount += row.payment.amount;
      } else if (row.status === "open") {
        open += 1;
      } else {
        review += 1;
      }
    });
    var deposited = 0;
    DEPOSITS.forEach(function (d) {
      if (inReviewPeriod(d.deposited)) deposited += d.amount;
    });
    return {
      counted: counted,
      countedAmount: countedAmount,
      open: open,
      review: review,
      deposited: deposited,
    };
  }

  // ----------------------------------------------------------------- render

  function el(id) {
    return document.getElementById(id);
  }

  function tagFor(status) {
    if (status === "counted")
      return '<span class="tag tag-counted">' + t("Counted", "已计入") + "</span>";
    if (status === "open")
      return '<span class="tag tag-open">' + t("Still open", "仍未结") + "</span>";
    return '<span class="tag tag-review">' + t("Needs review", "待复核") + "</span>";
  }

  function renderPayments() {
    var body = el("payments").querySelector("tbody");
    body.innerHTML = rows()
      .map(function (row) {
        var p = row.payment;
        return (
          "<tr><td class=\"ref\">" + p.ref + "</td><td>" + p.payer + "</td><td>" +
          shortDate(p.paid) + "</td><td class=\"num\">" + money(p.amount) +
          "</td><td>" + tagFor(row.status) + "</td></tr>"
        );
      })
      .join("");
  }

  function renderDeposits() {
    var body = el("deposits").querySelector("tbody");
    body.innerHTML = DEPOSITS.map(function (d) {
      var arrived = inReviewPeriod(d.deposited);
      return (
        "<tr><td class=\"ref\">" + d.ref + "</td><td>" + shortDate(d.deposited) +
        "</td><td class=\"num\">" + money(d.amount) + "</td><td>" +
        d.covers.join(", ") +
        (arrived ? "" : " &middot; " + t("after the check date", "晚于基准日")) +
        "</td></tr>"
      );
    }).join("");
  }

  function renderOutcome() {
    var s = totals();
    el("stat-counted").textContent = String(s.counted);
    el("stat-total").textContent = money(s.countedAmount);
    el("stat-deposited").textContent = money(s.deposited);
    el("stat-open").textContent = String(s.open);

    var note = "";
    if (s.review > 0) {
      note = t(
        s.review +
          " unresolved. The total includes only confirmed rows.",
        "还有 " + s.review + " 行待确认。合计仅包含已确认的记录。"
      );
    } else {
      var gap = s.deposited - s.countedAmount;
      note = t(
        "Counted " +
          money(s.countedAmount) +
          " against " +
          money(s.deposited) +
          " deposited by the check date — a difference of " +
          money(Math.abs(gap)) +
          ".",
        "计入 " +
          money(s.countedAmount) +
          "，截至当日到账 " +
          money(s.deposited) +
          "，差额 " +
          money(Math.abs(gap)) +
          "。"
      );
    }
    el("outcome-note").textContent = note;
  }

  function renderEvidence() {
    var box = el("evidence");
    var review = rows().filter(function (row) {
      return row.status === "review" || row.settled !== null;
    });
    if (!review.length) {
      box.innerHTML =
        '<p class="control-note">' +
        t(
          "Nothing is in dispute at this check date.",
          "在这个核对基准日下没有需要裁定的分歧。"
        ) +
        "</p>";
      return;
    }
    box.innerHTML = review
      .map(function (row) {
        var p = row.payment;
        var d = row.deposit;
        var lines =
          "<span>" + t("Paid", "付款") + ": " + shortDate(p.paid) + " · " + money(p.amount) + "</span>" +
          "<span>" +
          t("Deposited", "到账") +
          ": " +
          (d ? shortDate(d.deposited) + " · " + d.ref : t("no deposit found", "未找到存款记录")) +
          "</span>" +
          "<span>" +
          t("By payment date", "按付款日期") +
          ": " +
          (row.byPayment ? t("in March", "属于 3 月") : t("not in March", "不属于 3 月")) +
          " · " +
          t("by deposit date", "按到账日期") +
          ": " +
          (row.byDeposit ? t("in March", "属于 3 月") : t("not in March", "不属于 3 月")) +
          "</span>";
        var verdict;
        if (row.settled === null) {
          verdict =
            '<span class="tag tag-review">' +
            t("Not yet settled — the tool does not choose", "尚未确认 —— 工具不替人决定") +
            "</span>";
        } else {
          verdict =
            '<span class="evidence-settled">' +
            t("Settled by the reviewer on the ", "由复核者按") +
            (row.settledBy === "payment"
              ? t("payment date", "付款日期")
              : t("deposit date", "到账日期")) +
            t(".", " 确认。") +
            "</span>";
        }
        return (
          '<div class="evidence-row"><div class="evidence-head"><strong>' +
          p.ref +
          " · " +
          p.payer +
          "</strong>" +
          verdict +
          '</div><div class="evidence-evidence">' +
          lines +
          "</div></div>"
        );
      })
      .join("");
  }

  function renderApproval() {
    var s = totals();
    var approve = el("approve");
    var text = el("approval-text");
    approve.disabled = state.approved || s.review > 0 || state.rule === "unset";
    if (state.approved) {
      text.textContent = t(
        "Approved by the reviewer at " +
          state.approvedAt +
          ". The rows and totals are frozen.",
        "复核者已于 " + state.approvedAt + " 批准。记录和合计已锁定。"
      );
      el("frozen").hidden = false;
    } else {
      el("frozen").hidden = true;
      text.textContent = t(
        s.review > 0
          ? "This month cannot be approved while " + s.review + " row(s) are unsettled."
          : "Nothing is in dispute. Approving freezes the practice workbook for this month.",
        s.review > 0
          ? "还有 " + s.review + " 行未确认，本月无法批准。"
          : "没有待裁定的分歧。批准即冻结本月的演练工作簿。"
      );
    }
  }

  function renderImporter() {
    var record = el("record");
    var button = el("record-btn");
    button.disabled = !state.approved;
    if (!state.recorded) {
      record.hidden = true;
      record.innerHTML = "";
      return;
    }
    record.hidden = false;
    function line(value) {
      var span = document.createElement("span");
      span.textContent = value;
      return span;
    }
    var heading = line(t("Recorded by hand", "手工记录") + " · " + state.recorded.at);
    heading.className = "manual";
    record.replaceChildren(
      heading,
      line(state.recorded.ref + " — " + state.recorded.note),
      line(t("Entered by", "录入人") + " · " + state.recorded.by),
      line(t("This example does not run or verify an import.", "本示例不会执行或核验导入。"))
    );
  }

  function render() {
    el("check-date-out").textContent =
      shortDate(CLOSING_MONTH + "-" + String(state.checkDate).padStart(2, "0"));
    renderPayments();
    renderDeposits();
    renderOutcome();
    renderEvidence();
    renderApproval();
    renderImporter();
  }

  // ------------------------------------------------------------------ i18n

  function applyLanguage() {
    document.documentElement.lang = state.lang === "zh" ? "zh-CN" : "en-GB";
    el("stage-by").placeholder = t("a fictional name", "虚构姓名");
    el("stage-ref").placeholder = t("e.g. STG-0000", "例如 STG-0000");
    el("stage-note").placeholder = t("a short note", "简短说明");
    var nodes = document.querySelectorAll("[data-en][data-zh]");
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].textContent =
        state.lang === "zh"
          ? nodes[i].getAttribute("data-zh")
          : nodes[i].getAttribute("data-en");
    }
    var buttons = document.querySelectorAll(".lang-toggle button");
    for (var j = 0; j < buttons.length; j++) {
      buttons[j].setAttribute(
        "aria-pressed",
        buttons[j].getAttribute("data-lang") === state.lang ? "true" : "false"
      );
    }
    render();
  }

  // ------------------------------------------------------------------ wire

  document.addEventListener("DOMContentLoaded", function () {
    var langButtons = document.querySelectorAll(".lang-toggle button");
    for (var i = 0; i < langButtons.length; i++) {
      langButtons[i].addEventListener("click", function (event) {
        state.lang = event.currentTarget.getAttribute("data-lang");
        applyLanguage();
      });
    }

    el("check-date").addEventListener("input", function (event) {
      state.checkDate = parseInt(event.target.value, 10);
      render();
    });

    var ruleButtons = document.querySelectorAll("#rule button");
    for (var j = 0; j < ruleButtons.length; j++) {
      ruleButtons[j].addEventListener("click", function (event) {
        state.rule = event.currentTarget.getAttribute("data-rule");
        for (var k = 0; k < ruleButtons.length; k++) {
          ruleButtons[k].setAttribute(
            "aria-pressed",
            ruleButtons[k] === event.currentTarget ? "true" : "false"
          );
        }
        render();
      });
    }

    el("approve").addEventListener("click", function () {
      if (state.approved) return;
      state.approved = true;
      state.approvedAt = new Date().toLocaleString(
        state.lang === "zh" ? "zh-CN" : "en-GB",
        { hour12: false }
      );
      el("check-date").disabled = true;
      for (var m = 0; m < ruleButtons.length; m++) ruleButtons[m].disabled = true;
      render();
    });

    el("record-btn").addEventListener("click", function () {
      if (!state.approved) return;
      var ref = el("stage-ref").value.trim();
      var note = el("stage-note").value.trim();
      var by = el("stage-by").value.trim();
      if (!ref || !note || !by) {
        el("stage-note").focus();
        return;
      }
      state.recorded = {
        ref: ref,
        note: note,
        by: by,
        at: new Date().toLocaleString(
          state.lang === "zh" ? "zh-CN" : "en-GB",
          { hour12: false }
        ),
      };
      render();
    });

    applyLanguage();
  });
})();
