/**
 * Mind maps are written as a nested Markdown list, which agents write and read
 * cheaply. The book is the centre, so the first level holds the branches:
 *
 *   - Branch: optional note
 *     - Idea: optional note
 *       - Detail
 */

import { LANG_NAMES } from "../i18n/lang.js";
import type { Lang } from "../i18n/lang.js";
import { detectLanguage } from "./validation.js";

export interface MindNode {
  label: string;
  note: string;
  children: MindNode[];
}

export const MIND_MAP_LIMITS = {
  branches: [4, 8],
  nodes: [20, 90],
  children: 8,
  depth: 3,
  label: 60,
  note: 140,
} as const;

/** Share of the longer words of a map that must come from the summary. */
const MIN_GROUNDING = 0.6;

export function parseMindMap(text: string): { branches: MindNode[]; errors: string[] } {
  const branches: MindNode[] = [];
  const errors: string[] = [];
  /** Open nodes from the root down, with their indentation. */
  const open: { indent: number; node: MindNode }[] = [];

  for (const line of text.replace(/\t/g, "  ").split(/\r?\n/)) {
    if (!line.trim()) continue;
    const item = line.match(/^( *)[-*] +(.+)$/);
    if (!item) {
      errors.push(`not a list item: "${line.trim().slice(0, 60)}". Every line must be "- Label" or "- Label: note".`);
      continue;
    }
    const indent = item[1].length;
    const body = item[2].replace(/\*\*/g, "").trim();
    const colon = body.indexOf(": ");
    const node: MindNode = {
      label: (colon === -1 ? body : body.slice(0, colon)).trim(),
      note: colon === -1 ? "" : body.slice(colon + 2).trim(),
      children: [],
    };
    while (open.length > 0 && open[open.length - 1].indent >= indent) open.pop();
    (open.length > 0 ? open[open.length - 1].node.children : branches).push(node);
    open.push({ indent, node });
  }
  return { branches, errors };
}

/** The stored form: two spaces per level, no emphasis. */
export function formatMindMap(nodes: MindNode[], depth = 0): string {
  return nodes
    .map((n) => {
      const line = `${"  ".repeat(depth)}- ${n.label}${n.note ? `: ${n.note}` : ""}`;
      return n.children.length > 0 ? `${line}\n${formatMindMap(n.children, depth + 1)}` : line;
    })
    .join("\n");
}

/** Every node with its level, 1 for the branches. */
function flatten(nodes: MindNode[], level = 1): { node: MindNode; level: number }[] {
  return nodes.flatMap((node) => [{ node, level }, ...flatten(node.children, level + 1)]);
}

function wordStems(text: string): Set<string> {
  const words = text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().match(/[a-z]{5,}/g) ?? [];
  // The first letters, so that "habits" and "habitual" count as the same word.
  return new Set(words.map((w) => w.slice(0, 5)));
}

/** `summary` is the English text of the book. Pass it for the English map only. */
export function validateMindMap(branches: MindNode[], lang: Lang, summary?: string): string[] {
  const errors: string[] = [];
  const limits = MIND_MAP_LIMITS;
  const all = flatten(branches);

  if (branches.length < limits.branches[0] || branches.length > limits.branches[1]) {
    errors.push(`the map has ${branches.length} branches; it needs ${limits.branches[0]} to ${limits.branches[1]}.`);
  }
  if (all.length < limits.nodes[0] || all.length > limits.nodes[1]) {
    errors.push(`the map has ${all.length} items; it needs ${limits.nodes[0]} to ${limits.nodes[1]}.`);
  }
  for (const branch of branches) {
    if (branch.children.length < 2) errors.push(`branch "${branch.label}" needs at least 2 ideas under it.`);
  }
  for (const { node, level } of all) {
    const name = `"${node.label.slice(0, 60)}"`;
    if (level > limits.depth) errors.push(`${name} is at level ${level}; the maximum is ${limits.depth}.`);
    if (node.label.length < 2) errors.push(`${name} is not a label.`);
    if (node.label.length > limits.label) {
      errors.push(`label ${name} has ${node.label.length} characters; the maximum is ${limits.label}. Move the rest to a note after ": ".`);
    }
    if (node.note.length > limits.note) {
      errors.push(`the note of ${name} has ${node.note.length} characters; the maximum is ${limits.note}.`);
    }
    if (node.children.length > limits.children) {
      errors.push(`${name} has ${node.children.length} items under it; the maximum is ${limits.children}.`);
    }
    const labels = node.children.map((c) => c.label.toLowerCase());
    if (new Set(labels).size < labels.length) errors.push(`${name} has repeated items under it.`);
  }

  const text = all.map(({ node }) => `${node.label} ${node.note}`).join("\n");
  if (/https?:|www\.|\[\[|\]\(|<[a-z/!]/i.test(text)) {
    errors.push("the map must be plain text, with no links, [[slug]] references or HTML.");
  }
  if (detectLanguage(text) !== lang) errors.push(`the text does not read as ${LANG_NAMES[lang].english}.`);

  if (summary) {
    const known = wordStems(summary);
    const used = [...wordStems(text)];
    const grounded = used.filter((w) => known.has(w)).length / Math.max(1, used.length);
    if (grounded < MIN_GROUNDING) {
      errors.push("too little of the map comes from the summary. Use only what the summary says, in its own terms.");
    }
  }
  return errors;
}

/** A translated map has the same items under each branch as the English one. */
export function sameShape(a: MindNode[], b: MindNode[]): boolean {
  return a.length === b.length && a.every((node, i) => sameShape(node.children, b[i].children));
}
