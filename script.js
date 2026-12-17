const catalog = new Map([
  ['金黃倭瓜・甜熟箱', 680],
  ['栗子倭瓜・單顆', 220],
  ['倭瓜濃湯・暖心組', 390],
  ['吉祥物倭瓜娃娃', 500],
  ['倭瓜企鵝娃娃', 2000],
  ['倭瓜造型鍋子', 780],
  ['倭瓜造型盆栽', 526],
  ['企鵝倭瓜杯墊', 500],
  ['火紅倭瓜杯墊', 888],
  ['倭瓜吉祥物杯墊', 999],
]);
const savedCart = (() => {
  try { return JSON.parse(window.localStorage.getItem('squashFarmCart') || '{}'); }
  catch { return {}; }
})();
const cart = new Map(Object.entries(savedCart && typeof savedCart === 'object' ? savedCart : {}).filter(([name, quantity]) => catalog.has(name) && Number.isInteger(quantity) && quantity > 0));
const count = document.querySelector('#cartCount');
const toast = document.querySelector('#toast');
const cartDialog = document.querySelector('#cartDialog');
const cartItems = document.querySelector('#cartItems');
const cartTotal = document.querySelector('#cartTotal');
const cartFeedback = document.querySelector('#cartFeedback');

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove('show'), 2400);
}

function renderCart() {
  const itemCount = [...cart.values()].reduce((sum, quantity) => sum + quantity, 0);
  let total = 0;
  count.textContent = itemCount;
  cartItems.replaceChildren();
  if (!cart.size) {
    const empty = document.createElement('p');
    empty.className = 'cart-empty';
    empty.textContent = '購物車還是空的，去農場挑幾顆倭瓜吧。';
    cartItems.append(empty);
  }
  cart.forEach((quantity, name) => {
    const price = catalog.get(name);
    total += price * quantity;
    const row = document.createElement('div');
    row.className = 'cart-line';
    const details = document.createElement('div');
    const title = document.createElement('strong');
    title.className = 'cart-line-title';
    title.textContent = name;
    const priceLine = document.createElement('small');
    priceLine.className = 'cart-line-price';
    priceLine.textContent = `NT$ ${price.toLocaleString('zh-TW')} × ${quantity}`;
    details.append(title, priceLine);
    const controls = document.createElement('div');
    controls.className = 'cart-line-controls';
    [['−', 'decrease', `減少${name}數量`], [String(quantity), 'quantity', `${name}數量`], ['＋', 'increase', `增加${name}數量`], ['移除', 'remove', `移除${name}`]].forEach(([label, action, ariaLabel]) => {
      const control = document.createElement('button');
      control.type = 'button';
      control.textContent = label;
      control.setAttribute('aria-label', ariaLabel);
      control.dataset.cartAction = action;
      control.dataset.product = name;
      if (action === 'quantity') control.disabled = true;
      if (action === 'remove') control.className = 'cart-remove';
      controls.append(control);
    });
    row.append(details, controls);
    cartItems.append(row);
  });
  cartTotal.textContent = `NT$ ${total.toLocaleString('zh-TW')}`;
  try { window.localStorage.setItem('squashFarmCart', JSON.stringify(Object.fromEntries(cart))); }
  catch { /* The cart still works for this visit when storage is unavailable. */ }
}

function addToCart(name) {
  if (!catalog.has(name)) return;
  cart.set(name, (cart.get(name) || 0) + 1);
  renderCart();
  showToast(`已將「${name}」加入購物車`);
}

renderCart();

const subscribeResult = new URLSearchParams(window.location.search).get('subscribe');
if (subscribeResult === 'success') {
  showToast('訂閱已送出，請查看信箱中的確認信（也可檢查垃圾郵件）。');
  window.history.replaceState({}, document.title, `${window.location.pathname}#newsletter`);
}

