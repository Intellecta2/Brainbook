import React, { useState, useEffect } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Plus,
  PenLine,
  Trash2,
  Play,
  LockKeyhole,
  Lightbulb,
  Download,
  Share2,
  NotebookPen,
} from "lucide-react";
import {
  Avatar,
  Badge,
  IconBtn,
  Modal,
  Title,
  useApp,
  Empty,
  Category,
  Thumbnail,
  Confirm,
} from "./ui";
import {
  duration,
  done,
  prettyDay,
  cover,
  report,
  dayKey,
  total,
  uid,
  blank,
  dueLogs,
  categories,
} from "./model";

export function Weekly({ offset = 0, compact = false }) {
  const { data, open, go, day } = useApp();
  const { minutes, days, active } = report(
    data.logs,
    offset,
    new Date(day + "T12:00:00"),
  );
  const max = Math.max(...days.map((d) => d.minutes), 1);
  const pct = Math.round((100 * minutes) / data.goal);
  const [index, inspect] = useState(null);
  const date = days[index];
  return (
    <section className="panel pad weekly">
      <Title action={compact ? "Details" : undefined} onClick={() => go(3)}>
        {offset ? "Activity" : "Your week"}
        {!compact && location.hash !== "#progress" && (
          <IconBtn
            icon={ArrowUpRight}
            label="View progress"
            size={19}
            onClick={() => go(3)}
          />
        )}
      </Title>
      <div className="timeLine">
        <strong>{duration(minutes)}</strong>
        <span> / {duration(data.goal)} goal</span>
      </div>
      {!compact && (
        <div
          className="chart"
          aria-label="Minutes logged in the last seven days"
        >
          {days.map((d, i) => {
            const label = prettyDay(d.date) + " · " + duration(d.minutes);
            return (
              <button
                key={i}
                title={label}
                aria-label={label}
                aria-pressed={index === i}
                onClick={() => inspect(index === i ? null : i)}
              >
                <span className="bar">
                  <i
                    style={{
                      height: d.minutes
                        ? Math.max(6, (100 * d.minutes) / max) + "%"
                        : 0,
                    }}
                  />
                </span>
                <small>
                  {new Date(d.date + "T12:00:00")
                    .toLocaleDateString("en-US", { weekday: "short" })
                    .slice(0, 2)}
                </small>
              </button>
            );
          })}
        </div>
      )}
      {compact ? (
        <progress value={minutes} max={Math.max(minutes, data.goal)} />
      ) : (
        <div className="weekCaption">
          {date
            ? prettyDay(date.date) +
              " · " +
              duration(date.minutes) +
              " · " +
              date.items.length +
              " activities"
            : active + " active days · " + pct + "% of your goal"}
        </div>
      )}
      {!compact && (
        <button
          className="reviewBtn"
          onClick={() => open({ type: "review", offset })}
        >
          <NotebookPen size={16} />
          Weekly review
          <ChevronRight size={16} />
        </button>
      )}
    </section>
  );
}
export function RevisitCard() {
  const { data, open, go } = useApp();
  const due = dueLogs(data.logs);
  if (!due.length)
    return (
      <section className="panel pad">
        <Title>Find your next idea</Title>
        <p>Try something new in 15 minutes.</p>
        <button className="link" onClick={() => go(1)}>
          Discover
          <ArrowRight size={16} />
        </button>
      </section>
    );
  return (
    <section className="panel pad revisit">
      <h3>
        <Lightbulb size={19} />
        Recall practice
      </h3>
      <p>
        What do you remember about <strong>{due[0].title}</strong>?
      </p>
      <button
        className="link"
        onClick={() => open({ type: "recall", id: due[0].id })}
      >
        Try from memory <ArrowRight size={15} />
      </button>
    </section>
  );
}
export function JourneyCard({ item }) {
  const { data, open } = useApp();
  const n = done(data.logs, item.id);
  return (
    <button
      className="journeyCard"
      onClick={() => open({ type: "details", id: item.id })}
    >
      <Thumbnail cat={item.cat} />
      <div>
        <div className="line">
          <strong>{item.title}</strong>
          <small>
            {n}/{item.target}
          </small>
        </div>
        <progress value={Math.min(n, item.target)} max={item.target} />
      </div>
    </button>
  );
}
export function JourneyList() {
  const { data, open, go } = useApp();
  return (
    <div className="stack">
      <div className="line">
        <h1>My journeys</h1>
        <button className="primary" onClick={() => open({ type: "journey" })}>
          <Plus size={17} />
          New journey
        </button>
      </div>
      <p>Each activity linked to a journey counts as one step.</p>
      {!data.journeys.length && (
        <Empty
          title="What would you like to do?"
          action="Browse ideas"
          onClick={() => go(1)}
        />
      )}
      <div className="grid">
        {data.journeys.map((j) => {
          const n = done(data.logs, j.id);
          return (
            <section className="panel pad" key={j.id}>
              <Badge cat={j.cat} />
              <JourneyCard item={j} />
              <p>
                {n >= j.target
                  ? "Journey complete"
                  : j.paused
                    ? "Paused"
                    : j.next || "Ready for the next step"}
              </p>
              <button
                className="link"
                onClick={() => open({ type: "details", id: j.id })}
              >
                Open journey
                <ArrowRight size={16} />
              </button>
            </section>
          );
        })}
      </div>
    </div>
  );
}
export function JourneyView() {
  const { data, open, modal, update, close } = useApp();
  const j = data.journeys.find((x) => x.id === modal.id);
  const logs = data.logs.filter((x) => x.journey === j.id);
  const [remove, ask] = useState(false);
  if (remove)
    return (
      <Confirm
        label="Remove journey?"
        onConfirm={() => {
          update({
            journeys: data.journeys.filter((x) => x !== j),
            logs: data.logs.map((l) =>
              l.journey === j.id ? { ...l, journey: "" } : l,
            ),
          });
          close();
        }}
      >
        Your activity history will stay in your journal.
      </Confirm>
    );
  return (
    <Modal title={j.title}>
      <div className="stack">
        <img className="heroImage" src={cover(j.cat)} alt="" />
        <div className="line">
          <Badge cat={j.cat} />
          <small>
            {logs.length} of {j.target} steps · {duration(total(logs))}
          </small>
        </div>
        <progress value={Math.min(logs.length, j.target)} max={j.target} />
        <p>
          {logs.length >= j.target
            ? "Journey complete. Look back on what you did."
            : j.paused
              ? "Paused"
              : j.next
                ? "Next: " + j.next
                : "Choose your next step."}
        </p>
        <div className="row wrap">
          <button
            className="primary"
            onClick={() => open({ type: "log", journey: j })}
          >
            <Plus size={17} />
            Log a step
          </button>
          <button
            className="secondary"
            onClick={() => open({ type: "journey", journey: j })}
          >
            Edit
          </button>
          <button
            className="secondary"
            onClick={() =>
              update({
                journeys: data.journeys.map((x) =>
                  x === j ? { ...j, paused: !j.paused } : x,
                ),
              })
            }
          >
            {j.paused ? "Resume" : "Pause"}
          </button>
          <IconBtn
            label="Remove journey"
            icon={Trash2}
            onClick={() => ask(true)}
          />
        </div>
        {logs.length > 0 && <LogList logs={logs} />}
      </div>
    </Modal>
  );
}
export function JourneyForm() {
  const {
    data,
    update,
    modal: { journey: j, item },
    open,
    toast,
  } = useApp();
  const [cat, set] = useState(j?.cat || item?.cat || "Books");
  function save(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    if (!f.title.trim()) return toast("Give your journey a name.");
    const entry = {
      ...j,
      ...f,
      cat,
      id: j?.id || uid(),
      target: Number(f.target),
      source: item?.id || j?.source,
    };
    update({
      journeys: j
        ? data.journeys.map((x) => (x.id === j.id ? entry : x))
        : [entry, ...data.journeys],
    });
    open({ type: "details", id: entry.id });
  }
  return (
    <Modal title={j ? "Edit journey" : "New journey"}>
      <form onSubmit={save} className="stack">
        <label>
          Journey name
          <input
            name="title"
            required
            maxLength={80}
            defaultValue={j?.title || item?.action}
            placeholder="Read more biographies"
          />
        </label>
        <div className="pair">
          <label>
            Category
            <Category value={cat} onChange={set} />
          </label>
          <label>
            Steps to finish
            <input
              type="number"
              name="target"
              min="1"
              max="10000"
              required
              defaultValue={j?.target || (item ? 1 : 5)}
            />
          </label>
        </div>
        <small>One logged activity counts as one step.</small>
        <label>
          Next step
          <input
            name="next"
            maxLength={250}
            defaultValue={j?.next || item?.action}
            placeholder="Choose a title at the library"
          />
        </label>
        <button className="primary">
          {j ? "Save changes" : "Start journey"}
        </button>
      </form>
    </Modal>
  );
}

