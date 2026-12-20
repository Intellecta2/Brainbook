import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  BookOpenCheck,
  House,
  Compass,
  ChartNoAxesColumn,
  Users,
  Bookmark,
  UserRound,
  Settings,
  Search,
  Bell,
  Plus,
  Timer,
  Menu,
  ChevronRight,
  Route,
  Check,
  ArrowUpRight,
  PanelLeftClose,
} from "lucide-react";
import { demo, blank, dayKey, dueLogs, groups } from "./model";
import { Context, Avatar, IconBtn } from "./ui";
import { Home, Discover, Saved, SearchView, PostDialog } from "./network";
import {
  JourneyList,
  JourneyView,
  Progress,
  Profile,
  JourneyForm,
  LogForm,
  Review,
  Recall,
  LogDetail,
  ProfileForm,
  TimerView,
  Reminders,
} from "./personal";
import { Circles, RoomDialog } from "./circles";
import { Account, AccountButton, Bootstrap, useJournalSync } from "./account";
import "./style.css";

const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback();
  } catch {
    return fallback();
  }
};
const navigation = [
  ["Home", House, Home],
  ["Discover", Compass, Discover],
  ["My journeys", Route, JourneyList],
  ["Progress", ChartNoAxesColumn, Progress],
  ["Circles", Users, Circles],
  ["Saved", Bookmark, Saved],
  ["Profile", UserRound, Profile],
];
const routes = navigation.map(([name]) =>
  name.toLowerCase().replace("my ", ""),
);
const route = () => Math.max(0, routes.indexOf(location.hash.slice(1)));
function App({ cloud }) {
  const identity = cloud.user?.id;
  const [localJournal] = useState(() => read("bb.personal", () => null));
  const [page, setPage] = useState(route);
  const [sample, setSample] = useState(() =>
    identity
      ? false
      : read("bb.sample", () => !read("bb.personal", () => null)),
  );
  const [data, setData] = useState(() =>
    identity
      ? cloud.journal || { ...blank(), name: cloud.user.handle }
      : read(sample ? "bb.demo" : "bb.personal", sample ? demo : blank),
  );
  const sync = useJournalSync(cloud, data);
  const [modal, open] = useState(null),
    [menu, setMenu] = useState(false),
    [message, setMessage] = useState("");
  const [warning, warn] = useState(false),
    [timer, setTimer] = useState(() =>
      identity ? null : read("bb.timer", () => null),
    );
  const [rooms, setRooms] = useState(cloud.rooms || []);
  const [day, setDay] = useState(dayKey());
  const hide = useRef();
  const toast = (text) => {
    clearTimeout(hide.current);
    setMessage(text);
    hide.current = setTimeout(() => setMessage(""), 3200);
  };
  const close = () => open(null);
  const update = (patch) =>
    setData((prev) => ({
      ...prev,
      ...(typeof patch === "function" ? patch(prev) : patch),
    }));
  const go = (i) => {
    close();
    setMenu(false);
    location.hash = routes[i];
    window.scrollTo(0, 0);
  };
  const start = () =>
    open(
      cloud.enabled
        ? { type: "account", register: !localJournal }
        : { type: "profile", fresh: true },
    );
  const swap = (next, person) => {
    setData(
      person || read(next ? "bb.demo" : "bb.personal", next ? demo : blank),
    );
    setSample(next);
    setTimer(null);
    go(0);
    toast(next ? "Exploring sample data" : "Your personal space is ready");
  };
  useEffect(() => {
    const change = () => {
      setPage(route());
      close();
      setMenu(false);
      window.scrollTo(0, 0);
    };
    const keys = (e) => {
      if (e.key === "Escape") setMenu(false);
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        open({ type: "search" });
      }
    };
    window.addEventListener("hashchange", change);
    window.addEventListener("keydown", keys);
    const interval = setInterval(() => setDay(dayKey()), 30000);
    return () => {
      window.removeEventListener("hashchange", change);
      window.removeEventListener("keydown", keys);
      clearInterval(interval);
    };
  }, []);
  useEffect(() => {
    if (identity) return;
    try {
      localStorage.setItem(
        sample ? "bb.demo" : "bb.personal",
        JSON.stringify(data),
      );
      for (const [k, v] of Object.entries({ sample, timer }))
        localStorage.setItem("bb." + k, JSON.stringify(v));
      warn(false);
    } catch {
      warn(true);
    }
  }, [sample, data, rooms, identity, timer]);
  const dialogMap = {
    account: Account,
    log: LogForm,
    review: Review,
    recall: Recall,
    journey: JourneyForm,
    details: JourneyView,
    entry: LogDetail,
    profile: ProfileForm,
    settings: ProfileForm,
    post: PostDialog,
    search: SearchView,
    timer: TimerView,
    reminders: Reminders,
    room: RoomDialog,
  };
  const Dialog = dialogMap[modal?.type];
  const Page = navigation[page][2];
  const selectCircle = (g) => {
    setMenu(false);
    open({ type: "room", example: g });
  };
  const notices = dueLogs(data.logs).length > 0;
  return (
    <Context.Provider
      value={{
        data,
        cloud,
        sync,
        localJournal,
        update,
        go,
        open,
        close,
        toast,
        modal,
        swap,
        sample,
        start,
        timer,
        setTimer,
        rooms,
        setRooms,
        identity,
        selectCircle,
        day,
        message,
        hasPersonal: !!read("bb.personal", () => null),
      }}
    >
      <div className="shell">
        {menu && (
          <button
            aria-label="Close navigation"
            className="shade"
            onClick={() => setMenu(false)}
          />
        )}
        <aside
          onClick={(e) => {
            if (e.target.closest("button")) setMenu(false);
          }}
          className={menu ? "side expanded" : "side"}
        >
          <div className="brand">
            <BookOpenCheck size={32} strokeWidth={2.5} />
            Brainbook
            <IconBtn
              label="Hide menu"
              icon={PanelLeftClose}
              onClick={() => setMenu(false)}
            />
          </div>
          <nav aria-label="Main navigation">
            {navigation.map(([label, Icon], i) => (
              <a
                href={"#" + routes[i]}
                key={label}
                className={page === i ? "selected" : ""}
                aria-current={page === i ? "page" : undefined}
                onClick={() => setMenu(false)}
              >
                <Icon size={20} />
                {label}
              </a>
            ))}
          </nav>
          <div className="sideGroups">
            <div className="line">
              <span className="kicker">
                {sample ? "Sample circles" : "My circles"}
              </span>
              <IconBtn
                label="Add circle"
                icon={Plus}
                size={17}
                onClick={() => open({ type: "room" })}
              />
            </div>
            {sample
              ? groups.map((g) => (
                  <button key={g.id} onClick={() => selectCircle(g)}>
                    <img
                      src={
                        "/art/" +
                        { Art: "photo", Books: "books", Sports: "sports" }[
                          g.cat
                        ] +
                        ".jpg"
                      }
                      alt=""
                    />
                    {g.name}
                  </button>
                ))
              : rooms.map((r) => (
                  <button
                    key={r.code}
                    onClick={() => open({ type: "room", room: r })}
                  >
                    <Users size={18} />
                    {r.name}
                  </button>
                ))}
            {!sample && !rooms.length && (
              <button onClick={() => go(4)}>
                Find your people <ChevronRight size={15} />
              </button>
            )}
          </div>
          <div className="sideBottom">
            {sample && (
              <button className="demo" onClick={start}>
                Demo profile{" "}
                <span>
                  Start yours <ArrowUpRight size={14} />
                </span>
              </button>
            )}
            <button onClick={() => open({ type: "settings" })}>
              <Settings size={20} /> Settings
            </button>
          </div>
        </aside>

        <div className="body">
          <header>
            <div className="top">
              <div className="mobileMenu">
                <IconBtn
                  icon={Menu}
                  label="Open menu"
                  onClick={() => setMenu(true)}
                />
                <BookOpenCheck size={26} />
              </div>
              <button
                className="search"
                aria-label="Search Brainbook"
                onClick={() => open({ type: "search" })}
              >
                <Search size={18} />
                <span>Search Brainbook</span>
                <kbd>⌘ K</kbd>
              </button>
              <div className="topActions">
                <AccountButton />
                <button
                  className="primary log"
                  onClick={() => open({ type: "log" })}
                >
                  <Plus size={19} />
                  Log activity
                </button>
                <IconBtn
                  icon={Timer}
                  label="Focus timer"
                  aria-pressed={!!timer}
                  onClick={() => open({ type: "timer" })}
                />
                <span className={notices ? "notification" : ""}>
                  <IconBtn
                    icon={Bell}
                    label="Check-ins"
                    onClick={() => open({ type: "reminders" })}
                  />
                </span>
                <button
                  aria-label="Your profile"
                  className="topAvatar"
                  onClick={() => go(6)}
                >
                  <Avatar id={data.avatar} name={data.name} />
                </button>
              </div>
            </div>
          </header>
          {sync.error && (
            <div role="alert">
              {sync.error}{" "}
              {!sync.conflict && (
                <button className="link" onClick={sync.retry}>
                  Retry sync
                </button>
              )}{" "}
              <button
                className="link"
                onClick={() => open({ type: "settings" })}
              >
                Export in Settings
              </button>
            </div>
          )}
          {cloud.offline && (
            <div role="alert">
              Cloud unavailable. You’re viewing this device only.{" "}
              <button className="link" onClick={() => location.reload()}>
                Reconnect
              </button>
            </div>
          )}
          {warning && (
            <div role="alert">
              Browser storage is full or unavailable. Export your journal in
              Settings before leaving.
            </div>
          )}
          {sample && (
            <button className="smallDemo" onClick={start}>
              Demo profile · Start yours <ArrowUpRight size={14} />
            </button>
          )}
          <main key={page + ":" + sample}>
            <Page />
          </main>
          <nav className="bottom" aria-label="Mobile navigation">
            {[0, 1, 3, 4, 6].map((i) => {
              const [name, Icon] = navigation[i];
              return (
                <a
                  key={i}
                  className={page === i ? "selected" : ""}
                  href={"#" + routes[i]}
                >
                  <Icon size={21} />
                  {name}
                </a>
              );
            })}
          </nav>
        </div>
      </div>
      {Dialog && <Dialog key={modal.type} />}
      {!modal && message && (
        <div role="status" className="toast">
          <Check size={18} />
          {message}
        </div>
      )}
    </Context.Provider>
  );
}
createRoot(document.getElementById("root")).render(<Bootstrap App={App} />);