document.querySelectorAll('.add-button').forEach((button) => {
  button.addEventListener('click', () => {
    addToCart(button.dataset.product);
  });
});

function openCart() {
  cartFeedback.textContent = '商品可在此調整數量。此購物車目前為網站展示功能，尚未串接付款與配送。';
  if (!cartDialog.open) cartDialog.showModal();
}

document.querySelector('#cartButton').addEventListener('click', openCart);
document.querySelector('#harvestBasket').addEventListener('click', openCart);
document.querySelector('#closeCart').addEventListener('click', () => cartDialog.close());
cartDialog.addEventListener('click', (event) => {
  if (event.target === cartDialog) cartDialog.close();
});
cartItems.addEventListener('click', (event) => {
  const control = event.target.closest('[data-cart-action]');
  if (!control) return;
  const { cartAction, product } = control.dataset;
  const quantity = cart.get(product) || 0;
  if (cartAction === 'increase') cart.set(product, quantity + 1);
  if (cartAction === 'decrease' && quantity > 1) cart.set(product, quantity - 1);
  if (cartAction === 'decrease' && quantity === 1) cart.delete(product);
  if (cartAction === 'remove') cart.delete(product);
  renderCart();
});
document.querySelector('#cartCheckout').addEventListener('click', () => {
  cartFeedback.textContent = '購物車與商品小計已整理完成；網站尚未串接金流與配送，因此不會扣款或建立真實訂單。';
});

const farmScene = document.querySelector('#farmScene');
const farmWorld = document.querySelector('#farmWorld');
const farmStatus = document.querySelector('#farmStatus');
const harvestCount = document.querySelector('#harvestCount');
const harvestBasket = document.querySelector('#harvestBasket');
let farmZoom = 1;
let farmPanX = 0;
let farmPanY = 0;
let farmPanPointer = null;
let harvested = 0;

function updateFarmView() {
  const maxX = Math.max(0, farmScene.clientWidth * (farmZoom - 1) / 2);
  const maxY = Math.max(0, farmScene.clientHeight * (farmZoom - 1) / 2);
  farmPanX = Math.max(-maxX, Math.min(maxX, farmPanX));
  farmPanY = Math.max(-maxY, Math.min(maxY, farmPanY));
  farmWorld.style.transform = `translate3d(${farmPanX}px, ${farmPanY}px, 0) scale(${farmZoom})`;
  document.querySelector('#farmZoomValue').textContent = `${Math.round(farmZoom * 100)}%`;
}

function zoomFarm(amount) {
  farmZoom = Math.max(1, Math.min(1.65, Math.round((farmZoom + amount) * 100) / 100));
  updateFarmView();
}

document.querySelector('#farmZoomIn').addEventListener('click', () => zoomFarm(0.15));
document.querySelector('#farmZoomOut').addEventListener('click', () => zoomFarm(-0.15));
document.querySelector('#farmResetView').addEventListener('click', () => {
  farmZoom = 1;
  farmPanX = 0;
  farmPanY = 0;
  updateFarmView();
});
farmScene.addEventListener('pointerdown', (event) => {
  if (event.button !== 0 || event.target.closest('button, .farm-scene-controls')) return;
  farmPanPointer = { id: event.pointerId, x: event.clientX, y: event.clientY, panX: farmPanX, panY: farmPanY };
  farmScene.setPointerCapture(event.pointerId);
  farmScene.classList.add('is-panning');
});
farmScene.addEventListener('pointermove', (event) => {
  if (!farmPanPointer || event.pointerId !== farmPanPointer.id) return;
  farmPanX = farmPanPointer.panX + event.clientX - farmPanPointer.x;
  farmPanY = farmPanPointer.panY + event.clientY - farmPanPointer.y;
  updateFarmView();
});
function stopFarmPan(event) {
  if (!farmPanPointer || event.pointerId !== farmPanPointer.id) return;
  farmPanPointer = null;
  farmScene.classList.remove('is-panning');
}
farmScene.addEventListener('pointerup', stopFarmPan);
farmScene.addEventListener('pointercancel', stopFarmPan);
window.addEventListener('resize', updateFarmView);

