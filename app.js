import { CASINO_OFFERS } from "./data/offers.js";

(function () {
  const offers = Array.isArray(CASINO_OFFERS) ? CASINO_OFFERS : [];
  const activeOffers = offers.filter((offer) => !offer.placeholder);
  const offerGrid = document.querySelector("#offerGrid");
  const compareBody = document.querySelector("#compareBody");
  const limitForm = document.querySelector("#limitForm");
  const budgetInput = document.querySelector("#budget");
  const limitResult = document.querySelector("#limitResult");
  const ageDialog = document.querySelector("#ageDialog");
  const confirmAge = document.querySelector("#confirmAge");
  const leaveSite = document.querySelector("#leaveSite");
  const assistantToggle = document.querySelector("#assistantToggle");
  const assistantPanel = document.querySelector("#assistantPanel");
  const assistantClose = document.querySelector("#assistantClose");
  const assistantForm = document.querySelector("#assistantForm");
  const assistantInput = document.querySelector("#assistantInput");
  const assistantSubmit = assistantForm.querySelector("button[type='submit']");
  const assistantLog = document.querySelector("#assistantLog");
  const assistantStop = document.querySelector("#assistantStop");
  const assistantVoiceCode = "0a690dbeb3984a9f88cd39353880775f";
  let assistantVoice = null;
  let assistantHistory = [];

  const storage = {
    get(key) {
      try {
        return window.localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        window.localStorage.setItem(key, value);
      } catch {
        return false;
      }
      return true;
    },
  };

  const formatRating = (rating) => rating.toLocaleString("ru-RU", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

  const pickAssistantVoice = () => {
    if (!("speechSynthesis" in window)) {
      return null;
    }

    const voices = window.speechSynthesis.getVoices();
    assistantVoice =
      voices.find((voice) => voice.lang.toLowerCase().startsWith("ru")) ||
      voices.find((voice) => voice.lang.toLowerCase().startsWith("be")) ||
      voices[0] ||
      null;

    return assistantVoice;
  };

  const randomFrom = (items) => items[Math.floor(Math.random() * items.length)];

  const buildAssistantReply = (message) => {
    const text = message.toLowerCase();
    const intro = randomFrom([
      "ДАРОВА БОРОВЫ! Влетаем быстро, без воды.",
      "АМ-АМ-АМ-АМ, ща разложу по красоте.",
      "Так, бизнес пошёл, слушай сюда.",
      "Я в ахуе, вопрос нормальный, отвечаю.",
    ]);

    if (text.includes("stake") || text.includes("стейк")) {
      return `${intro} Stake уже стоит первым оффером, ссылка активна. Но, брат, без сказок про гарантированный занос: открыл, проверил правила, поставил лимит, и только потом двигаешься.`;
    }

    if (text.includes("бонус") || text.includes("вейджер")) {
      return `${intro} По бонусам главный прикол такой: смотри вейджер, срок, максимум ставки и список игр. Не прочитал условия — потом плаки-плаки, шо ты лысый.`;
    }

    if (text.includes("лимит") || text.includes("деньги") || text.includes("депозит")) {
      return `${intro} Лимит ставим до депозита, а не после того как мамка в шоке. Только свободные деньги, без кредитов, без аренды, без еды. Это база.`;
    }

    if (text.includes("голос") || text.includes("voice")) {
      return `${intro} Код голоса сохранён: ${assistantVoiceCode}. Сейчас говорю браузерным русским голосом, а настоящий клонированный подключим через TTS API, когда будет провайдер и ключ.`;
    }

    if (text.includes("привет") || text.includes("дарова") || text.includes("здарова")) {
      return "ДАРОВА БОРОВЫ! DADANETNET на связи. Пиши, что проверяем: Stake, бонусы, лимиты или новые слоты под казино.";
    }

    return `${intro} Я не нудный консультант, я быстрый помощник. По сайту могу подсказать про Stake, пустые карточки, реф-ссылки, лимиты и что добавить дальше. 18+, игра без контроля — плохой бизнес, сука.`;
  };

  const requestAssistantReply = async (message) => {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message,
        history: assistantHistory,
      }),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || !data.reply) {
      throw new Error(data.error || "AI request failed");
    }

    return data.reply;
  };

  const speakAssistantReply = (text) => {
    if (!("speechSynthesis" in window)) {
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "ru-RU";
    utterance.rate = 1.22;
    utterance.pitch = 1.08;
    utterance.volume = 1;
    utterance.voice = assistantVoice || pickAssistantVoice();
    window.speechSynthesis.speak(utterance);
  };

  const addAssistantMessage = (text, type) => {
    const message = document.createElement("div");
    message.className = `assistant-message assistant-message--${type}`;

    const label = document.createElement("strong");
    label.textContent = type === "bot" ? "DADA Стример" : "Ты";

    const content = document.createElement("p");
    content.textContent = text;

    message.append(label, content);
    assistantLog.append(message);
    assistantLog.scrollTop = assistantLog.scrollHeight;
  };

  const setAssistantOpen = (isOpen) => {
    assistantPanel.hidden = !isOpen;
    assistantToggle.setAttribute("aria-expanded", String(isOpen));

    if (isOpen) {
      pickAssistantVoice();
      assistantInput.focus();
    }
  };

  const renderOfferMeta = (offer) => {
    const metaItems = [
      ["Мин. депозит", offer.minDeposit],
      ["Выплаты", offer.payout],
      ["Вейджер", offer.wager],
    ].filter(([, value]) => value);

    if (metaItems.length === 0) {
      return "";
    }

    return `
      <dl class="offer-meta">
        ${metaItems
          .map(([label, value]) => {
            return `
              <div>
                <dt>${label}</dt>
                <dd>${value}</dd>
              </div>
            `;
          })
          .join("")}
      </dl>
    `;
  };

  const renderOfferBadges = (offer) => {
    if (!Array.isArray(offer.badges) || offer.badges.length === 0) {
      return "";
    }

    return `
      <div class="offer-pills" aria-label="Короткие признаки оффера">
        ${offer.badges.map((badge) => `<span>${badge}</span>`).join("")}
      </div>
    `;
  };

  const renderActiveOffer = (offer) => {
    return `
      <article class="offer-card offer-card--featured">
        <div class="offer-card__media">
          <img src="${offer.image}" alt="${offer.alt}" loading="lazy" />
        </div>
        <div class="offer-card__body">
          <div class="offer-card__topline">
            <span class="offer-card__tag">${offer.tag}</span>
            <strong>${formatRating(offer.rating)}</strong>
          </div>
          <h3>${offer.name}</h3>
          <p>${offer.bonus}</p>
          ${renderOfferBadges(offer)}
          ${renderOfferMeta(offer)}
          <a
            class="button button--offer"
            href="${offer.refUrl}"
            target="_blank"
            rel="sponsored nofollow noopener"
          >
            Перейти на Stake
          </a>
          <small>18+. Проверьте правила, лицензию и ограничения региона.</small>
        </div>
      </article>
    `;
  };

  const renderPlaceholderOffer = (offer) => {
    return `
      <article class="offer-card offer-card--placeholder">
        <div class="offer-card__empty-media" aria-hidden="true">
          <span>+</span>
        </div>
        <div class="offer-card__body">
          <div class="offer-card__topline">
            <span class="offer-card__tag">${offer.tag}</span>
            <strong>пусто</strong>
          </div>
          <h3>${offer.name}</h3>
          <p>${offer.bonus}</p>
          <button class="button button--disabled" type="button" disabled>
            Ждёт материалы
          </button>
          <small>Нужны баннер, краткое описание, условия и реф-ссылка.</small>
        </div>
      </article>
    `;
  };

  const renderOffers = () => {
    offerGrid.innerHTML = offers
      .map((offer) => {
        return offer.placeholder
          ? renderPlaceholderOffer(offer)
          : renderActiveOffer(offer);
      })
      .join("");
  };

  const renderTable = () => {
    compareBody.innerHTML = activeOffers
      .map((offer) => {
        return `
          <tr>
            <th scope="row">${offer.name}</th>
            <td>${formatRating(offer.rating)}</td>
            <td>${offer.bonus}</td>
            <td>${offer.minDeposit || "на сайте"}</td>
            <td>${offer.payout || "на сайте"}</td>
            <td>${offer.limits}</td>
          </tr>
        `;
      })
      .join("");
  };

  limitForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const budget = Number(budgetInput.value);

    if (!Number.isFinite(budget) || budget <= 0) {
      limitResult.textContent = "Введите положительную сумму бюджета.";
      return;
    }

    const softLimit = Math.round(budget * 0.05);
    const sessionLimit = Math.max(100, Math.round(softLimit / 4));

    limitResult.textContent =
      `Осторожный месячный лимит: ${softLimit.toLocaleString("ru-RU")} ₽. ` +
      `Лимит на одну сессию: ${sessionLimit.toLocaleString("ru-RU")} ₽.`;
  });

  const showAgeDialog = () => {
    if (storage.get("dadanetnetAgeOk") === "true") {
      return;
    }

    if (typeof ageDialog.showModal === "function") {
      ageDialog.showModal();
    } else {
      ageDialog.setAttribute("open", "");
    }
  };

  confirmAge.addEventListener("click", () => {
    storage.set("dadanetnetAgeOk", "true");
    ageDialog.close();
  });

  leaveSite.addEventListener("click", () => {
    window.location.href = "about:blank";
  });

  if ("speechSynthesis" in window) {
    pickAssistantVoice();
    window.speechSynthesis.addEventListener("voiceschanged", pickAssistantVoice);
  }

  assistantToggle.addEventListener("click", () => {
    setAssistantOpen(assistantPanel.hidden);
  });

  assistantClose.addEventListener("click", () => {
    setAssistantOpen(false);
  });

  assistantStop.addEventListener("click", () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  });

  assistantForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const message = assistantInput.value.trim();

    if (!message) {
      return;
    }

    addAssistantMessage(message, "user");
    assistantHistory.push({ role: "user", content: message });
    assistantInput.value = "";
    assistantSubmit.disabled = true;
    assistantSubmit.textContent = "Думаю";

    try {
      const reply = await requestAssistantReply(message);
      assistantHistory.push({ role: "assistant", content: reply });
      assistantHistory = assistantHistory.slice(-10);
      addAssistantMessage(reply, "bot");
      speakAssistantReply(reply);
    } catch (error) {
      const reply = buildAssistantReply(message);
      assistantHistory.push({ role: "assistant", content: reply });
      assistantHistory = assistantHistory.slice(-10);
      addAssistantMessage(reply, "bot");
      speakAssistantReply(reply);
    } finally {
      assistantSubmit.disabled = false;
      assistantSubmit.textContent = "Сказать";
      assistantInput.focus();
    }
  });

  renderOffers();
  renderTable();
  showAgeDialog();
})();
