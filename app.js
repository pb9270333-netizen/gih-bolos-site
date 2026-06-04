const WHATSAPP_NUMBER = "5511980802696";
const HANDOFF_MESSAGE = "Olá, vou te encaminhar para o atendimento personalizado da Gih Bolos.";

const products = {
  "brigadeiros-gourmet": {
    name: "Caixa Gourmet",
    price: 45,
    image: "assets-client/brigadeiros-gourmet.jpg",
  },
  "red-velvet": {
    name: "Fatia Red Velvet",
    price: 28,
    image: "assets-client/red-velvet.jpg",
  },
  "brigadeiros-artesanais": {
    name: "Brigadeiros Artesanais",
    price: 36,
    image: "assets-client/brigadeiros-artesanais.jpg",
  },
  "brigadeiro-belga": {
    name: "Brigadeiro Belga",
    price: 8.5,
    image: "assets-client/brigadeiro-belga.jpg",
  },
  "presente-amor": {
    name: "Caixa Amor Doce",
    price: 85,
    image: "assets-client/presente-amor.jpg",
  },
  "presente-macarons": {
    name: "Caixa de Macarons",
    price: 120,
    image: "assets-client/presente-macarons.jpg",
  },
  "presente-brigadeiros": {
    name: "Caixa Presente Brigadeiros",
    price: 75,
    image: "assets-client/presente-brigadeiros.jpg",
  },
};

const assistantAnswers = [
  {
    terms: ["hoje", "dispon", "pronta", "cardapio", "cardápio"],
    answer:
      "Hoje temos Caixa Gourmet, Red Velvet, Brigadeiros Artesanais e Brigadeiro Belga. Você pode adicionar direto na seção Pronta Entrega.",
  },
  {
    terms: ["horario", "horário", "hora", "aberto", "funciona"],
    answer:
      "A Gih atende de segunda a sexta, das 9h às 18h, e aos sábados, das 10h às 16h.",
  },
  {
    terms: ["entrega", "retirada", "taxa", "receber"],
    answer:
      "Você pode escolher retirada ou entrega em Guarulhos e região. O horário e a taxa são confirmados pelo WhatsApp.",
  },
  {
    terms: ["encomenda", "evento", "anivers", "bolo", "orçamento", "orcamento"],
    answer:
      "Para encomendas, conte a data, o tamanho e o sabor desejado. A Gih confirma as opções e prepara um orçamento pelo WhatsApp.",
  },
  {
    terms: ["pagamento", "pagar", "pix", "cartão", "cartao", "dinheiro"],
    answer:
      "Você pode pagar por Pix, cartão ou dinheiro. A forma escolhida é confirmada no atendimento.",
  },
  {
    terms: ["presente", "kit", "caixa", "presentear"],
    answer:
      "Temos caixas prontas e também montamos presentes personalizados. Conte para quem é e a Gih ajuda a escolher.",
  },
];

const cart = loadCart();
const cartBar = document.querySelector("#cartBar");
const cartCount = document.querySelector("#cartCount");
const cartTotal = document.querySelector("#cartTotal");
const sheetTotal = document.querySelector("#sheetTotal");
const cartItems = document.querySelector("#cartItems");
const cartDialog = document.querySelector("#cartDialog");
const assistantDialog = document.querySelector("#assistantDialog");
const checkoutButton = document.querySelector("#checkoutButton");
const chatMessages = document.querySelector("#chatMessages");
const chatInput = document.querySelector("#chatInput");
const toast = document.querySelector("#toast");
let toastTimer;

function formatMoney(value) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

function loadCart() {
  try {
    return JSON.parse(localStorage.getItem("gih-bolos-cart")) || {};
  } catch {
    return {};
  }
}

function saveCart() {
  localStorage.setItem("gih-bolos-cart", JSON.stringify(cart));
}

function getCartSummary() {
  return Object.entries(cart).reduce(
    (summary, [id, quantity]) => {
      if (!products[id] || quantity < 1) return summary;
      summary.count += quantity;
      summary.total += products[id].price * quantity;
      return summary;
    },
    { count: 0, total: 0 },
  );
}

function changeQuantity(id, amount) {
  const nextQuantity = (cart[id] || 0) + amount;

  if (nextQuantity <= 0) {
    delete cart[id];
  } else {
    cart[id] = nextQuantity;
  }

  saveCart();
  updateCart();
}

function buildCartItems() {
  const selectedItems = Object.entries(cart).filter(([id, quantity]) => products[id] && quantity > 0);

  if (!selectedItems.length) {
    cartItems.innerHTML = '<p class="sheet-note">Seu pedido está vazio.</p>';
    return;
  }

  cartItems.innerHTML = selectedItems
    .map(([id, quantity]) => {
      const product = products[id];
      return `
        <div class="cart-item">
          <img src="${product.image}" alt="" width="60" height="60" />
          <div class="cart-item-copy">
            <strong>${product.name}</strong>
            <span>${formatMoney(product.price * quantity)}</span>
          </div>
          <div class="quantity-control" aria-label="Quantidade de ${product.name}">
            <button type="button" data-cart-action="remove" data-product-id="${id}" aria-label="Remover uma unidade">−</button>
            <span>${quantity}</span>
            <button type="button" data-cart-action="add" data-product-id="${id}" aria-label="Adicionar uma unidade">+</button>
          </div>
        </div>
      `;
    })
    .join("");
}