function completeHarvest(fruit) {
  const name = fruit.dataset.product;
  if (!catalog.has(name)) return;
  harvested += 1;
  harvestCount.textContent = harvested;
  farmStatus.textContent = `已採收「${name}」，已加入購物車。拖曳其他倭瓜繼續採收。`;
  addToCart(name);
}

document.querySelectorAll('[data-harvest-fruit]').forEach((fruit) => {
  let drag = null;
  fruit.addEventListener('click', (event) => {
    if (fruit.dataset.justDragged === 'true') {
      fruit.dataset.justDragged = 'false';
      event.preventDefault();
      return;
    }
    completeHarvest(fruit);
  });
  fruit.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
    fruit.setPointerCapture(event.pointerId);
  });
  fruit.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.hypot(dx, dy) > 5) {
      drag.moved = true;
      fruit.classList.add('is-dragging');
    }
    if (drag.moved) {
      fruit.style.setProperty('--drag-x', `${dx / farmZoom}px`);
      fruit.style.setProperty('--drag-y', `${dy / farmZoom}px`);
      const basketRect = harvestBasket.getBoundingClientRect();
      const overBasket = event.clientX >= basketRect.left && event.clientX <= basketRect.right && event.clientY >= basketRect.top && event.clientY <= basketRect.bottom;
      harvestBasket.classList.toggle('is-target', overBasket);
    }
  });
  function finishFruitDrag(event) {
    if (!drag || event.pointerId !== drag.id) return;
    if (drag.moved) {
      const basketRect = harvestBasket.getBoundingClientRect();
      const droppedInBasket = event.clientX >= basketRect.left && event.clientX <= basketRect.right && event.clientY >= basketRect.top && event.clientY <= basketRect.bottom;
      fruit.dataset.justDragged = 'true';
      window.setTimeout(() => { fruit.dataset.justDragged = 'false'; }, 500);
      if (droppedInBasket) completeHarvest(fruit);
      else farmStatus.textContent = '還沒放進採收籃，再試一次；也可以點擊倭瓜直接採收。';
      fruit.style.setProperty('--drag-x', '0px');
      fruit.style.setProperty('--drag-y', '0px');
      fruit.classList.remove('is-dragging');
      harvestBasket.classList.remove('is-target');
    }
    drag = null;
  }
  fruit.addEventListener('pointerup', finishFruitDrag);
  fruit.addEventListener('pointercancel', finishFruitDrag);
});

document.querySelector('#traceForm').addEventListener('submit', (event) => {
  event.preventDefault();
  const input = document.querySelector('#traceInput');
  const result = document.querySelector('#traceResult');
  result.textContent = input.value.trim()
    ? `已找到批號 ${input.value.trim()}：本季倭瓜，採收於 2026 年 10 月，安心檢驗合格。`
    : '請先輸入箱上的批號。';
});

document.querySelectorAll('.recipe-tags button').forEach((button) => {
  button.addEventListener('click', () => {
    document.querySelectorAll('.recipe-tags button').forEach((item) => item.classList.remove('active'));
    button.classList.add('active');
    const visual = document.querySelector('#recipeVisual');
    const badge = document.querySelector('#recipeBadge');
    const recipe = button.dataset.recipe;
    visual.className = `recipe-image recipe-visual-${recipe}`;
    if (recipe === 'slow') {
      badge.innerHTML = '30<br /><small>MIN</small>';
    } else if (recipe === 'onepot') {
      badge.innerHTML = '1<br /><small>POT</small>';
    } else {
      badge.innerHTML = '15<br /><small>MIN</small>';
    }
  });
});

