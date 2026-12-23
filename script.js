"use strict";

/* =========================================================
   1. 데이터 (나중에 데이터베이스 표로 옮길 부분)
   ========================================================= */

// 상품
const PRODUCTS = [
  { id: 1, name: "더블초코 청크 쿠키", category: "초코맛", price: 3800, stock: 30, image: "img/product-1.jpg", description: "초콜릿 반죽에 다크와 밀크 초콜릿 조각을 큼직하게 올렸어요. 초코를 제일 좋아한다면 이 쿠키부터 드셔 보세요." },
  { id: 2, name: "클래식 초코칩 쿠키", category: "초코맛", price: 3200, stock: 40, image: "img/product-2.jpg", description: "노릇하게 구운 버터 반죽에 다크 초코칩을 가득 박았어요. 가장자리는 바삭하고 가운데는 촉촉해요." },
  { id: 3, name: "초코 딥 아몬드 쿠키", category: "초코맛", price: 4200, stock: 24, image: "img/product-3.jpg", description: "버터 쿠키 절반을 다크 초콜릿에 담갔다가 구운 아몬드 조각을 뿌렸어요. 한 개로 두 가지 맛을 즐길 수 있어요." },
  { id: 4, name: "말차 화이트초코 쿠키", category: "말차맛", price: 3900, stock: 28, image: "img/product-4.jpg", description: "쌉싸름한 말차 반죽에 화이트 초콜릿 조각을 올렸어요. 말차가 처음인 분도 편하게 드실 수 있어요." },
  { id: 5, name: "말차 크림 샌드", category: "말차맛", price: 4800, stock: 18, image: "img/product-5.jpg", description: "얇게 구운 말차 쿠키 두 장 사이에 우유 크림을 넣었어요. 차갑게 두었다가 드시면 크림이 더 쫀쫀해요." },
  { id: 6, name: "말차 크랙 쿠키", category: "말차맛", price: 3600, stock: 5, image: "img/product-6.jpg", description: "슈거파우더를 듬뿍 입혀 구우면 갈라진 틈으로 말차색이 드러나요. 속은 브라우니처럼 촉촉해요." },
  { id: 7, name: "바닐라 사브레", category: "바닐라맛", price: 2900, stock: 50, image: "img/product-7.jpg", description: "바닐라빈을 넣은 버터 반죽 가장자리에 설탕을 굴려 구웠어요. 사각사각 씹히고 커피와 잘 어울려요." },
  { id: 8, name: "바닐라 마카다미아 쿠키", category: "바닐라맛", price: 4300, stock: 22, image: "img/product-8.jpg", description: "바닐라 향이 나는 도톰한 반죽에 통마카다미아와 화이트 초콜릿을 올렸어요. 고소하고 부드러워요." }
];

// 상품 분류
const CATEGORIES = [
  { name: "초코맛", color: "#6A4637" },
  { name: "말차맛", color: "#A9B47A" },
  { name: "바닐라맛", color: "#F4DC9C" }
];

// 회원 등급: minSpent = 필요한 누적 결제 금액(원), rate = 적립률(%)
const GRADES = [
  { id: 1, name: "한 입", minSpent: 0, rate: 1 },
  { id: 2, name: "한 개", minSpent: 50000, rate: 3 },
  { id: 3, name: "한 봉지", minSpent: 150000, rate: 5 },
  { id: 4, name: "한 상자", minSpent: 300000, rate: 7 }
];

const JOIN_POINT = 3000;      // 가입 축하 포인트
const SLIDE_SECONDS = 6;      // 슬라이드가 바뀌는 시간(초)

/* =========================================================
   2. 저장소
   지금은 브라우저(localStorage)에 저장합니다.
   데이터베이스를 연결할 때는 이 부분의 함수만 바꾸면 됩니다.
   ========================================================= */
const memory = {};            // 브라우저 저장이 막혀 있을 때 대신 쓰는 공간

function load(key, fallback) {
  try {
    const text = localStorage.getItem("kukiku." + key);
    if (text !== null) return JSON.parse(text);
  } catch (e) { /* 저장이 막힌 환경 */ }
  return key in memory ? memory[key] : fallback;
}
function save(key, value) {
  memory[key] = value;
  try { localStorage.setItem("kukiku." + key, JSON.stringify(value)); } catch (e) { /* memory에 보관 */ }
}

