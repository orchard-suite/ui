// What a member and Sprout's panel say to each other. Sprout's chat is a page
// of Vantage's, drawn in a frame beside the member's page. The two pages
// share nothing, so each fact and each ask is one message, checked on both
// ends: who sent it, and its shape. The page's own shape is Vantage's, copied
// and kept assignable both ways.
/** The acts a page may offer Sprout: go to a spot, mark a passage, open a panel, set a filter, open another page of the same app. */
export const PAGE_ACTS = ['go', 'mark', 'panel', 'filter', 'open'];
/** The most a page may say, so one message never carries a page's whole body. */
export const PAGE_LIMITS = { things: 12, acts: 5, targets: 24, selected: 1000, words: 200, kind: 40 };
const FACES = ['resting', 'opened', 'turned', 'working', 'done', 'failed'];
/** What marks a message as one of these, and the form it is in. */
const MARK = 'sprout';
const FORM = 1;
/** A message as it goes over the wire. */
export const wrap = (m) => ({ [MARK]: FORM, ...m });
const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
const text = (v, max) => typeof v === 'string' && v.length <= max;
const maybeText = (v, max) => v === undefined || text(v, max);
const listOf = (v, max, each) => v === undefined || (Array.isArray(v) && v.length <= max && v.every(each));
const HREF = 2000;
const TITLE = 300;
const WORDS = 4000;
const isThing = (v) => isObject(v) && text(v.kind, PAGE_LIMITS.kind) && text(v.title, PAGE_LIMITS.words) && maybeText(v.address, PAGE_LIMITS.words);
const isAct = (v) => isObject(v) && PAGE_ACTS.includes(v.act) && text(v.says, PAGE_LIMITS.words) && listOf(v.targets, PAGE_LIMITS.targets, (t) => text(t, PAGE_LIMITS.words));
export const isPageRef = (v) => isObject(v) && text(v.href, HREF) && text(v.title, TITLE) && listOf(v.things, PAGE_LIMITS.things, isThing) && maybeText(v.selected, PAGE_LIMITS.selected) && listOf(v.acts, PAGE_LIMITS.acts, isAct);
const isLook = (v) => v === 'light' || v === 'dark';
const isWidth = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;
const isPage = (v) => v === null || isPageRef(v);
const MEMBER = {
    hello: (m) => text(m.app, 40) && isLook(m.look) && isWidth(m.width) && isPage(m.page) && typeof m.shown === 'boolean',
    page: (m) => isPage(m.page),
    look: (m) => isLook(m.look),
    width: (m) => isWidth(m.width),
    shown: (m) => typeof m.shown === 'boolean',
    ask: (m) => maybeText(m.about, 600) && maybeText(m.words, WORDS),
    full: () => true,
};
const PANEL = {
    ready: () => true,
    act: (m) => PAGE_ACTS.includes(m.act) && text(m.target, HREF),
    go: (m) => text(m.href, HREF),
    close: () => true,
    full: (m) => text(m.href, HREF),
    state: (m) => FACES.includes(m.face) && typeof m.news === 'boolean',
    took: () => true,
};
function read(data, of) {
    if (!isObject(data) || data[MARK] !== FORM || typeof data.kind !== 'string' || !Object.hasOwn(of, data.kind))
        return undefined;
    return of[data.kind](data) ? data : undefined;
}
/** A member's message, or nothing for anything else, one of a kind this release does not know among them. */
export const readMember = (data) => read(data, MEMBER);
/** The panel's message, or nothing for anything else. */
export const readPanel = (data) => read(data, PANEL);
