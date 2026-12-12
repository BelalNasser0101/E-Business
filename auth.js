function getUser() {
  try { return JSON.parse(localStorage.getItem("user")); } catch (e) { return null; }
}

function saveSession(data) {
  localStorage.setItem("token", data.token);
  localStorage.setItem("user", JSON.stringify(data.user));
}

function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
}

// send the visitor to loginPage if their role is not in the list
function requireRole(roles, loginPage) {
  var u = getUser();
  if (!u || roles.indexOf(u.role) === -1) {
    location.href = loginPage;
  }
}
