import { practice } from "./library.js";
export const dayKey = (offset = 0, now = new Date()) => {
  const d = new Date(now);
  d.setDate(d.getDate() + offset);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
};
export const prettyDay = (date) =>
  new Date(date + "T12:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
export const duration = (mins) =>
  [
    mins >= 60 ? Math.floor(mins / 60) + "h" : "",
    mins % 60 || mins === 0 ? (mins % 60) + "m" : "",
  ]
    .filter(Boolean)
    .join(" ");
export const uid = () => crypto.randomUUID();
export const categories = [
  "Books",
  "Art",
  "Science",
  "Sports",
  "Finance",
  "Films",
  "Places",
  "Social science",
  "Projects",
  "People",
  "Rest",
  "Other",
  "Communication",
  "Civics",
  "Self-care",
  "Learning",
  "Digital life",
  "Careers",
  "Environment",
  "Languages",
];
export const artwork = [
  "books",
  "photo",
  "science",
  "sports",
  "finance",
  "film",
  "places",
  "places",
  "science",
  "books",
  "banner",
  "banner",
  "books",
  "places",
  "banner",
  "books",
  "science",
  "finance",
  "sports",
  "places",
];
export const cover = (cat) =>
  "/art/" + (artwork[categories.indexOf(cat)] || "banner") + ".jpg";
export function report(logs, offset = 0, now = new Date()) {
  const start = offset * 7 - 6;
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = dayKey(start + i, now);
    const items = logs.filter((l) => l.date === date);
    return { date, items, minutes: total(items) };
  });
  const items = days.flatMap((d) => d.items);
  return {
    days,
    items,
    minutes: total(items),
    active: days.filter((d) => d.items.length).length,
  };
}
export const total = (items) =>
  items.reduce((a, b) => a + Number(b.minutes), 0);
export const done = (logs, id) => logs.filter((l) => l.journey === id).length;
export const dueLogs = (logs) =>
  logs.filter((l) => l.note && l.date < dayKey() && !l.recall);