const db = {
  // 회원 { id, name, email, salt, passwordHash, points, totalSpent, pointHistory, joinedAt }
  users: () => load("users", []),
  currentUser() {
    const id = load("session", null);
    return db.users().find(u => u.id === id) || null;
  },
  saveUser(user) {
    const users = db.users();
    const i = users.findIndex(u => u.id === user.id);
    if (i < 0) users.push(user); else users[i] = user;
    save("users", users);
  },
  setSession: id => save("session", id),

  // 상품: 팔린 수량을 빼서 남은 재고를 계산
  products() {
    const sold = load("sold", {});
    return PRODUCTS.map(p => ({ ...p, stock: Math.max(0, p.stock - (sold[p.id] || 0)) }));
  },
  product: id => db.products().find(p => p.id === Number(id)),
  addSold(items) {
    const sold = load("sold", {});
    items.forEach(i => { sold[i.productId] = (sold[i.productId] || 0) + i.qty; });
    save("sold", sold);
  },

  // 장바구니 [{ productId, qty }] : 회원마다 따로, 로그인 전에는 guest
  cartKey: () => "cart." + (load("session", null) || "guest"),
  cart: () => load(db.cartKey(), []).filter(i => PRODUCTS.some(p => p.id === i.productId)),
  saveCart: cart => save(db.cartKey(), cart),

  // 주문 { id, userId, createdAt, items, goodsTotal, usedPoint, paid, earnedPoint, gradeName, receiver, phone, address }
  orders: () => load("orders", []),
  addOrder(order) { save("orders", [order, ...db.orders()]); }
};

/* =========================================================
   3. 공통 도구
   ========================================================= */
const $ = sel => document.querySelector(sel);
const won = n => n.toLocaleString("ko-KR") + "원";
const pt = n => n.toLocaleString("ko-KR") + "P";
const dateText = iso => new Date(iso).toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric" });

// 사용자가 쓴 글자가 화면 코드로 실행되지 않게 바꿔 줌
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const gradeOf = spent => GRADES.filter(g => spent >= g.minSpent).pop();
const earnPoint = (paid, grade) => Math.floor(paid * grade.rate / 100);
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// 비밀번호는 원래 글자 대신 되돌릴 수 없는 값으로 바꿔 저장
async function hashPassword(password, salt) {
  const text = salt + ":" + password;
  if (window.crypto && crypto.subtle) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
  }
  let h = 5381;               // 암호 기능이 없는 옛 환경용
  for (const c of text) h = (Math.imul(h, 33) ^ c.codePointAt(0)) >>> 0;
  return "simple-" + h.toString(16);
}

