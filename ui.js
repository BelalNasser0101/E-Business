var BASE = document.body.getAttribute("data-base") || "";

function esc(t) {
  var d = document.createElement("div");
  d.textContent = t == null ? "" : t;
  return d.innerHTML;
}

function getCart() {
  try { return JSON.parse(localStorage.getItem("cart")) || []; } catch (e) { return []; }
}
function saveCart(c) {
  localStorage.setItem("cart", JSON.stringify(c));
  drawHeader();
}

function drawHeader() {
  var u = getUser();
  var count = getCart().reduce(function (s, i) { return s + i.quantity; }, 0);
  var links = '<a href="' + BASE + 'index.html">Home</a>' +
    '<a href="' + BASE + 'products.html">Products</a>' +
    '<a href="' + BASE + 'about.html">About Us</a>' +
    '<a href="' + BASE + 'contact.html">Contact Us</a>' +
    '<a href="' + BASE + 'cart.html">Cart (' + count + ')</a>';
  if (u) {
    if (u.role !== "user") links += '<a href="' + BASE + 'admin/dashboard.html">Dashboard</a>';
    links += '<a href="#" id="logoutLink">Log out (' + esc(u.name) + ')</a>';
  } else {
    links += '<a href="' + BASE + 'login.html">Log in</a><a href="' + BASE + 'admin/login.html">Admin</a>';
  }
  document.getElementById("top").innerHTML =
    '<div class="wrap"><a class="logo" href="' + BASE + 'index.html">Yan<span>ki</span></a><nav>' + links + '</nav></div>';
  var out = document.getElementById("logoutLink");
  if (out) out.onclick = function (e) { e.preventDefault(); logout(); location.href = BASE + "index.html"; };
}

function drawFooter() {
  document.getElementById("bottom").innerHTML =
    '<div class="wrap">Yanki | Connect. Grow. Thrive.</div>';
}

function showMsg(id, text, type) {
  var el = document.getElementById(id);
  el.className = "msg " + (type || "err");
  el.textContent = text;
  el.style.display = "block";
}
function hideMsg(id) {
  document.getElementById(id).style.display = "none";
}

function productCard(p) {
  return '<div class="card"><div class="pic">' + esc(p.category) + '</div><div class="info">' +
    '<h3><a href="' + BASE + 'product.html?id=' + p.id + '">' + esc(p.name) + '</a></h3>' +
    '<div class="price">' + p.price + ' EGP</div></div></div>';
}

drawHeader();
drawFooter();