export const blank = () => ({
  name: "",
  bio: "",
  goal: 300,
  avatar: -1,
  logs: [],
  journeys: [],
  stars: [],
  likes: [],
  comments: {},
  reviews: {},
  hidden: [],
});
export const groups = [
  { id: "studio", name: "Creative Club", cat: "Art", avatars: [1, 3, 7, 2] },
  { id: "read", name: "The Reading Room", cat: "Books", avatars: [2, 7, 5, 8] },
  { id: "run", name: "Run Together", cat: "Sports", avatars: [4, 6, 2, 0] },
];
export const examples = [
  {
    id: "art",
    name: "Ananya Rao",
    avatar: 1,
    group: "studio",
    time: "2h ago",
    cat: "Art",
    title: "Day 12 of urban sketching",
    text: "Finally tried painting without a pencil outline. The lines are a little wonky, but the street feels so much more alive.",
    minutes: 45,
    image: "/art/photo.jpg",
    alt: "Open sketchbook with a watercolor of a corner café",
    likes: 24,
    comments: [
      ["Dev Patel", "Love the way the reds lead you down the street.", 7],
      ["Maya Chen", "I’m going to try this on my walk tomorrow!", 3],
    ],
    action: "Paint a street without a pencil outline",
  },
  {
    id: "reader",
    name: "Noah Ellis",
    avatar: 2,
    group: "read",
    time: "4h ago",
    cat: "Books",
    title: "The Psychology of Money",
    text: "One chapter in and I’m already thinking about how differently my parents and I define “enough”. Asked them over dinner.",
    minutes: 25,
    likes: 13,
    comments: [
      ["Nisha Roy", "Adding that question to our Friday discussion.", 8],
    ],
    action: "Ask someone what “enough” means to them",
  },
  {
    id: "race",
    name: "Kabir Shah",
    avatar: 4,
    group: "run",
    time: "Yesterday",
    cat: "Sports",
    title: "My first 5K without a break",
    text: "Slowed down for the first kilometre and had enough left to finish with a smile.",
    minutes: 34,
    image: "/art/sports.jpg",
    alt: "Runner on an outdoor track",
    likes: 17,
    comments: [],
    action: "Try a slower first kilometre",
  },
  {
    id: "film",
    name: "Maya Chen",
    avatar: 3,
    group: "studio",
    time: "Yesterday",
    cat: "Films",
    title: "A film in five colours",
    text: "Paused five scenes and mixed a paint swatch for each. Never noticed how much a room’s colour can tell you about a character.",
    minutes: 20,
    likes: 9,
    comments: [],
    action: "Find five colours in a film",
  },
];
const legacyIdeas = [
  [
    "Art",
    "Sketch your neighbourhood",
    15,
    "Sit at a window. Draw one building with a pen. Leave the wobbly lines in.",
    "What did drawing make you notice?",
  ],
  [
    "Science",
    "Map the night sky",
    20,
    "Find three bright stars from one spot. Sketch their positions and check again an hour later.",
    "How did their positions change?",
  ],
  [
    "Books",
    "Remember one chapter",
    15,
    "Read a few pages, close the book and explain one idea in two sentences.",
    "Where could you use this idea?",
  ],
  [
    "Finance",
    "Follow one expense",
    10,
    "Pick a small recurring purchase. Work out its cost over a year on paper. Keep the figures private.",
    "Was it worth it to you?",
  ],
  [
    "Films",
    "See through the lens",
    20,
    "Replay the opening scene of a favourite film on mute. Watch for changes of light and framing.",
    "What did you learn without dialogue?",
  ],
  [
    "Sports",
    "Find your pace",
    15,
    "Choose a comfortable walk or run. Pay attention to how your pace changes.",
    "What felt sustainable?",
  ],
  [
    "Social science",
    "One place, two stories",
    30,
    "Ask two friends about the same neighbourhood. Compare what they remember without recording names.",
    "What shaped the difference?",
  ],
  [
    "Rest",
    "A walk without a goal",
    10,
    "Leave your headphones behind and take a familiar route. Stop wherever you like.",
    "What would you like to remember?",
  ],
].map(([cat, title, minutes, text, question], i) => ({
  id: "idea" + i,
  cat,
  title,
  minutes,
  text,
  question,
  action: title,
}));
export const ideas = [...practice, ...legacyIdeas];
export function demo() {
  const journeys = [
    ["reading", "Read 12 books", "Books", 12, "Pick a short novel"],
    ["sketch", "Urban sketching", "Art", 30, "Sketch a shopfront"],
    ["fit", "Run my first 5K", "Sports", 10, "Try a relaxed run"],
  ].map(([id, title, cat, target, next]) => ({ id, title, cat, target, next }));
  const logs = [
    [
      "The Alchemist",
      25,
      "reading",
      "A recurring dream sets the journey in motion.",
      "Fiction",
    ],
    ["Park bench sketch", 60, "sketch", "I used one line for the whole bench."],
    [
      "Easy run by the lake",
      35,
      "fit",
      "Going slower helped me settle into a rhythm.",
    ],
    [
      "The Great Gatsby",
      90,
      "reading",
      "The green light felt different at the end.",
      "Fiction",
    ],
    [
      "Watercolour shadows",
      45,
      "sketch",
      "Mixing purple made the shadows warmer.",
    ],
    ["Morning intervals", 50, "fit", ""],
    [
      "A city in pen",
      75,
      "sketch",
      "It was easier to work from the skyline down.",
    ],
    ["The Little Prince", 55, "reading", "", "Fiction"],
    ["Train station", 40, "sketch"],
    ["Stair sprints", 15, "fit"],
    ["Norwegian Wood", 60, "reading", "", "Fiction"],
    ["Window light", 35, "sketch"],
    ["Lunch walk", 25, "fit"],
    ["The White Tiger", 90, "reading", "", "Fiction"],
    ["Cafe at noon", 30, "sketch"],
    ["Light studies", 40, "sketch"],
    ["The Hobbit", 85, "reading", "", "Fantasy"],
    ["Train in ink", 30, "sketch"],
    ["Leaves", 25, "sketch"],
    ["Monsoon", 45, "sketch"],
    ["Blue doors", 20, "sketch"],
    ["Bridge study", 45, "sketch"],
  ].map(([title, minutes, journey, note = "", genre = ""], i) => ({
    id: "log" + i,
    title,
    minutes,
    journey,
    cat: journeys.find((j) => j.id === journey).cat,
    note,
    genre,
    date: dayKey(-i),
  }));
  return {
    ...blank(),
    name: "Aarav",
    bio: "Reading fiction, sketching streets and learning to run.",
    goal: 480,
    avatar: 0,
    logs,
    journeys,
  };
}
export function dailyIdea(day, logs) {
  const tried = new Set(logs.map((l) => l.source));
  const start = (Math.floor(Date.parse(day) / 86400000) * 19) % ideas.length;
  for (let step = 0; step < ideas.length; step++) {
    const idea = ideas[(start + step) % ideas.length];
    if (!tried.has(idea.id)) return idea;
  }
  return ideas[start];
}