let toastTimer;
function toast(html) {
  const el = $("#toast");
  el.innerHTML = html;
  el.classList.add("is-on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("is-on"), 3500);
}

// 등급 쿠키 그림: 초코칩 수가 적립률(1, 3, 5, 7)과 같음
function gradeCookie(grade) {
  const spots = {
    1: [[50, 50]],
    3: [[50, 28], [31, 62], [69, 62]],
    5: [[50, 50], [30, 32], [70, 32], [30, 68], [70, 68]],
    7: [[50, 50], [50, 21], [75, 36], [75, 65], [50, 79], [25, 65], [25, 36]]
  }[grade.rate] || [];
  const chips = spots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7.5" fill="#3B2119"/>`).join("");
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="#D99F56" d="M50 3c9 0 14 4 21 8s13 7 17 15 9 15 9 24-4 16-8 23-8 13-16 17-15 7-24 7-16-3-23-7-13-9-17-16-6-15-6-24 3-16 7-23 9-13 17-17S41 3 50 3z"/>${chips}</svg>`;
}

function stepper(qty, max, label) {
  return `<div class="stepper" role="group" aria-label="${esc(label)} 수량">
    <button type="button" data-step="-1" aria-label="하나 빼기" ${qty <= 1 ? "disabled" : ""}>−</button>
    <output>${qty}</output>
    <button type="button" data-step="1" aria-label="하나 더하기" ${qty >= max ? "disabled" : ""}>+</button>
  </div>`;
}

/* =========================================================
   4. 화면 이동 (주소의 # 뒷부분으로 화면을 고름)
   ========================================================= */
const VIEWS = ["Hero", "Shop", "Grade", "Product", "Cart", "Checkout", "Done", "Login", "Join", "Mypage"];
let afterLogin = null;        // 로그인한 뒤 돌아갈 화면

function show(names, title) {
  VIEWS.forEach(v => { $("#view" + v).hidden = !names.includes(v); });
  document.title = title ? title + " | 쿠키쿠" : "쿠키쿠";
}
function go(hash) {
  if (location.hash === hash) route(); else location.hash = hash;
}
function currentPage() {
  const [path, query] = location.hash.replace(/^#\/?/, "").split("?");
  const [page, id] = path.split("/");
  return { page: page || "home", id, query: new URLSearchParams(query || "") };
}

function route(event) {
  const { page, id, query } = currentPage();
  const user = db.currentUser();

  if (page === "home") {
    filter.cat = ""; filter.q = "";
    show(["Hero", "Shop", "Grade"]);
    renderShop(); renderGrades();
  } else if (page === "shop") {
    filter.cat = CATEGORIES.some(c => c.name === query.get("cat")) ? query.get("cat") : "";
    filter.q = query.get("q") || "";
    show(["Shop"], "쿠키");
    renderShop();
  } else if (page === "grade") {
    show(["Grade"], "등급 혜택");
    renderGrades();
  } else if (page === "product" && db.product(id)) {
    show(["Product"], db.product(id).name);
    detailQty = 1;
    renderProduct(id);
  } else if (page === "cart") {
    show(["Cart"], "장바구니");
    renderCart();
  } else if (page === "checkout") {
    if (!db.cart().length) return go("#/cart");
    if (!user) { afterLogin = "#/checkout"; toast("로그인하면 바로 결제로 이어져요."); return go("#/login"); }
    show(["Checkout"], "체험 결제");
    openCheckout(user);
  } else if (page === "done") {
    const order = db.orders().find(o => o.id === id && user && o.userId === user.id);
    if (!order) return go("#/mypage");
    show(["Done"], "주문 완료");
    renderDone(order);
  } else if (page === "login" || page === "join") {
    if (user) return go("#/mypage");
    show([page === "login" ? "Login" : "Join"], page === "login" ? "로그인" : "회원가입");
    resetForm(page === "login" ? "#loginForm" : "#joinForm");
  } else if (page === "mypage") {
    if (!user) return go("#/login");
    show(["Mypage"], "마이페이지");
    renderMypage(user);
  } else {
    return go("#/");
  }

  renderHeader(page);
  startSlides(page === "home");
  if (event) {                // 화면이 바뀌면 맨 위에서 시작
    window.scrollTo(0, 0);
    $("#main").focus({ preventScroll: true });
  }
}

function renderHeader(page = currentPage().page) {
  const user = db.currentUser();
  $("#navLogin").hidden = !!user;
  $("#navMypage").hidden = !user;
  $("#cartCount").textContent = db.cart().reduce((sum, i) => sum + i.qty, 0);
  const active = { product: "shop", join: "login", checkout: "cart" }[page] || page;
  document.querySelectorAll("[data-nav]").forEach(a => {
    if (a.dataset.nav === active) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
}

/* =========================================================
   5. 첫 화면 슬라이드
   ========================================================= */
const slides = [...document.querySelectorAll(".slide")];
let slideNow = 0, slideTimer = null, slidePaused = false;

$("#slideDots").innerHTML = slides.map((_, i) => `<button type="button" data-slide="${i}" aria-label="${i + 1}번째 사진 보기"></button>`).join("");

function showSlide(i) {
  slideNow = (i + slides.length) % slides.length;
  slides.forEach((s, n) => {
    s.classList.toggle("is-on", n === slideNow);
    s.setAttribute("aria-hidden", n !== slideNow);
  });
  document.querySelectorAll("[data-slide]").forEach((b, n) => b.setAttribute("aria-current", n === slideNow));
}
function startSlides(on) {
  clearInterval(slideTimer);
  if (on && !slidePaused) slideTimer = setInterval(() => showSlide(slideNow + 1), SLIDE_SECONDS * 1000);
}
$("#slideDots").addEventListener("click", e => {
  const b = e.target.closest("[data-slide]");
  if (b) { showSlide(Number(b.dataset.slide)); startSlides(true); }
});
$("#slidePause").addEventListener("click", e => {
  slidePaused = !slidePaused;
  e.target.textContent = slidePaused ? "재생" : "멈춤";
  startSlides(true);
});
showSlide(0);

/* =========================================================
   6. 상품 목록 · 검색 · 분류 필터
   ========================================================= */
const filter = { cat: "", q: "" };

function renderShop() {
  const all = db.products();
  $("#searchInput").value = filter.q;
  $("#filters").innerHTML = [{ name: "" }, ...CATEGORIES].map(c =>
    `<button type="button" data-cat="${c.name}" style="--dot:${c.color || "transparent"}" aria-pressed="${filter.cat === c.name}">${c.name || "전체"}</button>`).join("");
  renderGrid(all);
}
function renderGrid(all = db.products()) {
  const words = filter.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const list = all.filter(p => {
    const text = (p.name + " " + p.category + " " + p.description).toLowerCase();
    return (!filter.cat || p.category === filter.cat) && words.every(w => text.includes(w));
  });
  $("#resultCount").textContent = `${list.length}개`;
  $("#productGrid").innerHTML = list.map(p => `
    <li class="product">
      <a class="product-link" href="#/product/${p.id}">
        <img src="${p.image}" alt="" width="900" height="900">
        <h3>${esc(p.name)}</h3>
      </a>
      ${p.stock > 0 && p.stock <= 5 ? `<p class="low">${p.stock}개 남았어요</p>` : ""}
      <div class="product-foot">
        <span class="price">${won(p.price)}</span>
        <button type="button" class="btn" data-add="${p.id}" aria-label="${esc(p.name)} 담기" ${p.stock ? "" : "disabled"}>${p.stock ? "담기" : "품절"}</button>
      </div>
    </li>`).join("") || `
    <li class="empty"><p>조건에 맞는 쿠키가 없어요. 다른 단어로 찾아보거나 전체 쿠키를 살펴보세요.</p>
      <button type="button" class="btn" data-reset>전체 쿠키 보기</button></li>`;
}
function applyFilter() {      // 고른 조건을 주소에도 남겨 새로고침해도 유지
  if (currentPage().page !== "shop") return;
  const q = new URLSearchParams();
  if (filter.cat) q.set("cat", filter.cat);
  if (filter.q) q.set("q", filter.q);
  history.replaceState(null, "", "#/shop" + (q.toString() ? "?" + q : ""));
}
$("#filters").addEventListener("click", e => {
  const b = e.target.closest("[data-cat]");
  if (!b) return;
  filter.cat = b.dataset.cat;
  document.querySelectorAll("[data-cat]").forEach(x => x.setAttribute("aria-pressed", x === b));
  applyFilter(); renderGrid();
});
$("#searchInput").addEventListener("input", e => { filter.q = e.target.value; applyFilter(); renderGrid(); });
$("#searchForm").addEventListener("submit", e => e.preventDefault());
$("#productGrid").addEventListener("click", e => {
  const add = e.target.closest("[data-add]");
  if (add) addToCart(Number(add.dataset.add), 1);
  if (e.target.closest("[data-reset]")) { filter.cat = ""; filter.q = ""; applyFilter(); renderShop(); $("#searchInput").focus(); }
});

/* =========================================================
   7. 상품 상세
   ========================================================= */
let detailQty = 1;

function renderProduct(id) {
  const p = db.product(id);
  const user = db.currentUser();
  const grade = gradeOf(user ? user.totalSpent : 0);
  $("#viewProduct").innerHTML = `
    <img src="${p.image}" alt="${esc(p.name)}" width="900" height="900">
    <div class="detail-info">
      <a class="back" href="#/shop?cat=${encodeURIComponent(p.category)}">${p.category} 모두 보기</a>
      <h1>${esc(p.name)}</h1>
      <p class="price">${won(p.price)}</p>
      <p class="desc">${esc(p.description)}</p>
      <dl class="facts">
        <dt>적립</dt><dd>${pt(earnPoint(p.price * detailQty, grade))} (${grade.name} 등급 ${grade.rate}%)</dd>
        <dt>재고</dt><dd>${p.stock ? p.stock + "개" : "품절"}</dd>
        <dt>합계</dt><dd>${won(p.price * detailQty)}</dd>
      </dl>
      <div class="buy-row">
        ${stepper(detailQty, p.stock, p.name)}
        <button type="button" class="btn" data-buy="${p.id}" ${p.stock ? "" : "disabled"}>${p.stock ? "장바구니에 담기" : "품절"}</button>
      </div>
    </div>`;
}
$("#viewProduct").addEventListener("click", e => {
  const step = e.target.closest("[data-step]");
  const buy = e.target.closest("[data-buy]");
  if (step) {
    detailQty += Number(step.dataset.step);
    renderProduct(currentPage().id);
    refocus($("#viewProduct"), step.dataset.step);
  }
  if (buy) addToCart(Number(buy.dataset.buy), detailQty);
});
// 화면을 다시 그린 뒤에도 키보드 위치를 유지
function refocus(box, step) {
  const b = box && (box.querySelector(`[data-step="${step}"]:not(:disabled)`) || box.querySelector("[data-step]:not(:disabled)"));
  if (b) b.focus();
}

/* =========================================================
   8. 장바구니
   ========================================================= */
function addToCart(productId, qty) {
  const p = db.product(productId);
  const cart = db.cart();
  const item = cart.find(i => i.productId === productId);
  const have = item ? item.qty : 0;
  if (have + qty > p.stock) {
    toast(have ? `재고가 ${p.stock}개라 더 담을 수 없어요. 이미 ${have}개 담았어요.` : `재고가 ${p.stock}개예요.`);
    return;
  }
  if (item) item.qty += qty; else cart.push({ productId, qty });
  db.saveCart(cart);
  renderHeader();
  toast(`${esc(p.name)} ${qty}개를 담았어요. <a href="#/cart">장바구니 보기</a>`);
}
// 장바구니에 상품 정보를 붙이고 합계를 계산
function cartDetail() {
  const items = db.cart().map(i => {
    const p = db.product(i.productId);
    return { ...i, product: p, lineTotal: p.price * i.qty, short: i.qty > p.stock };
  });
  return { items, total: items.reduce((s, i) => s + i.lineTotal, 0), blocked: items.some(i => i.short) };
}
function renderCart() {
  const { items, total, blocked } = cartDetail();
  const user = db.currentUser();
  const grade = gradeOf(user ? user.totalSpent : 0);
  renderHeader();
  if (!items.length) {
    $("#cartBody").innerHTML = `<div class="empty"><p>아직 담은 쿠키가 없어요.</p><a class="btn" href="#/shop">쿠키 고르기</a></div>`;
    return;
  }
  $("#cartBody").innerHTML = `
    <div class="split">
      <ul>${items.map(i => `
        <li class="cart-item" data-id="${i.productId}">
          <img src="${i.product.image}" alt="" width="900" height="900">
          <h2><a href="#/product/${i.productId}">${esc(i.product.name)}</a></h2>
          <span class="line-total">${won(i.lineTotal)}</span>
          <div class="controls">
            ${stepper(i.qty, i.product.stock, i.product.name)}
            <button type="button" class="text-btn" data-remove aria-label="${esc(i.product.name)} 삭제">삭제</button>
          </div>
          ${i.short ? `<p class="error" style="grid-column:1/-1">${i.product.stock ? `재고가 ${i.product.stock}개 남았어요. 수량을 줄여 주세요.` : "품절된 쿠키예요. 삭제해 주세요."}</p>` : ""}
        </li>`).join("")}</ul>
      <div class="summary">
        <h2>합계</h2>
        <dl>
          <div class="sum-row"><dt>쿠키 수</dt><dd>${items.reduce((s, i) => s + i.qty, 0)}개</dd></div>
          <div class="sum-row"><dt>쌓일 포인트 (${grade.rate}%)</dt><dd>${pt(earnPoint(total, grade))}</dd></div>
          <div class="sum-row sum-total"><dt>상품 금액</dt><dd id="cartTotal">${won(total)}</dd></div>
        </dl>
        <button type="button" class="btn btn-wide" data-checkout ${blocked ? "disabled" : ""}>체험 결제로 가기</button>
      </div>
    </div>`;
}
$("#cartBody").addEventListener("click", e => {
  if (e.target.closest("[data-checkout]")) return go("#/checkout");
  const row = e.target.closest("[data-id]");
  const step = e.target.closest("[data-step]");
  if (!row || !(step || e.target.closest("[data-remove]"))) return;
  const id = Number(row.dataset.id);
  let cart = db.cart();
  if (step) {
    const item = cart.find(i => i.productId === id);
    if (item) item.qty = Math.max(1, item.qty + Number(step.dataset.step));
  } else {
    cart = cart.filter(i => i.productId !== id);
  }
  db.saveCart(cart);
  renderCart();
  if (step) refocus($(`#cartBody [data-id="${id}"]`), step.dataset.step);
  else $("#main").focus({ preventScroll: true });
});

