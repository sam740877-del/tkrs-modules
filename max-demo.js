(() => {
  "use strict";
  const root = document.getElementById("max-demo");
  if (!root) return;

  const master = "Мастер КРС-7";
  const service = "Энергослужба КРС";
  const technician = "Электромонтёр КРС-7";
  const chief = "Главный энергетик";
  const scenarios = {
    requests: {
      name: "Модуль учёта заявок",
      subject: "Заменить два светильника в вагоне-сушилке",
      owner: "КРС-7 · Энергослужба КРС",
      meta: "Срочно · срок 17.12.2026",
      reason: "Второй светильник не включается.",
      prompt: "Проверьте заявку перед подачей.",
      states: {
        draft: [master, "Ещё не подана"],
        work: [service, "В работе"],
        check: [master, "Ждёт приёмки"],
        reason: [master, "Ждёт приёмки"],
        retry: [service, "В работе"],
        closed: [master, "Закрыта"],
        manager: ["Руководитель участка", "Закрыта в срок"],
      },
    },
    elektro: {
      name: "Модуль учёта электрооборудования",
      subject: "Замена газоанализатора ДЕМО-014 на ДЕМО-028",
      owner: "КРС-7 · Плановая замена",
      meta: "Причина · подходит срок поверки",
      reason: "Нужно сверить номер установленного прибора.",
      prompt: "У газоанализатора ДЕМО-014 скоро истекает поверка. Передайте сведения о замене главному энергетику.",
      states: {
        draft: [technician, "Замена не оформлена"],
        review: [chief, "На подтверждении"],
        dispute: [chief, "На подтверждении"],
        approved: [chief, "Замена подтверждена"],
        disputed: [technician, "Замена оспорена"],
      },
    },
  };
  const fixedScenario = root.dataset.fixedScenario;
  const requestedScenario = fixedScenario || new URLSearchParams(location.search).get("scenario");
  let scenarioKey = requestedScenario === "elektro" ? "elektro" : "requests";
  let scenario = scenarios[scenarioKey];
  let stage = "draft";
  let returns = 0;

  function node(tag, name, text) {
    const el = document.createElement(tag);
    if (name) el.className = "mx-" + name;
    if (text) el.textContent = text;
    return el;
  }

  function button(text, action, style = "plain") {
    const btn = node("button", style, text);
    btn.type = "button";
    btn.addEventListener("click", action);
    return btn;
  }

  const label = node("span", "label", "Интерактивный пример · тестовые данные");
  label.id = "mx-label";
  root.setAttribute("role", "region");
  root.setAttribute("aria-labelledby", label.id);
  const top = node("div", "top");
  const tools = node("div", "tools");
  top.append(label, tools);
  const choices = node("div", "choices");
  choices.setAttribute("role", "group");
  choices.setAttribute("aria-label", "Рабочий сценарий");
  for (const [key, item] of Object.entries(fixedScenario ? {} : scenarios)) {
    const choice = button(item.name, () => {
      if (scenarioKey === key) return;
      scenarioKey = key;
      scenario = item;
      reset("draft", false);
      live.textContent = "Выбран сценарий «" + item.name + "». Сейчас вы — " + item.states.draft[0] + ".";
    }, "choice");
    choice.dataset.scenarioChoice = key;
    choices.append(choice);
  }
  const content = node("div", "content");
  const phoneFigure = node("figure", "phone-figure");
  const phone = node("div", "phone");
  const screen = node("div", "screen");
  const header = node("div", "header");
  const role = node("strong", "role");
  header.append(node("span", "cap", "Сейчас вы"), role);
  const thread = node("div", "thread");
  thread.tabIndex = 0;
  thread.setAttribute("role", "region");
  thread.setAttribute("aria-label", "Переписка по заявке");
  const controls = node("div", "controls");
  const actions = node("div", "actions");
  controls.append(actions);
  screen.append(header, thread, controls);
  phone.append(screen);

  phoneFigure.append(phone, node("figcaption", "source", "Интерактивная симуляция MAX · тестовые данные"));
  const desktop = document.getElementById("max-desktop-proof");
  desktop.hidden = false;
  const live = node("div", "sr");
  live.setAttribute("role", "status");
  live.setAttribute("aria-atomic", "true");
  const progress = document.getElementById("request-progress");
  const requestSteps = { draft: 0, work: 1, check: 2, reason: 2, retry: 1, closed: 3, manager: 3 };
  content.append(phoneFigure, desktop);
  root.replaceChildren(top, content, live);
  if (!fixedScenario) root.prepend(choices);

  function message(type, text) {
    const row = node("div", type);
    if (type === "out") row.append(node("b", "sender", scenario.states[stage][0]));
    row.append(document.createTextNode(text));
    thread.append(row);
  }

  function step(next, outgoing, incoming) {
    message("out", outgoing);
    message("in", incoming);
    const [newRole, newStatus] = scenario.states[next];
    const handoff = newRole !== scenario.states[stage][0] ? "Теперь вы — " + newRole : "";
    if (handoff) message("handoff", handoff);
    live.textContent = [incoming, handoff, "На компьютере — " + newStatus].filter(Boolean).join(" ");
    render(next);
  }

  function cancelReturn() {
    if (stage === "dispute") {
      step("review", "Отмена", "Замена по-прежнему ждёт вашего решения.");
    } else {
      step("check", "Отмена", "Возврат отменён. Заявка по-прежнему ждёт вашей приёмки.");
    }
  }

  function returnForm() {
    const dispute = stage === "dispute";
    const form = node("form", "form");
    const prompt = node("strong", "field-label", dispute ? "Пример причины оспаривания" : "Пример причины возврата");
    const input = node("p", "reason", scenario.reason);
    const submit = node("button", "primary", "Отправить причину");
    submit.type = "submit";
    form.addEventListener("submit", event => {
      event.preventDefault();
      if (dispute) {
        step("disputed", scenario.reason, "Главный энергетик оспорил замену. В реестре у КРС-7 по-прежнему числится ДЕМО-014.");
      } else {
        returns++;
        step("retry", scenario.reason, "Заявка №1 снова в работе. Исправьте замечание мастера и сдайте работу повторно.");
      }
    });
    form.append(prompt, input, submit, button("Отмена", cancelReturn));
    return form;
  }

  function render(next, focus = true) {
    stage = next;
    root.dataset.stage = stage;
    root.dataset.scenario = scenarioKey;
    for (const choice of choices.querySelectorAll('button')) {
      choice.setAttribute("aria-pressed", String(choice.dataset.scenarioChoice === scenarioKey));
    }
    root.dispatchEvent(new CustomEvent("demo-step", { bubbles: true, detail: { scenario: scenarioKey, stage, returns } }));
    content.hidden = stage === "off";
    if (progress) {
      progress.hidden = content.hidden;
      for (const [index, item] of Array.from(progress.children).entries()) {
        if (index === requestSteps[stage]) item.setAttribute("aria-current", "step");
        else item.removeAttribute("aria-current");
      }
    }
    actions.replaceChildren();
    tools.replaceChildren();
    if (content.hidden) {
      const open = button("Открыть пример", () => reset());
      tools.append(open);
      live.textContent = "Пример закрыт.";
      open.focus();
      return;
    }
    if (!["draft", "closed", "manager", "approved", "disputed"].includes(stage)) tools.append(button("Начать заново", () => reset()));
    tools.append(button("Закрыть пример", () => reset("off")));
    role.textContent = scenario.states[stage][0];
    if (scenarioKey === "elektro") {
      renderElectroActions();
    } else if (stage === "draft") {
      actions.append(button("Подать заявку", () => step("work", "Подать заявку",
        "Заявка №1 передана в энергослужбу. После замены светильников сообщите о выполнении."), "primary"));
    } else if (stage === "work" || stage === "retry") {
      actions.append(button("Выполнено", () => step("check", "Выполнено",
        returns ? "Служба повторно сдала работу. Мастер, проверьте оба светильника и примите работу." :
          "Служба сообщила о выполнении. Мастер, проверьте оба светильника и примите работу или верните её."), "primary"));
    } else if (stage === "check") {
      actions.append(button("Подтвердить", () => step("closed", "Подтвердить",
        "Мастер принял работу. Заявка №1 закрыта и сохранена в истории."), "primary"));
      if (!returns) actions.append(button("Вернуть работу", () => step("reason", "Вернуть работу",
        "Проверьте причину, которую получит энергослужба."), "secondary"));
    } else if (stage === "reason") {
      actions.append(returnForm());
    } else if (stage === "closed") {
      actions.append(button("Сводка руководителя", () => {
        message("handoff", "Теперь вы — руководитель участка");
        message("in", "В сводке на ПК видно, с какой попытки мастер принял работу и сколько раз её возвращали.");
        render("manager");
      }, "primary"), button("Начать заново", () => reset(), "secondary"));
    } else if (stage === "manager") {
      actions.append(button("Начать заново", () => reset(), "secondary"));
    }
    thread.scrollTop = thread.scrollHeight;
    if (focus) actions.querySelector("button")?.focus({ preventScroll: true });
  }

  function renderElectroActions() {
    if (stage === "draft") {
      actions.append(button("Отправить энергетику", () => step("review", "Отправить энергетику",
        "Запрос передан главному энергетику. Проверьте номера приборов и причину замены."), "primary"));
    } else if (stage === "review") {
      actions.append(
        button("Подтвердить замену", () => step("approved", "Подтвердить замену", "Замена подтверждена. В реестре у КРС-7 теперь числится ДЕМО-028."), "primary"),
        button("Оспорить", () => step("dispute", "Оспорить", "Проверьте причину оспаривания. Пока она не отправлена, запрос ждёт решения."), "secondary")
      );
    } else if (stage === "dispute") {
      actions.append(returnForm());
    } else {
      actions.append(button("Начать заново", () => reset(), "secondary"));
    }
  }

  function reset(next = "draft", focus = true) {
    returns = 0;
    thread.replaceChildren();
    message("in", scenario.prompt);
    message("in", scenario.subject + "\n\n" + scenario.owner + "\n" + scenario.meta);
    live.textContent = focus ? "Пример начат заново. Вы — " + scenario.states.draft[0] + "." : "";
    render(next, focus);
  }

  root.addEventListener("keydown", event => {
    if (event.key !== "Escape" || event.isComposing || stage === "off") return;
    event.preventDefault();
    if (stage === "reason" || stage === "dispute") cancelReturn();
    else reset("off");
  });
  reset("draft", false);
})();
