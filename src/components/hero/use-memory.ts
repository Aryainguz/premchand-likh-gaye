"use client";

import { useSyncExternalStore } from "react";
import {
  answered,
  dayOf,
  type Told,
  tell,
  type Verdict,
} from "@/lib/munshi/memory";
import { STORIES, type StoryId } from "@/lib/stories/catalog";

/**
 * The stories this visitor has been told, and when he asks about them again. Only the
 * names of the stories are kept, never a word of the conversation, and only in this
 * browser.
 */
const KEY = "kahaniyan";
const NOTHING: Told[] = [];
const listeners = new Set<() => void>();
let memory: Told[] | undefined;

const isTold = (one: Partial<Told> | null): one is Told =>
  typeof one?.story === "string" &&
  one.story in STORIES &&
  typeof one.right === "number" &&
  (one.due === null || typeof one.due === "number");

export function toldStories(): Told[] {
  if (memory) return memory;
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    memory = Array.isArray(kept) ? kept.filter(isTold) : NOTHING;
  } catch {
    memory = NOTHING;
  }
  return memory;
}

function keep(next: Told[]) {
  memory = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Private windows may refuse; he then remembers for as long as the page is open.
  }
  for (const changed of listeners) changed();
}

export const rememberTelling = (story: StoryId) =>
  keep(tell(toldStories(), story, dayOf(new Date())));

export const rememberAnswer = (story: StoryId, verdict: Verdict) =>
  keep(answered(toldStories(), story, verdict, dayOf(new Date())));

function subscribe(changed: () => void) {
  listeners.add(changed);
  return () => listeners.delete(changed);
}

/** For the page: empty until it runs in the browser. */
export const useToldStories = () =>
  useSyncExternalStore(subscribe, toldStories, () => NOTHING);