/* =========================================================
   9. 체험 결제 (실제 결제 없이 주문 내역만 남김)
   ========================================================= */
const checkoutForm = $("#checkoutForm");

function openCheckout(user) {
  resetForm("#checkoutForm");
  checkoutForm.receiver.value = user.name;
  renderSummary();
}
function usablePoint() {
  return Math.min(db.currentUser().points, cartDetail().total);
}
function renderSummary() {
  const user = db.currentUser();
  const { items, total, blocked } = cartDetail();
  const grade = gradeOf(user.totalSpent);
  const used = Math.min(Number(checkoutForm.point.value) || 0, usablePoint());
  const paid = total - used;
  $("#pointHint").textContent = `보유 ${pt(user.points)}, 이번 주문에 ${pt(usablePoint())}까지 쓸 수 있어요.`;
  $("#checkoutSummary").innerHTML = `
    <h2>주문할 쿠키</h2>
    <dl>
      ${items.map(i => `<div class="sum-row"><dt>${esc(i.product.name)} ${i.qty}개</dt><dd>${won(i.lineTotal)}</dd></div>`).join("")}
      <div class="sum-row"><dt>포인트 사용</dt><dd>${used ? "-" : ""}${pt(used)}</dd></div>
      <div class="sum-row sum-total"><dt>결제 금액</dt><dd id="payTotal">${won(paid)}</dd></div>
    </dl>
    <p class="hint">결제하면 ${pt(earnPoint(paid, grade))}가 쌓여요 (${grade.name} 등급 ${grade.rate}%).</p>
    ${blocked ? `<p class="error">재고가 모자란 쿠키가 있어요. <a href="#/cart">장바구니에서 수량을 줄여 주세요.</a></p>` : ""}
    <button class="btn btn-wide" ${blocked ? "disabled" : ""}>체험 결제하기</button>`;
}
checkoutForm.point.addEventListener("input", e => {
  const n = Number(e.target.value.replace(/\D/g, "")) || 0;
  e.target.value = Math.min(n, usablePoint());
  renderSummary();
});
$("#pointAll").addEventListener("click", () => { checkoutForm.point.value = usablePoint(); renderSummary(); });
checkoutForm.phone.addEventListener("input", e => {
  const n = e.target.value.replace(/\D/g, "").slice(0, 11);
  e.target.value = n.length < 4 ? n : n.length < 8 ? `${n.slice(0, 3)}-${n.slice(3)}` : `${n.slice(0, 3)}-${n.slice(3, -4)}-${n.slice(-4)}`;
});
checkoutForm.addEventListener("submit", e => {
  e.preventDefault();
  const f = checkoutForm;
  const ok = check(f, {
    receiver: f.receiver.value.trim() ? "" : "받는 분 이름을 적어 주세요.",
    phone: /^01\d-\d{3,4}-\d{4}$/.test(f.phone.value) ? "" : "휴대전화 번호를 010-0000-0000 형태로 적어 주세요.",
    address: f.address.value.trim() ? "" : "받을 주소를 적어 주세요."
  });
  if (!ok) return;

  // 다른 탭에서 바뀌었을 수 있으니 결제 직전에 다시 확인
  const user = db.currentUser();
  const { items, total, blocked } = cartDetail();
  if (!user || !items.length) return go("#/cart");
  if (blocked) return renderSummary();

  const now = new Date().toISOString();
  const grade = gradeOf(user.totalSpent);
  const usedPoint = Math.min(Number(f.point.value) || 0, user.points, total);
  const paid = total - usedPoint;
  const earnedPoint = earnPoint(paid, grade);
  const order = {
    id: newId(), userId: user.id, createdAt: now,
    items: items.map(i => ({ productId: i.productId, name: i.product.name, price: i.product.price, qty: i.qty })),
    goodsTotal: total, usedPoint, paid, earnedPoint, gradeName: grade.name,
    receiver: f.receiver.value.trim(), phone: f.phone.value, address: f.address.value.trim()
  };
  user.points += earnedPoint - usedPoint;
  user.totalSpent += paid;
  if (usedPoint) user.pointHistory.unshift({ date: now, reason: "주문에 사용", amount: -usedPoint });
  if (earnedPoint) user.pointHistory.unshift({ date: now, reason: `주문 적립 (${grade.name} ${grade.rate}%)`, amount: earnedPoint });

  db.addOrder(order);
  db.saveUser(user);
  db.addSold(order.items);
  db.saveCart([]);
  history.replaceState(null, "", "#/cart");   // 뒤로 가기로 결제 화면에 돌아오지 않게
  go("#/done/" + order.id);
});