export function LogList({ logs, limit }) {
  const { data, open } = useApp();
  const items = logs || data.logs;
  const [count, setCount] = useState(limit || 10);
  if (!items.length)
    return (
      <Empty
        title="Nothing logged yet"
        text="A chapter, a conversation or a good break all count."
        action="Log an activity"
        onClick={() => open({ type: "log" })}
      />
    );
  return (
    <div className="panel logList">
      {items.slice(0, count).map((l) => (
        <button
          key={l.id}
          className="listItem"
          onClick={() => open({ type: "entry", id: l.id })}
        >
          <Thumbnail cat={l.cat} />
          <div>
            <strong>{l.title}</strong>
            <small>
              {prettyDay(l.date)} · {l.cat}
              {l.genre ? " · " + l.genre : ""}
              {l.minutes ? " · " + duration(l.minutes) : ""}
            </small>
          </div>
          <ChevronRight size={17} />
        </button>
      ))}
      {items.length > count && (
        <button className="link more" onClick={() => setCount(count + 10)}>
          Show more
        </button>
      )}
    </div>
  );
}
export function LogForm() {
  const {
    data,
    update,
    identity,
    modal: { entry, journey, item, minutes },
    open,
    toast,
    sample,
  } = useApp();
  const [cat, setCat] = useState(
    entry?.cat || journey?.cat || item?.cat || "Books",
  );
  const [jid, choose] = useState(entry?.journey || journey?.id || "");
  const linked = data.journeys.find((x) => x.id === jid);
  const [title, setTitle] = useState(entry?.title || item?.title || "");
  function save(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    if (!title.trim()) return toast("Add an activity title.");
    const log = {
      ...entry,
      source: item?.id || entry?.source || linked?.source,
      date: f.date,
      title: title.trim(),
      journey: jid,
      cat,
      id: entry?.id || uid(),
      minutes: Number(f.minutes),
      note: f.note.trim(),
      genre: f.genre?.trim() || "",
    };
    if (entry && (entry.note !== log.note || entry.title !== log.title))
      delete log.recall;
    const logs = [log, ...data.logs.filter((x) => x.id !== log.id)].sort(
      (a, b) => b.date.localeCompare(a.date),
    );
    const journeys = data.journeys.map((j) =>
      j === linked ? { ...j, next: f.next.trim() } : j,
    );
    update({ logs, journeys });
    open({ type: "entry", id: log.id, saved: true });
  }
  return (
    <Modal title={entry ? "Edit activity" : "Log activity"}>
      <form className="stack" onSubmit={save}>
        {sample && (
          <small className="notice">
            Demo profile · Changes stay in this example.
          </small>
        )}
        <label>
          What did you do?
          <input
            name="title"
            required
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="A book, a film, a practice session…"
          />
        </label>
        <div className="pair">
          <label>
            Category
            <Category
              value={cat}
              onChange={(x) => {
                setCat(x);
                choose("");
              }}
            />
          </label>
          <label>
            Journey
            <select
              aria-label="Journey"
              value={jid}
              onChange={(e) => {
                const id = e.target.value;
                choose(id);
                if (id) setCat(data.journeys.find((j) => j.id === id).cat);
              }}
            >
              <option value="">No journey</option>
              {data.journeys.map((j) => (
                <option value={j.id} key={j.id}>
                  {j.title}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="pair">
          <label>
            Date
            <input
              type="date"
              name="date"
              required
              max={dayKey()}
              defaultValue={entry?.date || dayKey()}
            />
          </label>
          <label>
            Minutes (optional)
            <input
              type="number"
              min="1"
              max="1440"
              name="minutes"
              defaultValue={entry?.minutes || minutes || item?.minutes || ""}
              placeholder="20"
            />
          </label>
        </div>
        {["Books", "Films"].includes(cat) && (
          <label>
            Genre (optional)
            <input
              name="genre"
              maxLength={36}
              defaultValue={entry?.genre}
              placeholder="Fiction, history, comedy…"
            />
          </label>
        )}
        <label>
          Private reflection
          <textarea
            name="note"
            rows="3"
            maxLength={1200}
            defaultValue={entry?.note}
            placeholder={
              item?.question ||
              "What stuck with you? Add a thought to revisit later."
            }
          />
        </label>
        {linked && (
          <label>
            Next step for this journey
            <input
              key={jid}
              name="next"
              placeholder="What will you do next?"
              maxLength={250}
              defaultValue={linked.next}
            />
          </label>
        )}
        <div className="line">
          <small>
            <LockKeyhole size={14} />
            {identity ? "Private to my account" : "This browser only"}
          </small>
          <button className="primary">Save activity</button>
        </div>
      </form>
    </Modal>
  );
}
export function LogDetail() {
  const { data, modal, open, close, update, sample } = useApp();
  const x = data.logs.find((y) => y.id === modal.id);
  const j = data.journeys.find((y) => y.id === x.journey);
  const [ask, setAsk] = useState(false);
  if (ask)
    return (
      <Confirm
        label="Delete activity?"
        onConfirm={() => {
          update({ logs: data.logs.filter((l) => l !== x) });
          close();
        }}
      >
        This removes your private record and updates your progress. Separate
        circle posts are unchanged.
      </Confirm>
    );
  return (
    <Modal title={modal.saved ? "Activity saved" : "Activity"}>
      <div className="stack">
        <div className="line">
          <Badge cat={x.cat} />
          <small>
            {prettyDay(x.date)} {x.minutes ? duration(x.minutes) : ""} {x.genre}
          </small>
        </div>
        <h2>{x.title}</h2>
        {j && <JourneyCard item={j} />}
        {x.note && (
          <>
            <small>
              <LockKeyhole size={14} />
              Private reflection
            </small>
            <p>{x.note}</p>
          </>
        )}
        {x.recall && (
          <>
            <h3>From memory</h3>
            <p>{x.recall}</p>
          </>
        )}
        {x.note && !x.recall && (
          <small>
            {x.date < dayKey()
              ? "Ready for recall practice."
              : "Come back tomorrow to try recalling this."}
          </small>
        )}
        {!sample && (
          <button
            className="secondary"
            onClick={() => open({ type: "room", entry: x })}
          >
            <Share2 size={16} />
            Prepare a circle check-in
          </button>
        )}
        <div className="line">
          <div className="row">
            <IconBtn
              icon={PenLine}
              label="Edit activity"
              onClick={() => open({ type: "log", entry: x })}
            />
            <IconBtn
              icon={Trash2}
              label="Delete activity"
              onClick={() => setAsk(true)}
            />
          </div>
          <button className="primary" onClick={close}>
            Done
          </button>
        </div>
      </div>
    </Modal>
  );
}
export function Recall() {
  const { modal, data, update, close } = useApp();
  const x = data.logs.find((l) => l.id === modal.id);
  const [answer, set] = useState(""),
    [show, reveal] = useState(false);
  return (
    <Modal title="Recall practice">
      <div className="stack">
        <Badge cat={x.cat} />
        <h2>{x.title}</h2>
        <p>
          Without looking, what can you remember or explain in your own words?
        </p>
        <textarea
          aria-label="What I remember"
          value={answer}
          disabled={show}
          onChange={(e) => set(e.target.value)}
          maxLength={1200}
          rows="4"
        />
        {!show ? (
          <button
            disabled={!answer.trim()}
            className="primary"
            onClick={() => reveal(true)}
          >
            Compare with my note
          </button>
        ) : (
          <>
            <h3>Original reflection</h3>
            <p>{x.note}</p>
            <button
              className="primary"
              onClick={() => {
                update({
                  logs: data.logs.map((l) =>
                    l === x ? { ...l, recall: answer } : l,
                  ),
                });
                close();
              }}
            >
              Save alongside note
            </button>
          </>
        )}
      </div>
    </Modal>
  );
}
export function Reminders() {
  const { data, open } = useApp();
  const active = data.journeys.filter(
    (j) => j.next && !j.paused && done(data.logs, j.id) < j.target,
  );
  return (
    <Modal title="Check-ins">
      <div className="stack">
        <RevisitCard />
        {active.map((j) => (
          <button
            className="listItem"
            key={j.id}
            onClick={() => open({ type: "details", id: j.id })}
          >
            <Thumbnail cat={j.cat} />
            <div>
              <strong>{j.title}</strong>
              <small>{j.next}</small>
            </div>
            <ChevronRight size={15} />
          </button>
        ))}
        <button className="secondary" onClick={() => open({ type: "review" })}>
          Review the week
        </button>
      </div>
    </Modal>
  );
}

export function Progress() {
  const { data, open } = useApp();
  const [offset, set] = useState(0);
  const { days, items, minutes } = report(data.logs, offset);
  const cats = categories
    .map((cat) => [cat, items.filter((l) => l.cat === cat)])
    .filter(([, list]) => list.length);
  const from = days[0].date,
    to = days.at(-1).date;
  const past = Object.entries(data.reviews).sort(([a], [b]) =>
    b.localeCompare(a),
  );
  return (
    <div className="stack">
      <div className="line wrap">
        <h1>Progress</h1>
        <div className="row">
          <IconBtn
            label="Previous week"
            icon={ChevronLeft}
            onClick={() => set(offset - 1)}
          />
          {prettyDay(from)} – {prettyDay(to)}
          <IconBtn
            label="Next week"
            icon={ChevronRight}
            disabled={!offset}
            onClick={() => set(offset + 1)}
          />
        </div>
      </div>
      <div className="two">
        <Weekly key={offset} offset={offset} />
        <section className="panel pad">
          <Title>Where your time went</Title>
          <p>
            {items.length} activities · {items.filter((l) => l.recall).length}{" "}
            revisited
          </p>
          {cats.map(([cat, list]) => (
            <div key={cat} className="spread">
              <Badge cat={cat} />
              <progress max={minutes || 1} value={total(list)} />
              <small>{duration(total(list))}</small>
            </div>
          ))}
          {!items.length && <p>No activities in this period.</p>}
        </section>
      </div>
      <p className="muted">
        Only time you log is counted. Minutes measure time, not mastery.
      </p>
      <RevisitCard />
      <Title>Activity history</Title>
      <LogList logs={items.slice().reverse()} />
      {past.length > 0 && <Title>Past reflections</Title>}
      {past.map(([date, x]) => (
        <section className="panel pad" key={date}>
          <small>Week ending {prettyDay(date)}</small>
          <p>{x.thought}</p>
          <strong>Next: {x.next}</strong>
        </section>
      ))}
    </div>
  );
}
export function Review() {
  const { data, modal, close, update, toast } = useApp();
  const { days, minutes, items, active } = report(data.logs, modal.offset);
  const end = days.at(-1).date;
  const review = data.reviews[end];
  function save(e) {
    e.preventDefault();
    const { thought, next } = Object.fromEntries(new FormData(e.target));
    if (!thought.trim() || !next.trim())
      return toast("Complete both reflections.");
    update({ reviews: { ...data.reviews, [end]: { thought, next } } });
    close();
    toast("Review saved in Progress");
  }
  return (
    <Modal title="Weekly review">
      <form onSubmit={save} className="stack">
        <p>
          {prettyDay(days[0].date)} – {prettyDay(end)} · {duration(minutes)} ·{" "}
          {active} active days
        </p>
        {items.length > 0 && (
          <small>{items.map((x) => x.title).join(" · ")}</small>
        )}
        <label>
          What felt worthwhile?
          <textarea
            rows="4"
            required
            name="thought"
            maxLength={700}
            defaultValue={review?.thought}
          />
        </label>
        <label>
          One thing to try next week
          <input
            required
            name="next"
            maxLength={180}
            defaultValue={review?.next}
          />
        </label>
        <button className="primary">Save review</button>
      </form>
    </Modal>
  );
}
export function Profile() {
  const { data, open, sample, start, go } = useApp();
  const [cat, set] = useState("All");
  const cats = categories.filter((c) => data.logs.some((l) => l.cat === c));
  return (
    <div className="stack">
      <section className="panel profile">
        <div className="profileCover" />
        <div className="pad">
          <div className="line">
            <Avatar id={data.avatar} name={data.name} size={88} />
            <button
              className="secondary"
              onClick={() => open({ type: "profile" })}
            >
              Edit profile
            </button>
          </div>
          <h1>{data.name}</h1>
          <p>{data.bio}</p>
          <small>
            {data.logs.length} activities · {duration(total(data.logs))} logged
            · {data.journeys.length} journeys
          </small>
          {sample && (
            <button className="link" onClick={start}>
              Start your own profile <ArrowRight size={16} />
            </button>
          )}
        </div>
      </section>
      <Title action="View journeys" onClick={() => go(2)}>
        My collections
      </Title>
      <div className="chips">
        {["All", ...cats].map((c) => (
          <button key={c} aria-pressed={cat === c} onClick={() => set(c)}>
            {c} · {data.logs.filter((l) => c === "All" || l.cat === c).length}
          </button>
        ))}
      </div>
      <LogList
        key={cat}
        logs={data.logs.filter((l) => cat === "All" || l.cat === cat)}
      />
    </div>
  );
}
function download(data) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "brainbook-" + dayKey() + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
export function ProfileForm() {
  const {
    data,
    cloud,
    identity,
    modal,
    close,
    open,
    swap,
    update,
    sample,
    toast,
    start,
  } = useApp();
  const fresh = modal.fresh,
    settings = modal.type === "settings";
  const d = fresh ? blank() : data;
  const [avatar, set] = useState(d.avatar);
  const existing = useApp().hasPersonal && sample;
  if (fresh && existing)
    return (
      <Modal title="Your journal is here">
        <p>Leave the demo and return to your own progress on this device.</p>
        <button className="primary" onClick={() => swap(false)}>
          Return to my profile
        </button>
      </Modal>
    );
  function save(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    if (!f.name.trim()) return toast("Enter a display name.");
    const values = {
      name: f.name.trim(),
      bio: f.bio.trim(),
      avatar,
      goal: Number(f.goal),
    };
    if (fresh) swap(false, { ...d, ...values });
    else {
      update(values);
      close();
      toast("Profile saved");
    }
  }
  return (
    <Modal
      title={
        fresh ? "Start your Brainbook" : settings ? "Settings" : "Edit profile"
      }
    >
      <form className="stack" onSubmit={save}>
        {fresh && (
          <p>
            Start with a clean journal. Your activities and notes are private to
            this browser. Clearing its data will erase them.
          </p>
        )}
        <label>
          Display name
          <input
            required
            name="name"
            defaultValue={d.name}
            maxLength={30}
            placeholder="Your first name or nickname"
          />
        </label>
        <div className="avatars">
          {[-1, 0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <button
              type="button"
              aria-pressed={avatar === i}
              key={i}
              aria-label={i < 0 ? "Initials" : "Portrait " + (i + 1)}
              onClick={() => set(i)}
            >
              <Avatar id={i} name={d.name} size={33} />
            </button>
          ))}
        </div>
        <label>
          About me
          <input
            maxLength={150}
            name="bio"
            defaultValue={d.bio}
            placeholder="What are you curious about?"
          />
        </label>
        <label>
          Seven-day time goal in minutes
          <input
            required
            type="number"
            name="goal"
            min="1"
            max="10080"
            defaultValue={d.goal}
          />
        </label>
        <button className="primary">
          {fresh ? "Create my profile" : "Save profile"}
        </button>
      </form>
      {!fresh && (
        <div className="stack settings">
          <small>
            {identity
              ? "Private to your cloud account."
              : "Private to this browser. Export a copy before clearing site data."}
            Circle messages are stored separately.
          </small>
          <button className="link" onClick={() => download(data)}>
            <Download size={17} />
            Export {sample ? "demo" : "personal"} journal
          </button>
          {data.hidden.length > 0 && (
            <button
              className="link"
              onClick={() => {
                update({ hidden: [] });
                toast("Posts restored");
              }}
            >
              Restore hidden posts
            </button>
          )}
          {(cloud.enabled || cloud.offline) && (
            <button className="link" onClick={() => open({ type: "account" })}>
              {identity
                ? "Manage @" + cloud.user.handle
                : "Sign in or create an account"}
            </button>
          )}
          {!identity && (
            <button
              className="link"
              onClick={sample ? start : () => swap(true)}
            >
              {sample
                ? existing
                  ? "Return to my profile"
                  : "Start my own profile"
                : "Explore demo profile"}
            </button>
          )}
          <a href="/vision.html" target="_blank" rel="noreferrer">
            The Brainbook vision <ArrowUpRight size={15} />
          </a>
        </div>
      )}
    </Modal>
  );
}

export function TimerView() {
  const { timer, setTimer, open, close } = useApp();
  const [minutes, set] = useState(25);
  const [now, tick] = useState(Date.now);
  const delta = timer ? Math.ceil((timer.end - now) / 1000) : minutes * 60;
  const left = Math.max(0, delta);
  useEffect(() => {
    const i = setInterval(() => tick(Date.now()), 500);
    return () => clearInterval(i);
  }, []);
  return (
    <Modal title="Focus timer">
      <div className="stack">
        <div className="clock">
          {String(Math.floor(left / 60)).padStart(2, "0")}:
          {String(left % 60).padStart(2, "0")}
        </div>
        {!timer ? (
          <>
            <div className="chips">
              {[5, 15, 25, 45, 60].map((m) => (
                <button
                  key={m}
                  aria-pressed={minutes === m}
                  onClick={() => set(m)}
                >
                  {m} min
                </button>
              ))}
            </div>
            <button
              className="primary"
              onClick={() =>
                setTimer({ minutes, end: Date.now() + minutes * 60000 })
              }
            >
              <Play size={17} />
              Start focus
            </button>
          </>
        ) : (
          <>
            <p>
              {left
                ? "Close this panel and focus. Return via the timer to log your session."
                : "Session complete. Take a break or log what you did."}
            </p>
            <button
              className="primary"
              onClick={() => {
                setTimer(null);
                open({
                  type: "log",
                  minutes: Math.max(0, Math.round(timer.minutes - left / 60)),
                });
              }}
            >
              Finish and log
            </button>
            <button
              className="secondary"
              onClick={() => {
                setTimer(null);
                close();
              }}
            >
              Discard timer
            </button>
          </>
        )}
      </div>
    </Modal>
  );
}
