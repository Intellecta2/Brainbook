import React, { useState } from "react";
import {
  ArrowRight,
  Bookmark,
  Heart,
  MessageCircle,
  Clock3,
  Ellipsis,
  Plus,
  Sun,
  ArrowUpRight,
  Send,
  ChevronRight,
  SlidersHorizontal,
  CheckCheck,
  EyeOff,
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
} from "./ui";
import { duration, ideas, examples, groups, done, cover } from "./model";
import { Weekly, JourneyCard, LogList, RevisitCard } from "./personal";
import { RoomList } from "./circles";

const toggle = (arr, item) =>
  arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item];

function Save({ item }) {
  const { data, update, toast } = useApp();
  const saved = data.stars.includes(item.id);
  return (
    <IconBtn
      icon={Bookmark}
      label={saved ? "Remove from saved" : "Save for later"}
      aria-pressed={saved}
      onClick={() => {
        update({ stars: toggle(data.stars, item.id) });
        toast(saved ? "Removed from saved" : "Saved for later");
      }}
    />
  );
}
function Try({ item }) {
  const { open, data } = useApp();
  const journey = data.journeys.find((j) => j.source === item.id);
  return (
    <button
      className="link"
      onClick={() =>
        open(
          journey
            ? { type: "details", id: journey.id }
            : { type: "journey", item },
        )
      }
    >
      {journey ? "View journey" : "Try this"}
      <ArrowUpRight size={16} />
    </button>
  );
}

export function Post({ item, detail = false }) {
  const { data, open, update, selectCircle, close, toast } = useApp();
  const [reply, setReply] = useState("");
  const [options, show] = useState(false);
  const liked = data.likes.includes(item.id);
  const replies = data.comments[item.id] || [];
  const group = groups.find((g) => g.id === item.group);
  const view = () => open({ type: "post", item });
  const respond = (e) => {
    e.preventDefault();
    if (!reply.trim()) return;
    update({
      comments: { ...data.comments, [item.id]: [...replies, reply.trim()] },
    });
    setReply("");
    toast("Saved to demo thread");
  };
  return (
    <article className={detail ? "post" : "panel post"}>
      <div className="line">
        <button className="author" onClick={() => selectCircle(group)}>
          <Avatar id={item.avatar} size={44} />
          <div>
            <strong>{item.name}</strong>
            <small>
              {group.name} <b>·</b> {item.time}
            </small>
          </div>
        </button>
        <div className="row">
          <Badge cat={item.cat} />
          <IconBtn
            icon={Ellipsis}
            label="More options"
            aria-expanded={options}
            onClick={() => show(!options)}
          />
        </div>
      </div>
      {options && (
        <div className="options">
          <button
            onClick={() => {
              update({ hidden: [...data.hidden, item.id] });
              show(false);
              close();
              toast("Hidden from feed. Restore in Settings.");
            }}
          >
            <EyeOff size={16} /> Hide from feed
          </button>
          <button onClick={() => selectCircle(group)}>Visit circle</button>
        </div>
      )}
      <button className="postTitle" onClick={view}>
        {item.title}
      </button>
      <p>{item.text}</p>
      {item.image && (
        <button
          className="postPhoto"
          onClick={view}
          aria-label="View full post"
        >
          <img src={item.image} alt={item.alt} />
          <span>
            <Clock3 size={14} />
            {duration(item.minutes)}
          </span>
        </button>
      )}
      <div className="postBar">
        <button
          aria-label="Encourage"
          aria-pressed={liked}
          onClick={() => update({ likes: toggle(data.likes, item.id) })}
        >
          <Heart size={20} />
          {item.likes + Number(liked)}
        </button>
        <button aria-label="Comments" onClick={view}>
          <MessageCircle size={20} />
          {item.comments.length + replies.length}
        </button>
        <Save item={item} />
        <Try item={item} />
      </div>
      {detail && (
        <div className="stack">
          {[
            ...item.comments,
            ...replies.map((r) => [data.name, r, data.avatar]),
          ].map(([name, text, id], i) => (
            <div className="row reply" key={i}>
              <Avatar id={id} size={32} name={name} />
              <div>
                <strong>{name}</strong>
                <p>{text}</p>
              </div>
            </div>
          ))}
          <form className="row" onSubmit={respond}>
            <input
              aria-label="Demo comment"
              value={reply}
              placeholder="Add a demo comment"
              onChange={(e) => setReply(e.target.value)}
              maxLength={250}
            />
            <button aria-label="Add comment" className="primary">
              <Send size={17} />
            </button>
          </form>
          <small>This sample thread stays on this device.</small>
        </div>
      )}
    </article>
  );
}
export function PostDialog() {
  const {
    modal: { item },
    open,
  } = useApp();
  if (item.name)
    return (
      <Modal title="Sample check-in">
        <Post detail item={item} />
      </Modal>
    );
  return (
    <Modal title={item.title}>
      <div className="stack">
        <img className="heroImage" src={cover(item.cat)} alt="" />
        <div className="line">
          <Badge cat={item.cat} />
          <small>{item.minutes} min</small>
          <Save item={item} />
        </div>
        <p>{item.text}</p>
        <h3>{item.question}</h3>
        <Try item={item} />
        <button className="primary" onClick={() => open({ type: "log", item })}>
          Log this activity
        </button>
      </div>
    </Modal>
  );
}