function renderDone(order) {
  const user = db.currentUser();
  const grade = gradeOf(user.totalSpent);
  $("#viewDone").innerHTML = `
    <h1>주문 내역을 남겼어요</h1>
    <p class="lead">연습용 결제라 실제로 나간 돈은 없어요. 주문 내역은 마이페이지에서 언제든 볼 수 있습니다.</p>
    <dl class="summary">
      ${order.items.map(i => `<div class="sum-row"><dt>${esc(i.name)} ${i.qty}개</dt><dd>${won(i.price * i.qty)}</dd></div>`).join("")}
      <div class="sum-row"><dt>포인트 사용</dt><dd>${order.usedPoint ? "-" : ""}${pt(order.usedPoint)}</dd></div>
      <div class="sum-row"><dt>포인트 적립</dt><dd>${pt(order.earnedPoint)}</dd></div>
      <div class="sum-row sum-total"><dt>결제 금액</dt><dd>${won(order.paid)}</dd></div>
    </dl>
    ${grade.name !== order.gradeName ? `<p class="levelup">${grade.name} 등급이 되었어요. 다음 주문부터 ${grade.rate}%가 쌓입니다.</p>` : ""}
    <div class="done-links"><a class="btn" href="#/mypage">주문 내역 보기</a><a class="btn btn-line" href="#/shop">쿠키 더 보기</a></div>`;
}

