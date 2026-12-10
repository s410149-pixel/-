const cart = [];
const count = document.querySelector('#cartCount');
const toast = document.querySelector('#toast');

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove('show'), 2400);
}

const subscribeResult = new URLSearchParams(window.location.search).get('subscribe');
if (subscribeResult === 'success') {
  showToast('訂閱已送出，請查看信箱中的確認信（也可檢查垃圾郵件）。');
  window.history.replaceState({}, document.title, `${window.location.pathname}#newsletter`);
}

document.querySelectorAll('.add-button').forEach((button) => {
  button.addEventListener('click', () => {
    cart.push(button.dataset.product);
    count.textContent = cart.length;
    showToast(`已將「${button.dataset.product}」放入購物車`);
  });
});

document.querySelector('#cartButton').addEventListener('click', () => {
  showToast(cart.length ? `購物車目前有 ${cart.length} 件商品` : '購物車還是空的，去田裡逛逛吧');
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
    const bowl = document.querySelector('#recipeBowl');
    const badge = document.querySelector('#recipeBadge');
    const recipe = button.dataset.recipe;
    visual.className = `recipe-image recipe-visual-${recipe}`;
    if (recipe === 'slow') {
      bowl.innerHTML = '慢火<br /><strong>燉煮</strong>';
      badge.innerHTML = '30<br /><small>MIN</small>';
    } else if (recipe === 'onepot') {
      bowl.innerHTML = '一鍋<br /><strong>到底</strong>';
      badge.innerHTML = '1<br /><small>POT</small>';
    } else {
      bowl.innerHTML = '倭瓜<br /><strong>濃湯</strong>';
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