function Banner() {
  const { data, go, open, day } = useApp();
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
  const active = data.journeys.find(
    (j) => !j.paused && done(data.logs, j.id) < j.target,
  );
  const date = new Date(day + "T12:00:00").toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  return (
    <section className="banner">
      <div className="date">
        <Sun size={16} />
        {date}
      </div>
      <h1>
        Good {greeting}, {data.name.split(" ")[0]}.
      </h1>
      <p>What would you like to make time for today?</p>
      <button
        className="white"
        onClick={() =>
          active ? open({ type: "details", id: active.id }) : go(1)
        }
      >
        {active ? "Continue journey" : "Discover ideas"}{" "}
        <ArrowRight size={16} />
      </button>
    </section>
  );
}
function IdeaCard({ item }) {
  const { open } = useApp();
  const view = () => open({ type: "post", item });
  return (
    <article className="panel idea">
      <button aria-label={item.title} onClick={view}>
        <img src={cover(item.cat)} alt="" />
      </button>
      <div>
        <div className="line">
          <Badge cat={item.cat} />
          <Save item={item} />
        </div>
        <button onClick={view}>
          <h3>{item.title}</h3>
        </button>
        <p>{item.text}</p>
        <div className="line">
          <small>
            <Clock3 size={14} /> {item.minutes} min
          </small>
          <Try item={item} />
        </div>
      </div>
    </article>
  );
}
export function Home() {
  const { go, data, sample, open } = useApp();
  const [feed, setFeed] = useState(0);
  const [filter, filterBy] = useState("All");
  const [filters, setFilters] = useState(false);
  const items = examples.filter(
    (e) =>
      !data.hidden.includes(e.id) && (filter === "All" || filter === e.cat),
  );
  const active = data.journeys.filter(
    (j) => !j.paused && done(data.logs, j.id) < j.target,
  );
  return (
    <div className="columns">
      <section className="stream">
        <Banner />
        <div className="mobileWeekly">
          <Weekly compact />
        </div>
        <div className="tabs">
          {["Circle feed", "My activity"].map((t, i) => (
            <button
              key={i}
              aria-pressed={i === feed}
              onClick={() => setFeed(i)}
            >
              {t}
            </button>
          ))}
          {sample && !feed ? (
            <IconBtn
              label="Filter feed"
              icon={SlidersHorizontal}
              size={18}
              aria-pressed={filters}
              onClick={() => setFilters(!filters)}
            />
          ) : (
            <button className="link" onClick={() => open({ type: "log" })}>
              <Plus size={17} /> Log
            </button>
          )}
        </div>
        {feed ? (
          <LogList limit={5} />
        ) : sample ? (
          <div className="stack">
            {(filters || filter !== "All") && (
              <Category all value={filter} onChange={filterBy} />
            )}
            {items.map((item) => (
              <Post item={item} key={item.id} />
            ))}
            {!items.length && (
              <Empty
                title="No updates here"
                text="Try another category or restore hidden posts in Settings."
                action="All categories"
                onClick={() => filterBy("All")}
              />
            )}
            <div className="caught">
              <CheckCheck size={22} />
              You’re all caught up.
            </div>
          </div>
        ) : (
          <div className="stack">
            <RoomList home />
            <Title action="Discover more" onClick={() => go(1)}>
              An idea for today
            </Title>
            <IdeaCard item={ideas[new Date().getDate() % ideas.length]} />
          </div>
        )}
      </section>
      <aside className="stack rail">
        <Weekly />
        <section className="panel pad">
          <Title action="View all" onClick={() => go(2)}>
            Active journeys
          </Title>
          {active.slice(0, 3).map((j) => (
            <JourneyCard key={j.id} item={j} />
          ))}
          <button
            className="addJourney"
            onClick={() => open({ type: "journey" })}
          >
            <Plus size={16} />
            New journey
          </button>
        </section>
        <RevisitCard />
      </aside>
    </div>
  );
}

