import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
const root = "http://127.0.0.1:18187";
const server = spawn(
  "java",
  [
    "-jar",
    "target/bitsbids-1.0.jar",
    "--server.port=18187",
    "--spring.datasource.url=jdbc:h2:mem:test;MODE=MySQL;DATABASE_TO_LOWER=TRUE",
  ],
  { stdio: "inherit" },
);
async function account(handle) {
  let cookie = "";
  async function post(action, body, expected = 200) {
    const res = await fetch(root + "/api/" + action, {
      method: "POST",
      headers: { cookie, "Content-Type": "application/json", "X-Market": "1" },
      body: JSON.stringify(body),
    });
    cookie = res.headers.get("set-cookie")?.split(";")[0] || cookie;
    if (expected) assert.equal(res.status, expected, await res.text());
    return res.status;
  }
  await post("register", { handle, password: "local-test-password" });
  return {
    post,
    get: async () =>
      (await fetch(root + "/api", { headers: { cookie } })).json(),
  };
}
try {
  for (let i = 0; i < 80; i++) {
    if (
      await fetch(root + "/api")
        .then((r) => r.ok)
        .catch(() => false)
    )
      break;
    await sleep(250);
  }
  const [seller, a, b] = await Promise.all(
    ["seller", "alice", "bob"].map(account),
  );
  await seller.post("sell", {
    title: "Keyboard",
    category: "Tech",
    details: "New",
    pickup: "Library",
    minutes: 1,
    price: 500,
  });
  const item = (await seller.get()).lots[0],
    id = item.id;
  assert.equal(item.title, "Keyboard");
  await seller.post("bid", { id, amount: 500 }, 400);
  await a.post("bid", { id, amount: 499 }, 400);
  const socket = new WebSocket(root.replace("http", "ws") + "/live");
  await new Promise((yes, no) => {
    socket.onopen = yes;
    socket.onerror = no;
  });
  let refreshed = false;
  socket.onmessage = () => (refreshed = true);
  const race = await Promise.all(
    [a, b].map((u) => u.post("bid", { id, amount: 500 }, 0)),
  );
  assert.deepEqual(race.sort(), [200, 400]);
  const leader = (await seller.get()).lots[0].leader;
  const next = leader === "alice" ? b : a;
  await next.post("bid", { id, amount: 505 }, 400);
  await next.post("bid", { id, amount: 510 });
  assert.equal((await a.get()).offers.filter((o) => o.lot === id).length, 2);
  await a.post("save", { id });
  assert.deepEqual((await a.get()).saved, [id]);
  await a.post("chat", { id, body: "Still available?" });
  await seller.post("chat", { id, buyer: "alice", body: "Yes" });
  assert.equal((await a.get()).messages.length, 2);
  assert.equal((await b.get()).messages.length, 0);
  assert.ok(refreshed);
  socket.close();
  console.log("PASS bid race, minimums, watchlist, private chat and WebSocket");
  if (process.env.CLOCK_TEST) {
    await sleep(Math.max(0, item.deadline - Date.now() - 23000));
    await (next === a ? b : a).post("bid", { id, amount: 530 });
    const updated = (await seller.get()).lots[0];
    assert.ok(updated.deadline > item.deadline);
    await sleep(updated.deadline - Date.now() + 150);
    await next.post("bid", { id, amount: 540 }, 400);
    console.log("PASS extension and closed auction");
  }
} finally {
  server.kill();
}
