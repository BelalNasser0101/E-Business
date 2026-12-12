var DB_KEY = "yanki_db";

function loadDb() {
  var saved = localStorage.getItem(DB_KEY);
  if (saved) return JSON.parse(saved);
  var db = {
    nextId: 100,
    users: [
      { id: 1, name: "Admin", email: "admin@yanki.com", password: "admin123", role: "admin" },
      { id: 2, name: "Staff", email: "staff@yanki.com", password: "staff123", role: "staff" },
      { id: 3, name: "Sara", email: "user@yanki.com", password: "user123", role: "user" }
    ],
    products: [
      { id: 1, name: "Cotton Shirt", category: "fashion", price: 450, stock: 30, description: "Soft cotton shirt in a regular fit." },
      { id: 2, name: "Canvas Sneakers", category: "fashion", price: 890, stock: 18, description: "Light sneakers for everyday wear." },
      { id: 3, name: "Wireless Earbuds", category: "tech", price: 1200, stock: 25, description: "Bluetooth earbuds with a charging case." },
      { id: 4, name: "Smart Watch", category: "tech", price: 2300, stock: 12, description: "Tracks steps, sleep and notifications." },
      { id: 5, name: "Olive Oil 500ml", category: "food", price: 160, stock: 60, description: "Cold pressed extra virgin olive oil." },
      { id: 6, name: "Mixed Nuts 250g", category: "food", price: 95, stock: 80, description: "Roasted almonds, cashews and hazelnuts." },
      { id: 7, name: "Dish Soap", category: "daily", price: 40, stock: 100, description: "Gentle dish soap with a lemon scent." },
      { id: 8, name: "Reusable Bottle", category: "daily", price: 220, stock: 45, description: "Steel bottle that keeps drinks cold for 12 hours." }
    ],
    orders: [],
    messages: []
  };
  saveDb(db);
  return db;
}

function saveDb(db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

function reply(status, data) {
  return { status: status, data: data };
}

function handleRequest(method, path, body, token) {
  var db = loadDb();
  var parts = path.split("?");
  var url = parts[0];
  var query = new URLSearchParams(parts[1] || "");
  body = body || {};

  var me = null;
  if (token) {
    var uid = parseInt(token.replace("tok-", ""));
    me = db.users.filter(function (u) { return u.id === uid; })[0] || null;
  }
  function needRole(roles) {
    if (!me) return reply(401, { message: "Please log in first" });
    if (roles.indexOf(me.role) === -1) return reply(403, { message: "You are not allowed to do this" });
    return null;
  }

  if (url === "/auth/login" && method === "POST") {
    var found = db.users.filter(function (u) { return u.email === body.email && u.password === body.password; })[0];
    if (!found) return reply(401, { message: "Wrong email or password" });
    return reply(200, { token: "tok-" + found.id, user: { id: found.id, name: found.name, email: found.email, role: found.role } });
  }

  if (url === "/auth/register" && method === "POST") {
    if (!body.name || !body.email || !body.password) return reply(400, { message: "All fields are required" });
    if (body.password.length < 6) return reply(400, { message: "Password must be at least 6 characters" });
    var exists = db.users.filter(function (u) { return u.email === body.email; }).length;
    if (exists) return reply(400, { message: "This email is already registered" });
    var user = { id: db.nextId++, name: body.name, email: body.email, password: body.password, role: "user" };
    db.users.push(user);
    saveDb(db);
    return reply(201, { token: "tok-" + user.id, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  }

  if (url === "/products" && method === "GET") {
    var list = db.products.filter(function (p) {
      var okCat = !query.get("category") || p.category === query.get("category");
      var okText = !query.get("search") || p.name.toLowerCase().indexOf(query.get("search").toLowerCase()) !== -1;
      return okCat && okText;
    });
    return reply(200, list);
  }

  if (url === "/products" && method === "POST") {
    var denied = needRole(["admin"]);
    if (denied) return denied;
    if (!body.name || !body.price) return reply(400, { message: "Name and price are required" });
    var p = { id: db.nextId++, name: body.name, category: body.category, price: Number(body.price), stock: Number(body.stock) || 0, description: body.description || "" };
    db.products.push(p);
    saveDb(db);
    return reply(201, p);
  }

  var m = url.match(/^\/products\/(\d+)$/);
  if (m) {
    var prod = db.products.filter(function (p) { return p.id === parseInt(m[1]); })[0];
    if (!prod) return reply(404, { message: "Product not found" });
    if (method === "GET") return reply(200, prod);
    var denied2 = needRole(["admin"]);
    if (denied2) return denied2;
    if (method === "PUT") {
      prod.name = body.name; prod.category = body.category; prod.price = Number(body.price);
      prod.stock = Number(body.stock) || 0; prod.description = body.description || "";
      saveDb(db);
      return reply(200, prod);
    }
    if (method === "DELETE") {
      db.products = db.products.filter(function (p) { return p.id !== prod.id; });
      saveDb(db);
      return reply(200, { message: "Product deleted" });
    }
  }

  if (url === "/orders" && method === "POST") {
    var d1 = needRole(["user", "admin", "staff"]);
    if (d1) return d1;
    if (!body.items || !body.items.length) return reply(400, { message: "Your cart is empty" });
    if (!body.address) return reply(400, { message: "Delivery address is required" });
    var total = 0, items = [];
    for (var i = 0; i < body.items.length; i++) {
      var it = body.items[i];
      var pr = db.products.filter(function (p) { return p.id === it.productId; })[0];
      if (!pr) return reply(404, { message: "A product in your cart no longer exists" });
      total += pr.price * it.quantity;
      items.push({ productId: pr.id, name: pr.name, quantity: it.quantity, price: pr.price });
    }
    var order = { id: db.nextId++, userId: me.id, customer: me.name, items: items, total: total, address: body.address, phone: body.phone || "", status: "pending", date: new Date().toISOString().slice(0, 10) };
    db.orders.push(order);
    saveDb(db);
    return reply(201, order);
  }

  if (url === "/orders" && method === "GET") {
    var d2 = needRole(["user", "admin", "staff"]);
    if (d2) return d2;
    var mine = db.orders.filter(function (o) { return me.role !== "user" || o.userId === me.id; });
    return reply(200, mine);
  }

  var om = url.match(/^\/orders\/(\d+)$/);
  if (om) {
    var d3 = needRole(["admin", "staff"]);
    if (d3) return d3;
    var ord = db.orders.filter(function (o) { return o.id === parseInt(om[1]); })[0];
    if (!ord) return reply(404, { message: "Order not found" });
    if (method === "GET") return reply(200, ord);
    if (method === "PATCH") { ord.status = body.status; saveDb(db); return reply(200, ord); }
    if (method === "DELETE") {
      db.orders = db.orders.filter(function (o) { return o.id !== ord.id; });
      saveDb(db);
      return reply(200, { message: "Order deleted" });
    }
  }

  if (url === "/contact" && method === "POST") {
    if (!body.name || !body.email || !body.message) return reply(400, { message: "Please fill in all fields" });
    db.messages.push({ id: db.nextId++, name: body.name, email: body.email, message: body.message });
    saveDb(db);
    return reply(201, { message: "Message received" });
  }

  return reply(404, { message: "Not found" });
}

function fakeFetch(method, path, body, token) {
  return new Promise(function (resolve) {
    setTimeout(function () { resolve(handleRequest(method, path, body, token)); }, 250);
  });
}