const growthMessages = {
  1: ['01　PLANT WITH CARE', '先把種子放進土地，等待第一個小小的希望。', '播種完成，慢慢來就好。'],
  2: ['02　LET IT SPROUT', '雨水和陽光一起來，嫩芽從土裡探出頭。', '發芽了，今天也長高一點點。'],
  3: ['03　GROW IN THE SUN', '葉片接住陽光，藤蔓沿著土地自在伸展。', '葉子變多了，香甜正在累積。'],
  4: ['04　READY TO HARVEST', '等到顏色與香氣都剛剛好，才是我們採收的時候。', '成熟了，準備把溫柔送到你手上。'],
};
document.querySelectorAll('.growth-step').forEach((step) => {
  step.addEventListener('click', () => {
    const stage = step.dataset.growthStep;
    const message = growthMessages[stage];
    document.querySelectorAll('.growth-step').forEach((item) => item.classList.toggle('active', item === step));
    document.querySelector('#growthNumber').textContent = message[0];
    document.querySelector('#growthTitle').textContent = message[2];
    document.querySelector('#growthDescription').textContent = message[1];
    const illustration = document.querySelector('#growthIllustration');
    illustration.className = `growth-illustration growth-stage-${stage}`;
  });
});

const recipeModal = document.querySelector('#recipeModal');
const cookSteps = [...document.querySelectorAll('.cook-step')];
let cookIndex = 0;
let cookSeconds = 0;
let cookClock;

function openRecipe() {
  recipeModal.classList.add('open');
  recipeModal.setAttribute('aria-hidden', 'false');
  cookIndex = 0;
  cookSeconds = 0;
  cookSteps.forEach((step, index) => step.classList.toggle('active', index === 0));
  window.clearInterval(cookClock);
  cookClock = window.setInterval(() => {
    cookSeconds += 1;
    document.querySelector('#cookTimer').textContent = `${String(Math.floor(cookSeconds / 60)).padStart(2, '0')}:${String(cookSeconds % 60).padStart(2, '0')}`;
  }, 1000);
}

document.querySelector('#startSoup').addEventListener('click', openRecipe);
document.querySelector('#closeRecipe').addEventListener('click', () => {
  recipeModal.classList.remove('open');
  recipeModal.setAttribute('aria-hidden', 'true');
  window.clearInterval(cookClock);
});
document.querySelector('#nextCookStep').addEventListener('click', () => {
  cookIndex += 1;
  if (cookIndex >= cookSteps.length) {
    showToast('濃湯完成！趁熱享用這碗金黃溫柔。');
    cookIndex = cookSteps.length - 1;
  }
  cookSteps.forEach((step, index) => step.classList.toggle('active', index === cookIndex));
});

document.querySelectorAll('.video-screen').forEach((screen) => {
  const button = screen.querySelector('.play-button');
  const progress = screen.querySelector('.video-progress span');
  const step = screen.querySelector('.video-step');
  const soupSteps = ['準備食材', '倭瓜切丁', '小火煮軟', '打成濃湯', '完成！開動'];
  const mascotSteps = ['嗨，我是小倭瓜！', '我喜歡陽光與土地', '綿密香甜，營養滿滿', '一起支持友善耕作', '下次見！'];
  let playing = false;
  let frame = 0;
  let timer;
  button.addEventListener('click', () => {
    playing = !playing;
    screen.classList.toggle('is-playing', playing);
    button.textContent = playing ? '❚❚' : '▶';
    if (!playing) return window.clearInterval(timer);
    const messages = screen.dataset.video === 'soup' ? soupSteps : mascotSteps;
    timer = window.setInterval(() => {
      frame += 1;
      const percent = Math.min(frame * 5, 100);
      progress.style.width = `${percent}%`;
      step.textContent = messages[Math.min(Math.floor(frame / 4), messages.length - 1)];
      if (frame >= 20) { window.clearInterval(timer); playing = false; screen.classList.remove('is-playing'); button.textContent = '↻'; }
    }, 450);
  });
});
