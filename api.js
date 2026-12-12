// every request to the server goes through this function
async function api(method, path, body) {
  var token = localStorage.getItem("token");
  var res;

  if (USE_FAKE) {
    res = await fakeFetch(method, path, body, token);
  } else {
    var headers = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = "Bearer " + token;
    var r = await fetch(API_URL + path, {
      method: method,
      headers: headers,
      body: body ? JSON.stringify(body) : undefined
    });
    var data = null;
    try { data = await r.json(); } catch (e) {}
    res = { status: r.status, data: data };
  }

  if (res.status >= 400) {
    var err = new Error((res.data && res.data.message) || "Something went wrong");
    err.status = res.status;
    throw err;
  }
  return res.data;
}