function updateProductCounts() {
  document.querySelectorAll("[data-product-count]").forEach((counter) => {
    const quantity = cart[counter.dataset.productCount] || 0;
    counter.hidden = quantity === 0;
    counter.textContent = quantity;
  });
}

function updateCheckoutLink(summary) {
  const fulfillment = document.querySelector('input[name="fulfillment"]:checked').value;
  const lines = Object.entries(cart)
    .filter(([id, quantity]) => products[id] && quantity > 0)
    .map(([id, quantity]) => `• ${quantity}x ${products[id].name} — ${formatMoney(products[id].price * quantity)}`);

  const message = [
    "Olá! Quero fazer este pedido na Gih Bolos:",
    "",
    ...lines,
    "",
    `Total: ${formatMoney(summary.total)}`,
    `Recebimento: ${fulfillment}`,
    "",
    "Pode confirmar a disponibilidade?",
  ].join("\n");

  checkoutButton.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

function updateCart() {
  const summary = getCartSummary();
  const hasItems = summary.count > 0;

  cartBar.hidden = !hasItems;
  document.body.classList.toggle("has-cart", hasItems);
  cartCount.textContent = `${summary.count} ${summary.count === 1 ? "item" : "itens"}`;
  cartTotal.textContent = formatMoney(summary.total);
  sheetTotal.textContent = formatMoney(summary.total);
  checkoutButton.hidden = !hasItems;

  buildCartItems();
  updateProductCounts();
  updateCheckoutLink(summary);
}

function showToast(message) {
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add("is-visible");
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 1800);
}

function openSheet(dialog) {
  if (!dialog.open) dialog.showModal();
  document.body.classList.add("sheet-open");
}

function closeSheet(dialog) {
  if (dialog.open) dialog.close();
}

function normalizeQuestion(question) {
  return question.trim().toLocaleLowerCase("pt-BR");
}

function appendChatMessage(message, type, includeHandoff = false) {
  const bubble = document.createElement("div");
  bubble.className = `chat-message chat-message-${type}`;
  bubble.textContent = message;

  if (includeHandoff) {
    const handoff = document.createElement("a");
    handoff.className = "chat-handoff";
    handoff.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(HANDOFF_MESSAGE)}`;
    handoff.target = "_blank";
    handoff.rel = "noreferrer";
    handoff.textContent = "Continuar no WhatsApp";
    bubble.appendChild(handoff);
  }

  chatMessages.appendChild(bubble);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function answerQuestion(question) {
  const normalizedQuestion = normalizeQuestion(question);
  const match = assistantAnswers.find(({ terms }) =>
    terms.some((term) => normalizedQuestion.includes(term)),
  );

  appendChatMessage(question, "user");

  window.setTimeout(() => {
    if (match) {
      appendChatMessage(match.answer, "assistant");
    } else {
      appendChatMessage(HANDOFF_MESSAGE, "assistant", true);
    }
  }, 250);
}

document.querySelectorAll("[data-add-product]").forEach((button) => {
  button.addEventListener("click", () => {
    const id = button.dataset.addProduct;
    changeQuantity(id, 1);
    showToast(`${products[id].name} adicionado ao pedido`);
  });
});

document.querySelector("#openCart").addEventListener("click", () => openSheet(cartDialog));
document.querySelector("#closeCart").addEventListener("click", () => closeSheet(cartDialog));

document.querySelectorAll("[data-open-assistant]").forEach((button) => {
  button.addEventListener("click", () => openSheet(assistantDialog));
});

document.querySelector("#closeAssistant").addEventListener("click", () => closeSheet(assistantDialog));

[cartDialog, assistantDialog].forEach((dialog) => {
  dialog.addEventListener("close", () => document.body.classList.remove("sheet-open"));
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeSheet(dialog);
  });
});

cartItems.addEventListener("click", (event) => {
  const button = event.target.closest("[data-cart-action]");
  if (!button) return;
  changeQuantity(button.dataset.productId, button.dataset.cartAction === "add" ? 1 : -1);
});

document.querySelectorAll('input[name="fulfillment"]').forEach((input) => {
  input.addEventListener("change", () => updateCheckoutLink(getCartSummary()));
});

document.querySelectorAll("[data-question]").forEach((button) => {
  button.addEventListener("click", () => answerQuestion(button.dataset.question));
});

document.querySelector("#chatForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const question = chatInput.value.trim();
  if (!question) return;
  chatInput.value = "";
  answerQuestion(question);
});

updateCart();
