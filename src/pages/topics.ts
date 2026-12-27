/** To translate a topic, add it to src/i18n/topics.ts. Until then it is only in English. */
export interface Topic {
  slug: string;
  name: string;
  /** Page heading and search title. */
  heading: string;
  description: string;
  intro: string;
  /** Curated picks, in reading order, with why each one earns its place. */
  books: { slug: string; note: string }[];
}

export const TOPICS: Topic[] = [
  {
    slug: "prioritization",
    name: "Prioritization",
    heading: "Prioritization Frameworks From the Best Books",
    description:
      "Practical prioritization frameworks from Essentialism, Eat That Frog, Getting Things Done and more, with a structured summary of each book.",
    intro:
      "Prioritizing is mostly deciding what not to do. These books attack the problem at different levels: choosing what deserves a place in your life, picking today's most important task, and cutting steps that should not exist at all.",
    books: [
      { slug: "essentialism", note: "Start here if you have too many commitments. It gives you a filter for saying no before anything reaches a to-do list." },
      { slug: "eat-that-frog", note: "The most direct answer to “what should I do first today?”: rank tasks by consequence, then do the hardest important one." },
      { slug: "getting-things-done", note: "Useful when priorities are unclear because everything lives in your head. Capture first, then choose." },
      { slug: "18-minutes", note: "Connects a yearly choice of focus areas to a short daily ritual, so the day reflects the priorities." },
      { slug: "the-12-week-year", note: "Shortens the planning horizon, which forces fewer goals and faster feedback on whether they were the right ones." },
      { slug: "the-algorithm", note: "Prioritization for processes: question each requirement and delete steps before you optimize what remains." },
    ],
  },
  {
    slug: "decision-making",
    name: "Decision-making",
    heading: "Decision-Making Frameworks and Mental Models",
    description:
      "Decision-making frameworks and mental models from Thinking, Fast and Slow, Thinking in Bets, Super Thinking and more, with book summaries.",
    intro:
      "Good decisions come from two habits: noticing where your own judgment goes wrong, and using a process that works under uncertainty. These books cover both, from the psychology of bias to checklists you can run before you commit.",
    books: [
      { slug: "thinking-fast-and-slow", note: "The foundation. Explains the two modes of thinking behind most predictable errors in judgment." },
      { slug: "thinking-in-bets", note: "Teaches you to separate the quality of a decision from the quality of its outcome." },
      { slug: "clear-thinking", note: "Focuses on ordinary moments, and on safeguards that stop your defaults from deciding for you." },
      { slug: "super-thinking", note: "A broad reference of mental models, handy when you want the right lens for an unfamiliar problem." },
      { slug: "poor-charlies-almanack", note: "Charlie Munger's case for combining big ideas from many disciplines, with a decision checklist." },
      { slug: "seeking-wisdom", note: "Goes deeper into psychological misjudgment and how to guard against it." },
      { slug: "the-signal-and-the-noise", note: "The one to read when your decision depends on a forecast." },
    ],
  },
  {
    slug: "habits",
    name: "Habits",
    heading: "Habit-Building Frameworks From the Best Books",
    description:
      "How to build habits that last: the habit loop, the four laws and other frameworks from Atomic Habits, The Power of Habit and more.",
    intro:
      "Habit books agree on one thing: willpower is a weak plan. They differ in where they put the leverage, whether in the cue, the environment, the identity behind the behavior, or simply acting before you feel ready.",
    books: [
      { slug: "atomic-habits", note: "The most practical of the group: concrete rules for making a habit easy to start and hard to skip." },
      { slug: "the-power-of-habit", note: "Explains why habits work, through the loop of cue, routine and reward, and how to change one you already have." },
      { slug: "nudge", note: "Shows how defaults and the way choices are presented shape behavior, which you can apply to your own environment." },
      { slug: "mindset-the-new-psychology-of-success", note: "Covers the belief underneath: whether you see ability as fixed or as something effort can change." },
      { slug: "the-art-of-taking-action", note: "For when motivation never arrives. Draws on Japanese psychology to act alongside uncomfortable feelings." },
    ],
  },
  {
    slug: "focus-and-productivity",
    name: "Focus and productivity",
    heading: "Focus and Productivity Systems, Compared by Book",
    description:
      "Compare productivity systems from Deep Work, Getting Things Done, The PARA Method, Rest and more, with frameworks and book summaries.",
    intro:
      "Productivity systems solve different problems. Some protect attention, some organize information, and some question whether doing more is the goal. Pick by the problem you have rather than by popularity.",
    books: [
      { slug: "deep-work", note: "For protecting long, uninterrupted concentration on demanding work." },
      { slug: "the-time-block-planner", note: "The daily scheduling method that puts that concentration on the calendar." },
      { slug: "getting-things-done", note: "For handling a high volume of commitments without keeping them in your head." },
      { slug: "the-para-method", note: "For organizing notes and files by how soon you will act on them." },
      { slug: "building-a-second-brain-a-proven-method-to-organize-your-digital-life-and-unlock-your-creative-potential", note: "For turning saved information into finished creative work." },
      { slug: "rest", note: "Argues that deliberate rest is part of the work, and shows how to structure it." },
      { slug: "meditations-for-mortals", note: "A counterweight for anyone trying to finish everything: accept limits, then choose." },
    ],
  },
  {
    slug: "startups",
    name: "Startups",
    heading: "Startup Frameworks: From Idea to Growth",
    description:
      "Startup frameworks from The Lean Startup, The Mom Test, Zero to One, Crossing the Chasm and more, with a structured summary of each book.",
    intro:
      "Each stage of a startup has its own typical mistake. This list follows the order in which founders tend to meet them: validating the problem, choosing the market, testing the product, reaching the mainstream, and running the company when things go wrong.",
    books: [
      { slug: "the-mom-test", note: "Read it before you build. It shows how to ask customers about their life rather than your idea." },
      { slug: "zero-to-one", note: "Challenges you to find something new instead of competing in a crowded market." },
      { slug: "the-lean-startup", note: "Turns a product plan into a series of experiments, with metrics that tell you when to pivot." },
      { slug: "crossing-the-chasm", note: "Explains why early adopters do not automatically lead to mainstream customers." },
      { slug: "the-innovators-dilemma", note: "The view from the other side: why strong incumbents miss disruptive products." },
      { slug: "rework", note: "The case for staying small, profitable and calm, without outside funding." },
      { slug: "the-hard-thing-about-hard-things", note: "For the moments with no good option, such as layoffs and crises." },
    ],
  },
  {
    slug: "leadership",
    name: "Leadership",
    heading: "Leadership and Team Frameworks From the Best Books",
    description:
      "Leadership frameworks on trust, purpose, motivation and hard conversations, from Five Dysfunctions of a Team, Start with Why and more.",
    intro:
      "Leadership advice often stays abstract. These books offer models you can apply in a specific situation: a team that avoids conflict, a mission nobody can repeat, a conversation you keep postponing.",
    books: [
      { slug: "the-five-dysfunctions-of-a-team", note: "A diagnosis for struggling teams that starts with trust and builds up to results." },
      { slug: "crucial-conversations", note: "How to speak honestly when stakes are high and emotions are strong." },
      { slug: "start-with-why", note: "For leaders who can explain what they do, but not why it matters." },
      { slug: "drive-the-surprising-truth-about-what-motivates-us", note: "Shows why rewards can backfire on creative work, and what motivates people instead." },
      { slug: "principles", note: "Ray Dalio's system for running an organization on radical truth and transparency." },
      { slug: "good-to-great", note: "Research on companies that moved from good to great results and sustained them." },
      { slug: "managing-oneself", note: "Begins with the person you lead first: your strengths, values and way of working." },
    ],
  },
  {
    slug: "software-engineering",
    name: "Software engineering",
    heading: "Software Engineering Books: Principles and Patterns",
    description:
      "Principles and patterns from Clean Code, Refactoring, Design Patterns, Designing Data-Intensive Applications and more, with summaries.",
    intro:
      "These books cover software at increasing scale: a single function, a codebase, a system, and the team building it. They are also a useful reference for coding agents, which can request a single section through MCP while reviewing code.",
    books: [
      { slug: "clean-code", note: "Naming, functions and comments: the everyday decisions that make code readable." },
      { slug: "refactoring", note: "How to improve the structure of existing code in small steps without changing its behavior." },
      { slug: "test-driven-development", note: "The red-green-refactor cycle, explained by example." },
      { slug: "working-effectively-with-legacy-code", note: "How to get untested code under test so that you can change it safely." },
      { slug: "design-patterns", note: "The original catalog of 23 named solutions to recurring design problems." },
      { slug: "clean-architecture", note: "Where to draw boundaries so business rules do not depend on frameworks or databases." },
      { slug: "designing-data-intensive-applications", note: "The trade-offs behind databases and distributed systems." },
      { slug: "the-pragmatic-programmer", note: "Habits and judgment for a whole career in software." },
      { slug: "the-mythical-man-month", note: "Why adding people to a late project makes it later, and other lessons on managing software work." },
    ],
  },
  {
    slug: "persuasion-and-negotiation",
    name: "Persuasion and negotiation",
    heading: "Persuasion and Negotiation Frameworks",
    description:
      "Persuasion and negotiation frameworks from Never Split the Difference, Influence, How to Win Friends and more, with book summaries.",
    intro:
      "Persuasion works in conversation and in writing. The first books here help you negotiate and build relationships face to face; the last ones apply similar psychology to marketing and copy.",
    books: [
      { slug: "never-split-the-difference", note: "Negotiation built on tactical empathy, with techniques you can use in the next conversation." },
      { slug: "influence-the-psychology-of-persuasion", note: "The principles behind why people say yes, and how to defend yourself against them." },
      { slug: "how-to-win-friends-and-influence-people", note: "The classic on earning goodwill by taking a genuine interest in other people." },
      { slug: "crucial-conversations", note: "For disagreements where the relationship matters as much as the result." },
      { slug: "building-a-storybrand", note: "Clarifies a marketing message by making the customer the hero." },
      { slug: "breakthrough-advertising", note: "On channeling a desire that already exists, rather than trying to create one." },
    ],
  },
];
