import React, { useState, useEffect } from "react";
import {
  ArrowUpRight,
  Plus,
  Copy,
  RefreshCw,
  Trash2,
  ChevronRight,
  LogOut,
  Send,
} from "lucide-react";
import { Avatar, Title, useApp, Empty, IconBtn, Thumbnail, Modal } from "./ui";
import { groups, examples } from "./model";
import { Post } from "./network";

async function send(payload) {
  const res = await fetch("/api/circles", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const result = await res
    .json()
    .catch(() => ({ error: "Circle service unavailable." }));
  if (!res.ok || result.error)
    throw Error(result.error || "Could not load circle.");
  return result;
}
function Posts({ room, remove, busy }) {
  const { open } = useApp();
  return room.posts.map((p) => (
    <article key={p.id} className="message">
      <div className="line">
        <div className="row">
          <Avatar size={30} name={p.name} />
          <div>
            <strong>{p.name}</strong>
            <small>{new Date(Number(p.created)).toLocaleString()}</small>
          </div>
        </div>
        {Boolean(p.mine) && remove && (
          <IconBtn
            label="Delete my check-in"
            size={16}
            icon={Trash2}
            disabled={busy}
            onClick={() => remove(p.id)}
          />
        )}
      </div>
      <p>{p.body}</p>
      {!p.mine && (
        <button
          className="link"
          onClick={() =>
            open({
              type: "journey",
              item: { action: p.body.slice(0, 80), cat: "Other" },
            })
          }
        >
          Try this <ArrowUpRight size={15} />
        </button>
      )}
    </article>
  ));
}
function RoomCard({ room, home }) {
  const { open, identity } = useApp();
  const [result, set] = useState();
  useEffect(() => {
    let current = true;
    send({ op: "read", identity, code: room.code })
      .then((r) => {
        if (current) set(r);
      })
      .catch(() => {
        if (current) set({ error: true });
      });
    return () => {
      current = false;
    };
  }, [room, identity]);
  return (
    <section className="panel pad">
      <Title action="Open circle" onClick={() => open({ type: "room", room })}>
        {room.name}
      </Title>
      {!result ? (
        <p>Loading…</p>
      ) : result.error ? (
        <p>Couldn’t load updates. Open to retry.</p>
      ) : result.posts.length ? (
        <Posts room={{ posts: result.posts.slice(0, home ? 2 : 1) }} />
      ) : (
        <p>No check-ins yet. Share your first one.</p>
      )}
    </section>
  );
}
export function RoomList({ home }) {
  const { rooms, open } = useApp();
  return rooms.length ? (
    <>
      {rooms.map((r) => (
        <RoomCard key={r.code} room={r} home={home} />
      ))}
      {home && (
        <div className="caught">That’s the latest from each circle.</div>
      )}
    </>
  ) : (
    <Empty
      title="Who’s working alongside you?"
      text="Invite a friend to a small circle and share what you tried this week."
      action="Create or join a circle"
      onClick={() => open({ type: "room" })}
    />
  );
}
export function Circles() {
  const { sample, selectCircle, open, start } = useApp();
  return (
    <div className="stack narrow">
      <div className="line">
        <h1>Circles</h1>
        <button
          className="primary"
          onClick={sample ? start : () => open({ type: "room" })}
        >
          <Plus size={17} />
          {sample ? "Start yours" : "Create or join"}
        </button>
      </div>
      {sample ? (
        <>
          <p>
            Explore sample check-ins. Create your own profile to invite friends.
          </p>
          {groups.map((g) => (
            <button
              key={g.id}
              className="panel listItem"
              onClick={() => selectCircle(g)}
            >
              <Thumbnail cat={g.cat} />
              <div>
                <strong>{g.name}</strong>
                <small>{g.cat} · Sample circle</small>
              </div>
              <span className="faces">
                {g.avatars.map((a) => (
                  <Avatar key={a} id={a} size={32} />
                ))}
              </span>
              <ChevronRight size={17} />
            </button>
          ))}
        </>
      ) : (
        <>
          <p>
            Anyone with a circle’s code can read and post. Only share it with
            people you trust.
          </p>
          <RoomList />
        </>
      )}
    </div>
  );
}
export function RoomDialog() {
  const {
    sample,
    modal: { example, room, entry },
    rooms,
    setRooms,
    data,
    identity,
    toast,
    start,
    close,
  } = useApp();
  const [current, set] = useState(room);
  const [busy, wait] = useState(false),
    [error, fail] = useState("");
  const [text, write] = useState(entry?.title || "");
  const [removing, ask] = useState(null);
  async function run(op, params = {}) {
    if (busy) return;
    wait(true);
    fail("");
    try {
      const result = await send({
        identity,
        op,
        code: current?.code,
        ...params,
      });
      set(result);
      setRooms((old) => [
        { name: result.name, code: result.code },
        ...old.filter((r) => r.code !== result.code),
      ]);
      if (op === "post") write("");
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
      ask(null);
    }
  }
  useEffect(() => {
    if (room) run("read");
  }, []);
  if (sample)
    return (
      <Modal title={example?.name || "Start a circle"}>
        <div className="stack">
          <p>
            This is a demo. Switch to your personal journal to create or join a
            real circle.
          </p>
          <button className="primary" onClick={start}>
            Go to my space
          </button>
          {example &&
            examples
              .filter((p) => p.group === example.id)
              .map((p) => <Post key={p.id} item={p} />)}
        </div>
      </Modal>
    );

  function submit(e, op) {
    e.preventDefault();
    run(op, {
      [op === "create" ? "name" : "code"]:
        e.target.elements.valueField.value.trim(),
    });
  }
  return (
    <Modal title={current?.name || "Your circle"}>
      <div className="stack">
        {error && <div role="alert">{error}</div>}
        {!current ? (
          <>
            <small>
              Anyone with the invite code can read and post under a chosen name.
              Use with trusted friends only.
            </small>
            {entry &&
              rooms.map((r) => (
                <button
                  className="secondary"
                  key={r.code}
                  disabled={busy}
                  onClick={() => run("read", { code: r.code })}
                >
                  {r.name}
                  <ChevronRight size={16} />
                </button>
              ))}
            <form className="stack" onSubmit={(e) => submit(e, "create")}>
              <label>
                New circle name
                <input
                  name="valueField"
                  required
                  maxLength={40}
                  placeholder="Sunday reading club"
                />
              </label>
              <button className="primary" disabled={busy}>
                Create circle
              </button>
            </form>
            <form className="stack" onSubmit={(e) => submit(e, "read")}>
              <label>
                Already invited?
                <input
                  name="valueField"
                  required
                  maxLength={24}
                  placeholder="Paste invite code"
                />
              </label>
              <button className="secondary" disabled={busy}>
                Join with code
              </button>
            </form>
          </>
        ) : (
          <>
            <small>
              Anyone with this code can read and post. Display names are
              unverified.
            </small>
            <div className="row">
              <input readOnly aria-label="Invite code" value={current.code} />
              <IconBtn
                icon={Copy}
                label="Copy code"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(current.code);
                    toast("Code copied");
                  } catch {
                    toast("Select and copy the code manually.");
                  }
                }}
              />
            </div>
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault();
                run("post", { body: text, name: data.name });
              }}
            >
              <label>
                Check in as {data.name}
                <textarea
                  rows="3"
                  placeholder="What did you try? What’s next?"
                  required
                  value={text}
                  maxLength={500}
                  onChange={(e) => write(e.target.value)}
                />
              </label>
              <small>
                Only your display name and the text above will be shared. Notes
                and time stay private.
              </small>
              <button disabled={busy || !text.trim()} className="primary">
                <Send size={17} />
                Share with circle
              </button>
            </form>
            <div className="line">
              <h3>Latest check-ins</h3>
              <IconBtn
                icon={RefreshCw}
                label="Refresh circle"
                disabled={busy}
                onClick={() => run("read")}
              />
            </div>
            {removing !== null && (
              <div className="row">
                <button className="secondary" onClick={() => ask(null)}>
                  Cancel
                </button>
                <button
                  className="primary danger"
                  disabled={busy}
                  onClick={() => run("remove", { id: removing })}
                >
                  Delete selected check-in
                </button>
              </div>
            )}
            {current.posts && <Posts room={current} remove={ask} busy={busy} />}
            {!current.posts?.length && !busy && !error && <p>No posts yet.</p>}
            <small>
              Up to 25 recent messages shown. Leaving forgets the code on this
              browser. Delete your posts first if needed.
            </small>
            <button
              className="secondary"
              disabled={busy}
              onClick={() => {
                setRooms(rooms.filter((r) => r.code !== current.code));
                close();
              }}
            >
              <LogOut size={16} />
              Leave circle
            </button>
          </>
        )}
      </div>
    </Modal>
  );
}