/* =========================================================
   10. 회원가입 · 로그인 · 마이페이지
   ========================================================= */
// 칸마다 오류 글을 보여 주고, 모두 통과하면 true
function check(form, errors) {
  let first = null;
  Object.entries(errors).forEach(([name, message]) => {
    const input = form.elements[name];
    const note = form.querySelector(`.error[data-for="${name}"]`);
    note.id = note.id || form.id + "-" + name;
    note.textContent = message;
    input.setAttribute("aria-invalid", !!message);
    input.setAttribute("aria-describedby", note.id);
    if (message && !first) first = input;
  });
  if (first) first.focus();
  return !first;
}
function resetForm(sel) {
  const form = $(sel);
  form.reset();
  form.querySelectorAll(".error").forEach(p => { p.textContent = ""; });
  form.querySelectorAll("[aria-invalid]").forEach(i => i.removeAttribute("aria-invalid"));
}
// 로그인 전에 담은 쿠키를 회원 장바구니로 옮김
function signIn(user) {
  const guest = load("cart.guest", []);
  db.setSession(user.id);
  const cart = db.cart();
  guest.forEach(g => {
    const p = db.product(g.productId);
    if (!p || !p.stock) return;
    const item = cart.find(i => i.productId === g.productId);
    if (item) item.qty = Math.min(p.stock, item.qty + g.qty); else cart.push(g);
  });
  db.saveCart(cart);
  save("cart.guest", []);
  const next = afterLogin || "#/mypage";
  afterLogin = null;
  go(next);
}

