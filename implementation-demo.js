(() => {
  "use strict";

  const steps = {
    bpo: [
      ['[aria-controls="impl-unit-2207"]', "Элеватор ЭЛ-2207 уже в бригаде КРС-1. Через шесть дней истекает срок дефектоскопии."],
      ["#impl-unit-docs-tab", "Во вкладке «Документы» сразу видно, что копия паспорта отсутствует."],
      ["#impl-unit-act", "Акт дефектоскопии можно открыть из той же карточки."],
      ['[aria-controls="impl-unit-2208"]', "ЭЛ-2208 сейчас на складе. Срок дефектоскопии до 4 февраля."],
      ['[aria-controls="impl-unit-gauge"]', "У манометра свой срок поверки и отдельное свидетельство."],
      ['[data-view="consumables"]', "В отдельном разделе видно, сколько расходников выдали по норме."],
      ['[aria-controls="impl-issue"]', "Открываем выдачу отрезных кругов по бригаде."],
      ["#impl-quantity", "Если выдать 12 шт., расход превысит норму на 4 шт.", 12],
      ['[aria-controls="impl-issue-log"]', "В журнале видны предыдущие выдачи."],
      ['[data-view="pipes"]', "В разделе трубы остаток виден в штуках и метрах."],
      ['[aria-controls="impl-pipe-log"]', "По НКТ 73 видно, сколько трубы передано и какой бригаде."],
    ],
    tb: [
      ['[aria-controls="impl-vehicle-detail"]', "Пропуск на вагон истекает через 8 дней. Вагон уже на объекте."],
      ['[aria-controls="impl-vehicle-copy"]', "Ответственный и копия пропуска доступны из карточки."],
      ['[data-view="people"]', "Тот же контроль действует для документов сотрудников."],
      ['[aria-controls="impl-migrant-detail"]', "Патент заканчивается за четыре дня до конца вахты. Кадры успевают проверить основание до выезда."],
      ['[aria-controls="impl-person-detail"]', "У бурильщика на вахте срок обучения истекает через 5 дней."],
      ['[aria-controls="impl-person-copy"]', "Из карточки открывается учебная копия протокола проверки знаний."],
      ['[aria-controls="impl-person-pass"]', "Личный пропуск помощника бурильщика истекает через 7 дней. Он уже на объекте."],
      ['[aria-controls="impl-person-pass-copy"]', "В учебной копии виден срок действия личного пропуска."],
      ['[data-view="gear"]', "По номеру стропа видно, когда нужна очередная проверка."],
      ['[aria-controls="impl-gear-detail"]', "Для СТ-041, который уже в бригаде, подбираем готовый строп со склада."],
      ["[data-sling-confirm]", "СТ-058 выдан бригаде. СТ-041 направлен на проверку. Оба движения видны в журнале."],
    ],
  };

  const delay = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const narrowScreen = matchMedia("(max-width: 760px)");
  let stopActiveDemo;

  for (const root of document.querySelectorAll("[data-impl]")) {
    const screen = root.querySelector(".impl-screen");
    const play = root.querySelector("[data-play]");
    const playIcon = root.querySelector("[data-play-icon]");
    const playLabel = root.querySelector("[data-play-label]");
    const caption = root.querySelector("[data-caption]");
    const cursor = root.querySelector(".impl-cursor");
    const views = Array.from(root.querySelectorAll("[data-view]"));
    const panes = root.querySelectorAll("[data-pane]");
    const expanders = root.querySelectorAll("[data-expand]");
    const quantity = root.querySelector("#impl-quantity");
    const result = root.querySelector("#impl-result");
    const initialCaption = caption.textContent;
    let currentRun;
    let target;
    let mobileRow;

    function showView(view) {
      for (const button of views) button.setAttribute("aria-pressed", button.dataset.view === view);
      for (const pane of panes) pane.hidden = pane.dataset.pane !== view;
    }

    function showDetails(button, expanded) {
      button.setAttribute("aria-expanded", expanded);
      document.getElementById(button.getAttribute("aria-controls")).hidden = !expanded;
    }

    function updateQuantity() {
      const requested = quantity.valueAsNumber;
      const valid = Number.isInteger(requested) && !quantity.validity.badInput && quantity.validity.valid;
      quantity.setAttribute("aria-invalid", String(!valid));
      if (!valid) {
        result.textContent = "Введите целое количество от 0 до 999 шт.";
        result.setAttribute("data-warning", "");
        return;
      }
      const issued = 12;
      const limit = 20;
      const total = issued + requested;
      const balance = limit - total;
      const note = balance < 0 ? `Превышение на ${-balance} шт.` :
        balance === 0 ? "Норма исчерпана." : `Остаток по норме — ${balance} шт.`;
      result.textContent = `${total} из ${limit} шт. после выдачи. ${note}`;
      result.toggleAttribute("data-warning", balance < 0);
    }

    function clearTarget() {
      target?.removeAttribute("data-demo-aim");
      target = undefined;
    }

    function clearMobileRow() {
      mobileRow?.parentElement.removeAttribute("data-demo-one-row");
      mobileRow?.removeAttribute("data-demo-current");
      mobileRow = undefined;
    }

    function stop(message) {
      if (!currentRun) return;
      currentRun = undefined;
      stopActiveDemo = undefined;
      clearTarget();
      clearMobileRow();
      cursor.hidden = true;
      playIcon.textContent = "▶";
      playLabel.textContent = "Повторить";
      play.setAttribute("aria-label", `Повторить автопоказ ${root.dataset.impl === "bpo" ? "БПО" : "ТБ"}`);
      caption.textContent = message;
    }

    function takeControl() {
      stop("Автопоказ остановлен. Продолжайте в своём темпе.");
    }

    function pointAt(element) {
      const bounds = screen.getBoundingClientRect();
      const item = element.getBoundingClientRect();
      const x = item.left - bounds.left + Math.min(item.width * .6, item.width - 18);
      const y = item.top - bounds.top + item.height * .55;
      cursor.style.transform = `translate(${x}px, ${y}px)`;
    }

    async function start() {
      stopActiveDemo?.();
      const run = {};
      currentRun = run;
      stopActiveDemo = takeControl;
      for (const button of expanders) showDetails(button, false);
      root.querySelector('[data-card-tabs] [role="tab"]')?.click();
      root.querySelector('[data-sling-reset]')?.click();
      for (const documentView of root.querySelectorAll('.case-document[open]')) documentView.open = false;
      showView(views[0].dataset.view);
      if (quantity) {
        quantity.value = "4";
        updateQuantity();
      }
      playIcon.textContent = "■";
      playLabel.textContent = "Остановить";
      play.setAttribute("aria-label", `Остановить автопоказ ${root.dataset.impl === "bpo" ? "БПО" : "ТБ"}`);
      caption.textContent = initialCaption;
      cursor.hidden = false;
      cursor.style.transition = "none";
      cursor.style.transform = "translate(12px, 8px)";
      if (narrowScreen.matches) {
        root.scrollIntoView({ block: "start", behavior: reducedMotion.matches ? "instant" : "smooth" });
      }
      await delay(180);

      for (const [selector, description, value] of steps[root.dataset.impl]) {
        if (currentRun !== run) return;
        clearTarget();
        target = root.querySelector(selector);
        if (narrowScreen.matches) {
          if (target.matches("[data-view]")) clearMobileRow();
          if (target.matches(".impl-pane > [data-expand]")) {
            if (mobileRow) showDetails(mobileRow, false);
            clearMobileRow();
            mobileRow = target;
            mobileRow.setAttribute("data-demo-current", "");
            mobileRow.parentElement.setAttribute("data-demo-one-row", "");
          }
        } else {
          const bounds = target.getBoundingClientRect();
          if (bounds.top < 0 || bounds.bottom > window.innerHeight) {
            target.scrollIntoView({ block: "nearest", behavior: "instant" });
          }
        }
        const motion = !reducedMotion.matches && getComputedStyle(cursor).display !== "none";
        cursor.style.transition = motion ? "transform 440ms ease-out" : "none";
        pointAt(target);
        await delay(motion ? 460 : 180);
        if (currentRun !== run) return;
        target.setAttribute("data-demo-aim", "");
        await delay(220);
        if (currentRun !== run) return;
        if (value === undefined) {
          target.click();
        } else {
          quantity.value = String(value);
          updateQuantity();
        }
        caption.textContent = description;
        if (!narrowScreen.matches && caption.getBoundingClientRect().bottom > window.innerHeight) {
          caption.scrollIntoView({ block: "nearest", behavior: "instant" });
        }
        await delay(1250);
      }

      if (currentRun === run) stop("Показ завершён. Попробуйте управлять экраном сами.");
    }

    for (const button of views) button.addEventListener("click", () => {
      showView(button.dataset.view);
      if (!currentRun && root.dataset.impl === "bpo") caption.textContent = button.dataset.hint || initialCaption;
    });
    for (const button of expanders) {
      button.addEventListener("click", () => showDetails(button, button.getAttribute("aria-expanded") !== "true"));
    }
    if (quantity) {
      quantity.addEventListener("input", updateQuantity);
      updateQuantity();
    }
    root.addEventListener("click", (event) => {
      if (event.isTrusted && !play.contains(event.target)) takeControl();
    }, true);
    screen.addEventListener("pointerdown", takeControl);
    screen.addEventListener("focusin", takeControl);
    play.addEventListener("click", () => currentRun ? takeControl() : start());
    root.hidden = false;
  }
})();