export function Discover() {
  const [cat, select] = useState("All");
  const [quick, setQuick] = useState(false);
  const visible = ideas.filter(
    (i) => (cat === "All" || cat === i.cat) && (!quick || i.minutes <= 15),
  );
  return (
    <div className="stack">
      <h1>Discover</h1>
      <p>Pick a small activity to try away from the feed.</p>
      <div className="chips">
        {["All", ...ideas.map((i) => i.cat)].map((c) => (
          <button key={c} aria-pressed={cat === c} onClick={() => select(c)}>
            {c}
          </button>
        ))}
        <button aria-pressed={quick} onClick={() => setQuick(!quick)}>
          <Clock3 size={15} />
          15 min or less
        </button>
      </div>
      <div className="grid">
        {visible.map((i) => (
          <IdeaCard key={i.id} item={i} />
        ))}
      </div>
      {!visible.length && (
        <Empty
          title="No short activities in this topic"
          action="Show all lengths"
          onClick={() => setQuick(false)}
        />
      )}
    </div>
  );
}
export function Saved() {
  const { data, go } = useApp();
  const saved = data.stars
    .map((id) => [...ideas, ...examples].find((x) => x.id === id))
    .filter(Boolean);
  return (
    <div className="stack narrow">
      <h1>Saved</h1>
      {saved.length ? (
        saved.map((i) =>
          i.name ? (
            <Post key={i.id} item={i} />
          ) : (
            <IdeaCard key={i.id} item={i} />
          ),
        )
      ) : (
        <Empty
          title="Keep an idea for later"
          text="Bookmark a post or activity and it will appear here."
          action="Explore ideas"
          onClick={() => go(1)}
        />
      )}
    </div>
  );
}

export function SearchView() {
  const [q, set] = useState("");
  const { open, data, sample } = useApp();
  const all = [
    ...data.journeys.map((x) => [x, "details", "Journey"]),
    ...data.logs.map((x) => [x, "entry", "Activity"]),
    ...ideas.map((i) => [i, "post", "Idea"]),
    ...(sample ? examples.map((i) => [i, "post", i.name]) : []),
  ];
  const matches = all.filter(([x, , label]) =>
    [x.title, x.cat, x.text, x.genre, label]
      .join(" ")
      .toLowerCase()
      .includes(q.trim().toLowerCase()),
  );
  return (
    <Modal title="Search Brainbook">
      <input
        autoFocus
        type="search"
        placeholder="Try a topic, book or journey"
        aria-label="Search"
        value={q}
        onChange={(e) => set(e.target.value)}
      />
      {matches.slice(0, 20).map(([x, type, label]) => (
        <button
          className="listItem"
          key={x.id}
          onClick={() => open({ type, item: x, id: x.id })}
        >
          <Thumbnail cat={x.cat} />
          <div>
            <strong>{x.title}</strong>
            <small>
              {label} · {x.cat}
            </small>
          </div>
          <ChevronRight size={17} />
        </button>
      ))}
      {!matches.length && <p>No matches. Try another title or topic.</p>}
    </Modal>
  );
}