$("#joinForm").addEventListener("submit", async e => {
  e.preventDefault();
  const f = e.target;
  const name = f.elements.name.value.trim();
  const email = f.email.value.trim().toLowerCase();
  const pw = f.password.value;
  const taken = db.users().some(u => u.email === email);
  const ok = check(f, {
    name: name ? "" : "이름을 적어 주세요.",
    email: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "이메일을 name@example.com 형태로 적어 주세요." : taken ? "이미 가입한 이메일이에요. 로그인해 주세요." : "",
    password: pw.length >= 8 ? "" : "비밀번호를 8자 이상으로 적어 주세요.",
    password2: pw && pw === f.password2.value ? "" : "위에 적은 비밀번호와 똑같이 적어 주세요."
  });
  if (!ok || f.dataset.busy) return;
  f.dataset.busy = "1";       // 버튼을 두 번 눌러도 한 번만 가입
  const salt = newId();
  const now = new Date().toISOString();
  const user = {
    id: newId(), name, email, salt, passwordHash: await hashPassword(pw, salt),
    points: JOIN_POINT, totalSpent: 0, joinedAt: now,
    pointHistory: [{ date: now, reason: "가입 축하", amount: JOIN_POINT }]
  };
  db.saveUser(user);
  delete f.dataset.busy;
  toast(`${esc(name)}님, 가입 축하 포인트 ${pt(JOIN_POINT)}를 드렸어요.`);
  signIn(user);
});

