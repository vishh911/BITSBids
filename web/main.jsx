import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Gavel,
  Heart,
  Plus,
  Search,
  X,
  Clock3,
  ArrowUpRight,
} from "lucide-react";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-700.css";
import "@fontsource/space-grotesk/latin-700.css";
import "./style.css";
import { Campus, Photo } from "./art";
const categories = ["Tech", "Cycles", "Room", "Books", "Music", "Other"];
const money = (n) => "₹" + n.toLocaleString("en-IN");
function timer(ms) {
  let s = Math.ceil(ms / 1000);
  if (s <= 0) return "Closed";
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
async function photo(file) {
  if (!file?.size) return "";
  const image = await createImageBitmap(file),
    canvas = document.createElement("canvas");
  let scale = Math.min(1, 900 / Math.max(image.width, image.height));
  canvas.width = image.width * scale;
  canvas.height = image.height * scale;
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8);
}
function App() {
  const [data, set] = useState({
    lots: [],
    offers: [],
    saved: [],
    messages: [],
  });
  const { me, lots, offers, saved, messages } = data;
  const [page, show] = useState("Explore"),
    [cat, filter] = useState("All"),
    [query, search] = useState(""),
    [sort, order] = useState("Ending soon");
  const [modal, open] = useState(""),
    [notice, tell] = useState(""),
    [busy, wait] = useState(false),
    [now, tick] = useState(Date.now()),
    [buyer, thread] = useState(""),
    [online, connect] = useState(false);
  const seq = useRef(0),
    offset = useRef(0),
    dialog = useRef(),
    timeout = useRef();
  function alertUser(msg) {
    tell(msg);
    clearTimeout(timeout.current);
    timeout.current = setTimeout(() => tell(""), 4000);
  }
  async function load() {
    let run = ++seq.current;
    try {
      let res = await fetch("/api", { cache: "no-store" }),
        next = await res.json();
      if (run === seq.current) {
        set(next);
        offset.current = next.now - Date.now();
        tick(next.now);
      }
    } catch {
      alertUser("Cannot reach the market. Retrying…");
    }
  }
  useEffect(() => {
    let sock,
      retry,
      stop = false;
    function live() {
      sock = new WebSocket(
        (location.protocol === "https:" ? "wss://" : "ws://") +
          location.host +
          "/live",
      );
      sock.onopen = () => {
        connect(true);
        load();
      };
      sock.onmessage = load;
      sock.onclose = () => {
        connect(false);
        if (!stop) retry = setTimeout(live, 2500);
      };
    }
    load();
    live();
    let clock = setInterval(() => tick(Date.now() + offset.current), 500),
      poll = setInterval(load, 30000);
    return () => {
      stop = true;
      sock.close();
      clearTimeout(retry);
      clearInterval(clock);
      clearInterval(poll);
    };
  }, []);
  useEffect(() => {
    if (modal) dialog.current.showModal();
    else dialog.current.close();
    thread("");
  }, [modal]);
  async function send(action, body = {}, success) {
    if (busy) return;
    wait(true);
    try {
      if (body.photo) body.photo = await photo(body.photo);
      const r = await fetch("/api/" + action, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Market": "1" },
        body: JSON.stringify(body),
      });
      if (!r.ok) throw Error((await r.text()).slice(0, 140));
      await load();
      if (success) success();
      else if (action !== "save") {
        open("");
        if (action === "logout") navigate("Explore");
        if (action === "sell") navigate("Selling");
      }
    } catch (e) {
      alertUser(e.message);
      load();
    } finally {
      wait(false);
    }
  }
  function navigate(p) {
    if (p !== "Explore" && !me) return open("login");
    show(p);
    search("");
    filter("All");
  }
  const visible = lots
    .filter(
      (x) =>
        (page === "Explore"
          ? x.deadline > now
          : page === "Saved"
            ? saved.includes(x.id)
            : page === "Selling"
              ? x.seller === me
              : offers.some((o) => o.lot === x.id && o.bidder === me)) &&
        (cat === "All" || cat === x.category) &&
        [x.title, x.pickup, x.details]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase().trim()),
    )
    .sort((a, b) =>
      sort === "Ending soon"
        ? a.deadline - b.deadline
        : sort === "Lowest price"
          ? a.price - b.price
          : b.created - a.created,
    );
  const active = lots.find((x) => x.id === modal),
    mine = active?.seller === me,
    closed = active?.deadline <= now;
  const chats = messages.filter((m) => m.lot === modal),
    buyers = [...new Set(chats.map((m) => m.buyer))],
    selected = mine ? buyer || buyers[0] : me;
  const min = active?.price + (active?.leader ? 10 : 0);
  function save(x) {
    return (
      <button
        className="heart"
        aria-label="Save item"
        aria-pressed={saved.includes(x.id)}
        onClick={() => (me ? send("save", { id: x.id }) : open("login"))}
      >
        <Heart size={18} fill={saved.includes(x.id) ? "#fe7658" : "none"} />
      </button>
    );
  }
  function submit(action, extra = {}, cb) {
    return (e) => {
      e.preventDefault();
      let f = e.currentTarget;
      send(
        action,
        { ...Object.fromEntries(new FormData(f)), ...extra },
        cb && (() => cb(f)),
      );
    };
  }
  const toast = notice && <aside role="status">{notice}</aside>;
  return (
    <>
      <header>
        <div className="wrap row">
          <button className="logo" onClick={() => navigate("Explore")}>
            <i>
              <Gavel size={22} />
            </i>
            BITSBids
          </button>
          <nav>
            {["Explore", "Saved", "My bids", "Selling"].map((p) => (
              <button
                key={p}
                className={page === p ? "current" : ""}
                onClick={() => navigate(p)}
              >
                {p}
              </button>
            ))}
          </nav>
          <button
            className="primary"
            onClick={() => open(me ? "sell" : "login")}
          >
            <Plus size={17} />
            List item
          </button>
          <button onClick={() => open(me ? "profile" : "login")}>
            {me ? "@" + me : "Sign in"}
          </button>
        </div>
      </header>
      <main className="wrap">
        {page === "Explore" ? (
          <section>
            <Campus />
            <div>
              <small>
                <b /> PILANI &nbsp; / &nbsp; CAMPUS AUCTIONS
              </small>
              <h1>
                Going once<span>.</span>
                <br />
                Going twice<span>.</span>
              </h1>
            </div>
          </section>
        ) : (
          <h1>{page}</h1>
        )}
        <div className="row tools">
          <h2>
            {page === "Explore" ? "Live auctions" : "Listings"}{" "}
            <em>{visible.length}</em>
          </h2>
          <label className="search">
            <Search size={18} />
            <input
              type="search"
              placeholder="Search the market"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <select
            aria-label="Sort"
            value={sort}
            onChange={(e) => order(e.target.value)}
          >
            <option>Ending soon</option>
            <option>Newest</option>
            <option>Lowest price</option>
          </select>
        </div>
        <div className="categories">
          {["All", ...categories].map((c) => (
            <button
              key={c}
              className={cat === c ? "chosen" : ""}
              onClick={() => filter(c)}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="grid">
          {visible.map((x) => {
            const count = offers.filter((o) => o.lot === x.id).length;
            return (
              <article key={x.id}>
                <button className="card" onClick={() => open(x.id)}>
                  <Photo item={x} />
                  <div className="timer">
                    <Clock3 size={14} />
                    {timer(x.deadline - now)}
                  </div>
                  <div className="info">
                    <small>
                      {x.id.startsWith("sample") ? "DEMO · " : ""}
                      {x.pickup.toUpperCase()}
                    </small>
                    <h3>
                      {x.title}
                      <ArrowUpRight size={19} />
                    </h3>
                    <div className="row">
                      <strong>{money(x.price)}</strong>
                      <span>
                        {x.leader === me
                          ? x.deadline > now
                            ? "Leading"
                            : "Won"
                          : count
                            ? count + " bid" + (count === 1 ? "" : "s")
                            : "Opening price"}
                      </span>
                    </div>
                  </div>
                </button>
                {save(x)}
              </article>
            );
          })}
        </div>
        {!visible.length && (
          <p>
            {data.now ? "No listings match this view." : "Loading auctions…"}
          </p>
        )}
        <footer>
          BITSBids &nbsp; / &nbsp; Independent campus project ·{" "}
          {online ? "Live updates on" : "Reconnecting…"}
        </footer>
      </main>
      <dialog ref={dialog} onCancel={() => open("")}>
        <button className="close" aria-label="Close" onClick={() => open("")}>
          <X />
        </button>
        {["register", "login"].includes(modal) && (
          <form onSubmit={submit(modal)}>
            <h2>{modal === "login" ? "Sign in" : "Create account"}</h2>
            <label>
              Handle
              <input
                required
                name="handle"
                autoComplete="username"
                placeholder="campus_handle"
              />
            </label>
            <label>
              Password
              <input
                name="password"
                type="password"
                required
                minLength="8"
                placeholder="At least 8 characters"
              />
            </label>
            <button className="primary" disabled={busy}>
              {modal === "login" ? "Sign in" : "Create account"}
            </button>
            <button
              type="button"
              onClick={() => open(modal === "login" ? "register" : "login")}
            >
              {modal === "login"
                ? "New here? Create account"
                : "Already registered? Sign in"}
            </button>
          </form>
        )}
        {modal === "profile" && (
          <form onSubmit={submit("profile")}>
            <h2>@{me}</h2>
            <label>
              Seller bio
              <input name="bio" maxLength="140" defaultValue={data.bio} />
            </label>
            <button className="primary">Save profile</button>
            <button type="button" onClick={() => send("logout")}>
              Sign out
            </button>
          </form>
        )}
        {modal === "sell" && (
          <form onSubmit={submit("sell")}>
            <h2>List an item</h2>
            <label>
              Title
              <input name="title" maxLength="80" required />
            </label>
            <label>
              Category
              <select name="category">
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label>
              Item photo (optional)
              <input
                type="file"
                name="photo"
                accept="image/jpeg,image/png,image/webp"
              />
            </label>
            <label>
              Condition and details
              <textarea required name="details" maxLength="700" />
            </label>
            <label>
              Pickup spot
              <input required name="pickup" maxLength="60" />
            </label>
            <label>
              Opening price (₹)
              <input required name="price" type="number" min="1" max="999999" />
            </label>
            <label>
              Duration
              <select name="minutes" defaultValue="1440">
                <option value="1">1 minute · test</option>
                <option value="60">1 hour</option>
                <option value="1440">1 day</option>
                <option value="4320">3 days</option>
              </select>
            </label>
            <button className="primary" disabled={busy}>
              Start auction
            </button>
          </form>
        )}
        {active && (
          <div key={modal}>
            <Photo item={active} />
            <h2>{active.title}</h2>
            <p>
              @{active.seller} · {active.pickup}{" "}
              {active.bio && " · " + active.bio}
            </p>
            <p>{active.details}</p>
            <div className="row">
              <strong>{money(active.price)}</strong>
              {timer(active.deadline - now)}
              {save(active)}
            </div>
            <p>
              {closed
                ? active.leader
                  ? "Won by @" + active.leader
                  : "Ended without bids"
                : mine
                  ? "Your listing"
                  : me === active.leader
                    ? "You're leading"
                    : "Bids in the last 30 seconds reset the clock to 30 seconds."}
            </p>
            {!closed &&
              !mine &&
              me !== active.leader &&
              (me ? (
                <form
                  onSubmit={submit("bid", { id: modal }, () =>
                    alertUser("Bid accepted"),
                  )}
                >
                  <label>
                    Bid amount (₹)
                    <input
                      key={min}
                      type="number"
                      name="amount"
                      min={min}
                      defaultValue={min}
                      required
                    />
                  </label>
                  <button className="primary" disabled={busy}>
                    Place bid
                  </button>
                </form>
              ) : (
                <button className="primary" onClick={() => open("login")}>
                  Sign in to bid
                </button>
              ))}
            <details>
              <summary>Bid history</summary>
              {offers
                .filter((o) => o.lot === modal)
                .map((o) => (
                  <p key={o.amount}>
                    @{o.bidder} · {money(o.amount)} ·{" "}
                    {new Date(o.placed).toLocaleTimeString()}
                  </p>
                ))}
            </details>
            {modal.startsWith("sample") ? (
              <p>Demo auction · seller offline</p>
            ) : (
              me && (
                <>
                  <h3>{mine ? "Buyer messages" : "Message seller"}</h3>
                  {mine &&
                    (buyers.length ? (
                      <select
                        aria-label="Buyer"
                        value={selected}
                        onChange={(e) => thread(e.target.value)}
                      >
                        {buyers.map((b) => (
                          <option key={b}>{b}</option>
                        ))}
                      </select>
                    ) : (
                      <p>No messages yet.</p>
                    ))}
                  {selected && (
                    <>
                      {chats
                        .filter((m) => m.buyer === selected)
                        .map((m, i) => (
                          <p key={i}>
                            <b>@{m.sender}</b> {m.body}
                          </p>
                        ))}
                      <form
                        key={selected}
                        onSubmit={submit(
                          "chat",
                          { id: modal, buyer: selected },
                          (f) => f.reset(),
                        )}
                      >
                        <input
                          required
                          name="body"
                          maxLength="500"
                          placeholder="Write a private message"
                        />
                        <button className="primary" disabled={busy}>
                          Send
                        </button>
                      </form>
                    </>
                  )}
                </>
              )
            )}
          </div>
        )}
        {modal && toast}
      </dialog>
      {!modal && toast}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
