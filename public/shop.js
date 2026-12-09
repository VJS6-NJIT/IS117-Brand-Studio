"use strict";

(() => {
  const form = document.querySelector("#product-form");
  if (!form) return;

  const sizeError = document.querySelector("#size-error");
  const bagCount = document.querySelector("#bag-count");
  const bagStatus = document.querySelector("#bag-status");
  const bagItems = document.querySelector("#bag-items");
  const clearBag = document.querySelector("#clear-bag");
  const sizes = ["S", "M", "L", "XL"];
  const unitPrice = 28;
  const storageKey = "common-thread-demo-orders-v1";
  const bag = [];
  const money = (amount) => `$${amount.toFixed(2)}`;

  const quantityGroup = document.createElement("div");
  quantityGroup.className = "checkout-field";
  quantityGroup.innerHTML = `
    <label for="shirt-quantity">Quantity (1–10)</label>
    <input id="shirt-quantity" name="quantity" type="number"
      min="1" max="10" step="1" value="1" required
      aria-describedby="quantity-error" />
    <p id="quantity-error" class="field-error" role="alert" hidden>
      Enter a whole-number quantity from 1 to 10.
    </p>
  `;

  const submitButton = form.querySelector('button[type="submit"]');
  submitButton.before(quantityGroup);

  const quantityInput = quantityGroup.querySelector("#shirt-quantity");
  const quantityError = quantityGroup.querySelector("#quantity-error");

  const bagDetails = bagItems.parentElement;
  const bagTotal = document.createElement("p");

  bagTotal.id = "bag-total";
  bagTotal.className = "checkout-total";
  bagTotal.textContent = "Demo total: $0.00";
  bagItems.after(bagTotal);

  const checkoutPanel = document.createElement("section");
  checkoutPanel.className = "checkout-panel";
  checkoutPanel.setAttribute("aria-labelledby", "checkout-title");

  checkoutPanel.innerHTML = `
    <h3 id="checkout-title">Simulated checkout</h3>
    <p class="field-help">
      Use an invented name only. No payment, shipping,
      or real customer information is required or saved.
    </p>
    <form id="checkout-form" novalidate>
      <div class="checkout-field">
        <label for="demo-name">Fictional customer name</label>
        <input id="demo-name" name="demo-name" type="text"
          maxlength="60" autocomplete="off"
          placeholder="Example: Demo Customer" required
          aria-describedby="checkout-error" />
      </div>
      <p id="checkout-error" class="field-error" role="alert" hidden>
        Enter a fictional customer name and add at least one shirt.
      </p>
      <button id="place-demo-order" class="text-button"
        type="submit" disabled>
        Place demo order
      </button>
    </form>
    <p id="order-confirmation" role="status" aria-live="polite"></p>
    <h3 id="order-history-title" tabindex="-1">Order history (this browser)</h3>
    <p class="field-help">
      Completed demo orders stay in this browser after reload.
      Clearing site data removes them.
    </p>
    <ul id="order-history" class="checkout-history"></ul>
  `;

  bagDetails.append(checkoutPanel);

  const checkoutForm = checkoutPanel.querySelector("#checkout-form");
  const demoName = checkoutPanel.querySelector("#demo-name");
  const checkoutError = checkoutPanel.querySelector("#checkout-error");
  const submitOrder = checkoutPanel.querySelector("#place-demo-order");
  const confirmation = checkoutPanel.querySelector("#order-confirmation");
  const historyList = checkoutPanel.querySelector("#order-history");

  const totalQuantity = () => bag.length;
  const totalPrice = () => totalQuantity() * unitPrice;

  const loadOrders = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");

      return Array.isArray(saved)
        ? saved.filter(
            (order) =>
              order &&
              typeof order.reference === "string" &&
              Number.isSafeInteger(order.total) &&
              order.total >= 0 &&
              Array.isArray(order.items),
          )
        : [];
    } catch {
      return [];
    }
  };

  const renderHistory = () => {
    historyList.replaceChildren();

    const orders = loadOrders();

    if (!orders.length) {
      const empty = document.createElement("li");
      empty.textContent = "No demo orders yet.";
      historyList.append(empty);
      return;
    }

    orders
      .slice()
      .reverse()
      .forEach((order) => {
        const item = document.createElement("li");

        const summary = order.items
          .map((entry) => `${entry.size} × ${entry.quantity}`)
          .join(", ");

        item.textContent = `${order.reference} · ${money(order.total)} · ${summary}`;

        historyList.append(item);
      });
  };

  const adjustBag = (size, change) => {
    if (change < 0) {
      const index = bag.indexOf(size);
      if (index !== -1) bag.splice(index, 1);
    } else if (change > 0) {
      bag.push(size);
    }

    renderBag();
    bagStatus.textContent = `Updated size ${size}. Your demo bag now contains ${totalQuantity()} item${totalQuantity() === 1 ? "" : "s"}.`;
  };

  const renderBag = () => {
    const count = totalQuantity();

    bagCount.textContent = String(count);
    clearBag.disabled = count === 0;
    submitOrder.disabled = count === 0;

    bagItems.replaceChildren();

    sizes.forEach((size) => {
      const quantity = bag.filter((item) => item === size).length;
      if (!quantity) return;

      const item = document.createElement("li");
      item.className = "bag-item";

      const summary = document.createElement("span");
      summary.textContent = `White T-shirt · Size ${size} · Quantity ${quantity} · ${money(quantity * unitPrice)}`;
      item.append(summary);

      const controls = document.createElement("span");
      controls.className = "bag-item-controls";

      const decrease = document.createElement("button");
      decrease.type = "button";
      decrease.className = "bag-adjust";
      decrease.setAttribute("aria-label", `Remove one size ${size} shirt`);
      decrease.textContent = "−";
      decrease.addEventListener("click", () => adjustBag(size, -1));

      const increase = document.createElement("button");
      increase.type = "button";
      increase.className = "bag-adjust";
      increase.setAttribute("aria-label", `Add one size ${size} shirt`);
      increase.textContent = "+";
      increase.addEventListener("click", () => adjustBag(size, 1));

      controls.append(decrease, increase);
      item.append(controls);
      bagItems.append(item);
    });

    bagTotal.textContent = `Demo total: ${money(totalPrice())}`;
  };

  const resetSizeError = () => {
    sizeError.hidden = true;

    form.querySelectorAll('input[name="size"]').forEach((input) => {
      input.removeAttribute("aria-invalid");
    });
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const selected = form.querySelector('input[name="size"]:checked');

    if (!selected || !sizes.includes(selected.value)) {
      sizeError.hidden = false;

      form.querySelectorAll('input[name="size"]').forEach((input) => {
        input.setAttribute("aria-invalid", "true");
      });

      form.querySelector('input[name="size"]').focus();
      return;
    }

    resetSizeError();

    const quantity = Number(quantityInput.value);

    if (
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 10 ||
      !quantityInput.value.trim()
    ) {
      quantityError.hidden = false;
      quantityInput.setAttribute("aria-invalid", "true");
      quantityInput.focus();
      return;
    }

    quantityError.hidden = true;
    quantityInput.removeAttribute("aria-invalid");

    for (let index = 0; index < quantity; index += 1) {
      bag.push(selected.value);
    }

    renderBag();
    checkoutError.hidden = true;

    const itemWord = totalQuantity() === 1 ? "item" : "items";

    bagStatus.textContent = `Added ${quantity} white T-shirt${quantity === 1 ? "" : "s"} in size ${selected.value}. Your demo bag has ${totalQuantity()} ${itemWord}.`;
  });

  form.addEventListener("change", () => {
    resetSizeError();
    quantityError.hidden = true;
    quantityInput.removeAttribute("aria-invalid");
  });

  clearBag.addEventListener("click", () => {
    bag.length = 0;
    renderBag();

    bagStatus.textContent =
      "Your demo bag is empty. Choose a size to try it again.";

    form.querySelector('input[name="size"]:checked')?.focus();
  });

  checkoutForm.addEventListener("submit", (event) => {
    event.preventDefault();

    if (bag.length === 0 || !demoName.value.trim()) {
      checkoutError.textContent =
        "Enter a fictional customer name and add at least one shirt.";
      checkoutError.hidden = false;
      demoName.focus();
      return;
    }

    checkoutError.hidden = true;

    const reference = `CT-${crypto.randomUUID().toUpperCase()}`;

    const order = {
      reference,
      total: totalPrice(),
      items: sizes
        .map((size) => ({
          size,
          quantity: bag.filter((item) => item === size).length,
        }))
        .filter((item) => item.quantity > 0),
    };

    const orders = loadOrders();

    try {
      localStorage.setItem(storageKey, JSON.stringify([...orders, order]));
    } catch {
      checkoutError.textContent =
        "Browser storage is unavailable. The demo order was not saved. Enable storage and try again.";

      checkoutError.hidden = false;
      return;
    }

    confirmation.textContent = `Demo order ${reference} completed. Total: ${money(order.total)}. Find it in order history after reloading.`;

    bag.length = 0;
    demoName.value = "";

    renderBag();

    bagStatus.textContent = "Demo order completed. Your bag is empty.";

    renderHistory();
  });

  renderBag();
  renderHistory();
})();
