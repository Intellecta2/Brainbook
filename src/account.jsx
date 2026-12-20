import React, { useState, useEffect, useRef } from "react";
import {
  Cloud,
  CloudCheck,
  LogIn,
  LogOut,
  KeyRound,
  Trash2,
} from "lucide-react";
import { Modal, useApp } from "./ui";

export async function send(payload) {
  const res = await fetch("/api/cloud", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(18000),
  });
  const result = await res
    .json()
    .catch(() => ({ error: "Service unavailable. Try again." }));
  if (!res.ok || result.error)
    throw Object.assign(Error(result.error || "Connection failed."), {
      status: res.status,
    });
  return result;
}

export function Bootstrap({ App }) {
  const [initial, set] = useState();
  useEffect(() => {
    send({ op: "status" })
      .then(set)
      .catch(() => set({ offline: true }));
  }, []);
  if (!initial)
    return (
      <div className="boot" role="status">
        <Cloud size={24} /> Opening Brainbook…
      </div>
    );
  return <App cloud={initial} />;
}

// Serialize writes, coalesce edits while busy and never overwrite another tab.
export function useJournalSync(cloud, data) {
  const state = useRef({ version: cloud.version, saved: data, current: data });
  const [status, set] = useState({ label: "Synced" });
  function save() {
    const s = state.current;
    if (!cloud.user || s.busy || s.current === s.saved || s.error) return;
    s.busy = true;
    const payload = s.current;
    set({ label: "Saving…", busy: true });
    send({
      op: "save",
      identity: cloud.user.id,
      version: s.version,
      journal: payload,
    })
      .then(({ version }) => {
        s.version = version;
        s.saved = payload;
        s.busy = false;
        set({ label: "Synced" });
        save();
      })
      .catch((e) => {
        s.busy = false;
        s.error = true;
        set({
          label: "Not synced",
          error: e.message,
          conflict: [401, 409].includes(e.status),
        });
      });
  }
  useEffect(() => {
    if (!cloud.user) return;
    state.current.current = data;
    save();
    function warn(e) {
      if (state.current.current !== state.current.saved) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [data]);
  return {
    ...status,
    hasSaved: state.current.version > 0,
    retry: () => {
      state.current.error = false;
      save();
    },
  };
}

export function AccountButton() {
  const { cloud, sync, open } = useApp();
  if (!cloud.enabled) return null;
  return (
    <button
      type="button"
      className="link accountBtn"
      aria-label={cloud.user ? "Manage account" : "Sign in"}
      onClick={() => open({ type: "account" })}
    >
      {cloud.user ? (
        <>
          <CloudCheck size={17} />
          <span>{sync.label}</span>
        </>
      ) : (
        <>
          <LogIn size={17} /> Sign in
        </>
      )}
    </button>
  );
}

export function Account() {
  const { cloud, sync, open, modal, identity, localJournal, update } = useApp();
  const user = cloud.user;
  const [mode, choose] = useState(
    user ? "account" : modal.register ? "register" : "login",
  );
  const [busy, wait] = useState(false),
    [error, fail] = useState("");
  const titles = {
    account: "Your account",
    login: "Welcome back",
    register: "Join Brainbook",
    password: "Change password",
    delete: "Delete account",
  };
  const change = (m) => {
    choose(m);
    fail("");
  };
  async function run(op, values = {}) {
    wait(true);
    fail("");
    try {
      await send({ op, identity, ...values, adult: values.adult === "on" });
      if (op === "password") {
        change("account");
        fail("Your password was updated.");
      } else {
        location.hash = "home";
        location.reload();
      }
    } catch (e) {
      fail(e.message || "Connection failed.");
    } finally {
      wait(false);
    }
  }
  if (!cloud.enabled)
    return (
      <Modal title="Your journal">
        <div className="stack">
          <p>
            {cloud.offline
              ? "Cloud services are unreachable. Reload to reconnect."
              : "Accounts and shared circles aren’t available yet."}{" "}
            You can still use a private journal on this browser.
          </p>
          <button
            className="primary"
            onClick={() => open({ type: "profile", fresh: true })}
          >
            Use this device
          </button>
          <button className="link" onClick={() => location.reload()}>
            Check connection
          </button>
        </div>
      </Modal>
    );
  const register = mode === "register";
  return (
    <Modal title={titles[mode]}>
      <div className="stack">
        {error && <p role="alert">{error}</p>}
        {mode === "account" ? (
          <>
            <strong>
              @{user.handle} · {sync.label}
            </strong>
            <p>
              Your journal is private to this account. Only the messages you
              choose to post and your username appear in circles.
            </p>
            {cloud.version === 0 &&
              sync.label === "Synced" &&
              !sync.hasSaved &&
              localJournal && (
                <button
                  className="secondary"
                  onClick={() => {
                    if (
                      confirm(
                        "Copy " +
                          localJournal.name +
                          "’s personal journal from this browser into @" +
                          user.handle +
                          "? Your original will stay on this device.",
                      )
                    )
                      update(localJournal);
                  }}
                >
                  Import this device’s journal ({localJournal.logs.length}{" "}
                  activities)
                </button>
              )}
            <button className="secondary" onClick={() => change("password")}>
              <KeyRound size={16} /> Change password
            </button>
            <button
              className="secondary"
              disabled={sync.busy}
              onClick={() => {
                if (
                  !sync.error ||
                  confirm(
                    "Unsaved edits will be lost. Export your journal in Settings first. Sign out?",
                  )
                )
                  run("logout");
              }}
            >
              <LogOut size={16} /> Sign out
            </button>
            <button
              className="link"
              disabled={sync.busy}
              onClick={() => change("delete")}
            >
              <Trash2 size={16} /> Delete account
            </button>
          </>
        ) : (
          <>
            {!user && (
              <div className="tabs">
                <button
                  aria-pressed={!register}
                  onClick={() => change("login")}
                >
                  Sign in
                </button>
                <button
                  aria-pressed={register}
                  onClick={() => change("register")}
                >
                  Create account
                </button>
              </div>
            )}
            <form
              className="stack"
              key={mode}
              onSubmit={(e) => {
                e.preventDefault();
                run(mode, Object.fromEntries(new FormData(e.currentTarget)));
              }}
            >
              {mode === "delete" && (
                <p>
                  This permanently removes your cloud journal, memberships and
                  all your shared posts. Device copies stay on this browser.
                  Enter your password to confirm.
                </p>
              )}
              {!user && (
                <label>
                  Username
                  <input
                    required
                    autoCapitalize="none"
                    autoComplete="username"
                    name="handle"
                    pattern="[a-zA-Z][a-zA-Z0-9_]{2,23}"
                    placeholder="e.g. curious_reader"
                    maxLength={24}
                  />
                  {register && (
                    <small>
                      3–24 letters, numbers or underscores. Start with a letter.
                      This name is shown in circles.
                    </small>
                  )}
                </label>
              )}
              <label>
                {user ? "Current password" : "Password"}
                <input
                  type="password"
                  autoComplete={register ? "new-password" : "current-password"}
                  name="password"
                  minLength={12}
                  maxLength={128}
                  required
                />
              </label>
              {mode === "password" && (
                <label>
                  New password
                  <input
                    required
                    minLength={12}
                    maxLength={128}
                    type="password"
                    autoComplete="new-password"
                    name="next"
                  />
                </label>
              )}
              {(register || mode === "password") && (
                <small>
                  Use at least 12 characters. Save your login in a password
                  manager. There’s no email reset.
                </small>
              )}
              {register && (
                <>
                  <small>
                    Your cloud journal starts empty. You can copy a personal
                    device journal from your account menu before your first
                    edit. For adults 18+.
                  </small>
                  <label className="agree">
                    <input type="checkbox" name="adult" required /> I’m 18+ and
                    agree to the{" "}
                    <a href="/privacy.html" target="_blank" rel="noreferrer">
                      privacy notice
                    </a>
                    .
                  </label>
                </>
              )}
              <button
                className={mode === "delete" ? "primary danger" : "primary"}
                disabled={busy}
              >
                {busy
                  ? "Working…"
                  : register
                    ? "Create account"
                    : mode === "login"
                      ? "Sign in"
                      : titles[mode]}
              </button>
            </form>
            {user ? (
              <button className="link" onClick={() => change("account")}>
                Back to account
              </button>
            ) : (
              <button
                className="link"
                onClick={() => open({ type: "profile", fresh: true })}
              >
                Use only this device
              </button>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
