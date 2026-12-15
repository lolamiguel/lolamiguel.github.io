import { errors, types, variant, type Factor, type Kind, type Skill } from './monomios';
import { conceptTransition, type ConceptProgress, type ConceptAction } from './concepts';

export type Level = 0 | 1;
type Round = { slot: number; index: number; submissions: string[]; streak: Kind[]; mastered: boolean };
type Review = { queue: Skill[]; step: number; index: number; submissions: string[] };
export type Progress = {
  version: 2; seed: number; level: Level; rounds: [Round, Round]; visits: number[];
  failures: Skill[][]; correct: number; wrong: number; finished: number; review: Review | null; concepts?: ConceptProgress;
};
export const key = 'espa-monomios-v2';
const newRound = (): Round => ({ slot: 0, index: 0, submissions: [], streak: [], mastered: false });
export function initial(): Progress {
  const seed = crypto.getRandomValues(new Uint32Array(1))[0];
  return { version: 2, seed, level: 0, rounds: [newRound(), newRound()], visits: Array(6).fill(0),
    failures: [], correct: 0, wrong: 0, finished: 0, review: null };
}
export function loadProgress(): Progress {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    if (saved?.version === 2 && saved.rounds?.length === 2 && saved.visits?.length === 6) return saved;
  } catch { /* Storage is optional for a practice session. */ }
  return initial();
}
export function current(s: Progress) {
  const round = s.rounds[s.level];
  const typeIndex = s.level * 3 + round.slot;
  const kind = types[typeIndex];
  return {round, typeIndex, kind, factors: variant(kind, round.index, s.seed + 97 * typeIndex)};
}
export const skillOrder: Skill[] = ['sign', 'coefficient', 'degree', 'form'];
export function dueSkills(s: Progress) { return skillOrder.filter(skill => s.failures.some(list => list.includes(skill))); }
export function reviewTask(s: Progress) {
  const r = s.review!;
  const [a,b] = variant('B1', r.index, s.seed + 73);
  const n = r.index + s.seed;
  let factors: Factor[];
  switch (r.queue[0]) {
    case 'sign': factors = [[-a[0],0], [n % 2 ? b[0] : -b[0],0]]; break;
    case 'coefficient': factors = [[a[0],0],[b[0],0]]; break;
    case 'degree': factors = [[1, n % 2 ? 1 : 2 + n % 5], [1,b[1]]]; break;
    case 'form': factors = [a,b]; break;
  }
  return factors;
}
export const blockCode = (s: Progress) => s.seed.toString(36) + '-' + s.finished.toString(36);
export type Action = {type:'submit'; raw:string} | {type:'next'} | {type:'level'; level:Level} | {type:'review'} | {type:'release'; code:string} | ConceptAction;
export function transition(prev: Progress, action: Action): Progress {
  if (action.type.startsWith('concept-')) return conceptTransition(prev, action as ConceptAction);
  const s = structuredClone(prev);
  const {round, typeIndex, kind, factors} = current(s);
  const blocked = s.failures.length >= 4;
  if (action.type === 'release') {
    if (!blocked || action.code !== blockCode(s)) return prev;
    s.review = null;
    s.failures = [];
    return transition(s, {type:'next'});
  }
  if (action.type === 'level') {
    if (!blocked && (!action.level || s.rounds[0].mastered)) s.level = action.level;
    return s;
  }
  if (action.type === 'review') {
    if (blocked && !s.review) s.review = {queue: dueSkills(s), step: 0, index: s.finished, submissions: []};
    return s;
  }
  const review = s.review;
  const fs = review ? reviewTask(s) : factors;
  const answers = review ? review.submissions : round.submissions;
  const last = answers.at(-1);
  const correct = !!last && !errors(fs,last).length;
  const closed = correct || answers.length === 2;
  if (action.type === 'submit') {
    if (closed || (blocked && !review) || !action.raw.trim()) return prev;
    answers.push(action.raw);
    const issues = errors(fs, action.raw);
    if (review) {
      if (issues.length) review.step = 0;
      return s;
    }
    if (issues.length) {
      s.wrong++;
      round.streak = [];
      if (answers.length === 2) { s.finished++; s.failures.push(issues); }
    } else {
      s.correct++;
      s.finished++;
      s.failures = [];
      if (answers.length === 1) round.streak.push(kind);
      if (new Set(round.streak).size === 3) round.mastered = true;
    }
    return s;
  }
  if (!closed) return prev;
  if (review) {
    if (correct && answers.length === 1) review.step++;
    if (review.step === 3) { review.queue.shift(); review.step = 0; }
    if (review.queue.length) {
      review.index++;
      review.submissions = [];
      return s;
    }
    s.review = null;
    s.failures = [];
  } else if (blocked) return prev;
  const advance = s.level === 0 && round.streak.length === 3 && !s.rounds[1].mastered;
  s.visits[typeIndex]++;
  round.slot = (round.slot + 1) % 3;
  round.index = s.visits[s.level * 3 + round.slot];
  round.submissions = [];
  if (round.streak.length >= 3) round.streak = [];
  if (advance) s.level = 1;
  return s;
}