$("#loginForm").addEventListener("submit", async e => {
  e.preventDefault();
  const f = e.target;
  const user = db.users().find(u => u.email === f.email.value.trim().toLowerCase());
  const ok = user && user.passwordHash === await hashPassword(f.password.value, user.salt);
  f.querySelector(".error").textContent = ok ? "" : "이메일이나 비밀번호가 맞지 않아요. 다시 확인해 주세요.";
  if (ok) signIn(user);
});

function renderMypage(user) {
  const grade = gradeOf(user.totalSpent);
  const next = GRADES[GRADES.indexOf(grade) + 1];
  const percent = next ? Math.floor((user.totalSpent - grade.minSpent) / (next.minSpent - grade.minSpent) * 100) : 100;
  const orders = db.orders().filter(o => o.userId === user.id);
  $("#viewMypage").innerHTML = `
    <div class="my-top">
      <div class="my-grade">
        ${gradeCookie(grade)}
        <div>
          <h1>${esc(user.name)}님은 ${grade.name} 등급</h1>
          <p>결제 금액의 ${grade.rate}%가 쌓여요.</p>
          <div class="bar"><span style="width:${percent}%"></span></div>
          <p>${next ? `${won(next.minSpent - user.totalSpent)} 더 결제하면 ${next.name} 등급 (${next.rate}%)` : "가장 높은 등급이에요."}</p>
        </div>
      </div>
      <div class="my-point"><span>쓸 수 있는 포인트</span><strong id="myPoint">${pt(user.points)}</strong></div>
    </div>
    <div class="my-grid">
      <div>
        <h2>주문 내역</h2>
        ${orders.map(o => `
          <article class="order">
            <div class="order-top"><strong>${dateText(o.createdAt)}</strong><strong>${won(o.paid)}</strong></div>
            <ul>${o.items.map(i => `<li>${esc(i.name)} ${i.qty}개</li>`).join("")}</ul>
            <p class="hint">${o.usedPoint ? `${pt(o.usedPoint)} 사용, ` : ""}${pt(o.earnedPoint)} 적립</p>
            <p class="hint">받는 분 ${esc(o.receiver)}, ${esc(o.address)}</p>
          </article>`).join("") || `<div class="empty"><p>아직 주문한 쿠키가 없어요.</p><a class="btn" href="#/shop">쿠키 고르기</a></div>`}
      </div>
      <div>
        <h2>포인트 내역</h2>
        <ul class="history">${user.pointHistory.map(h => `
          <li><span>${esc(h.reason)}<span class="hint">${dateText(h.date)}</span></span><b>${h.amount > 0 ? "+" : ""}${pt(h.amount)}</b></li>`).join("")}</ul>
        <h2>회원 정보</h2>
        <dl class="my-info">
          <dt>이름</dt><dd>${esc(user.name)}</dd>
          <dt>이메일</dt><dd>${esc(user.email)}</dd>
          <dt>가입일</dt><dd>${dateText(user.joinedAt)}</dd>
          <dt>누적 결제</dt><dd>${won(user.totalSpent)}</dd>
        </dl>
        <button type="button" class="btn btn-line" data-logout>로그아웃</button>
      </div>
    </div>`;
}
$("#viewMypage").addEventListener("click", e => {
  if (!e.target.closest("[data-logout]")) return;
  db.setSession(null);
  toast("로그아웃했어요.");
  go("#/");
});

/* =========================================================
   11. 등급 혜택 · 시작
   ========================================================= */
function renderGrades() {
  $("#gradeList").innerHTML = GRADES.map(g => `
    <li>${gradeCookie(g)}<h3>${g.name}</h3>
      <p class="rate">${g.rate}% 적립</p>
      <p class="rule">${g.minSpent ? `누적 ${won(g.minSpent)} 이상` : "가입하면 바로"}</p></li>`).join("");
}

document.querySelector("[data-skip]").addEventListener("click", e => { e.preventDefault(); $("#main").focus(); });
window.addEventListener("hashchange", route);
route();
