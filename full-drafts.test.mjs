import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const code = readFileSync(new URL('./drafts.js', import.meta.url), 'utf8');
const ACTION = 'https://github.com/TechBuddysCommunity/community/issues/new';
class Element {
  constructor(tag = 'div', attrs = {}) {
    this.tag = tag;
    this.attrs = new Map(Object.entries(attrs));
    this.children = [];
    this.dataset = {};
    this.events = {};
    this.classList = { add: (...v) => this.className = [this.className, ...v].filter(Boolean).join(' ') };
    this.textContent = '';
    this.value = '';
    this.className = attrs.class || '';
    this.validity = '';
    this.disabled = false;
    this.hidden = false;
  }
  append(...children) {
    for (const child of children) {
      if (child.parent) child.parent.children.splice(child.parent.children.indexOf(child), 1);
      child.parent = this;
      this.children.push(child);
    }
  }
  after(el) {
    el.parent = this.parent;
    this.parent.children.splice(this.parent.children.indexOf(this) + 1, 0, el);
  }
  before(el) {
    el.parent = this.parent;
    this.parent.children.splice(this.parent.children.indexOf(this), 0, el);
  }
  matches(selector) {
    if (selector.startsWith('.')) return this.className.split(/\s+/).includes(selector.slice(1));
    if (selector === 'button[type=submit]') return this.tag === 'button' && this.getAttribute('type') === 'submit';
    if (selector === '[role=status]') return this.getAttribute('role') === 'status';
    return this.tag === selector;
  }
  querySelector(selector) {
    for (const child of this.children) {
      if (child.matches(selector)) return child;
      const found = child.querySelector(selector);
      if (found) return found;
    }
    return null;
  }
  closest(selector) {
    let it = this;
    while (it) {
      if (it.matches(selector)) return it;
      it = it.parent;
    }
    return null;
  }
  getAttribute(k) { return this.attrs.get(k) ?? null; }
  setAttribute(k, v) { this.attrs.set(k, v); }
  addEventListener(type, handler) { (this.events[type] ??= []).push(handler); }
  async dispatch(type, extra = {}) {
    const event = { preventDefault() { this.prevented = true; }, ...extra };
    for (const handler of this.events[type] || []) await handler(event);
    return event;
  }
  setCustomValidity(message) { this.validity = message; }
  reportValidity() { return !this.validity; }
  focus() { this.focused = true; }
  select() { this.selected = true; }
}
class Form extends Element {
  constructor(title, grouped = true) {
    super('form', { action: ACTION, method: 'get' });
    const label = new Element('label');
    const body = new Element('textarea');
    body.maxLength = 600;
    const hidden = new Element('input');
    hidden.defaultValue = hidden.value = title;
    const submit = new Element('button', { type: 'submit' });
    const copy = new Element('button', { class: 'copytext' });
    const status = new Element('span', { role: 'status' });
    label.append(body);
    this.append(label, hidden);
    if (grouped) {
      const actions = new Element('div', { class: 'draft-actions' });
      actions.append(submit, copy);
      this.append(actions);
    } else {
      this.append(submit, copy);
    }
    this.append(status);
    this.elements = { body, title: hidden };
    this.disclosure = new Element('details', { class: 'draft' });
    this.disclosure.append(this);
    this.submissions = [];
  }
  reportValidity() { return this.elements.body.reportValidity(); }
  submit() {
    this.submissions.push({ title: this.elements.title.value, body: this.elements.body.value });
  }
}
const create = ({ titles=['Partnership', 'Community enquiry'], saved=new Map(), path='/contact.html', online=true,
  probe=null, blocked=false, clipFail=false, confirm=true, grouped=true } = {}) => {
  const forms = titles.map(t => new Form(t, grouped));
  const doc = { querySelectorAll: () => forms, createElement: tag => new Element(tag) };
  const events = {};
  let actualOnline = online;
  let checks = 0;
  let clipboard = null;
  const navigator = { onLine: online, clipboard: { writeText: async value => {
    if (clipFail) throw new Error('Clipboard unavailable');
    clipboard = value;
  } } };
  const window = {
    TechBuddysConnectivity: {
      isOnline: () => actualOnline,
      check: async () => { checks++; return probe ? probe() : actualOnline; }
    },
    addEventListener: (name, handler) => (events[name] ??= []).push(handler),
    confirm: () => confirm
  };
  const localStorage = {
    getItem: key => { if (blocked) throw new Error('Storage unavailable'); return saved.get(key) ?? null; },
    setItem: (key, value) => { if (blocked) throw new Error('Quota'); saved.set(key, value); },
    removeItem: key => { if (blocked) throw new Error('Storage unavailable'); saved.delete(key); }
  };
  vm.runInNewContext(code, {window, document: doc, navigator, location: {pathname:path}, localStorage,
    HTMLFormElement: Form, Date, JSON, Number});
  return { forms, saved,
    checks: () => checks, clipboard: () => clipboard,
    async connection(value, browserOnline=value) {
      actualOnline = value;
      navigator.onLine = browserOnline;
      for (const callback of events['tb-connectivity-change'] ?? []) callback({ detail: {online:value} });
    },
    pageshow() { for (const cb of events.pageshow ?? []) cb({}); }
  };
};
const type = async (f, text) => { f.elements.body.value = text; await f.elements.body.dispatch('input'); };
const submit = f => f.dispatch('submit');
const status = f => f.querySelector('[role=status]').textContent;
const actionStatus = f => f.querySelector('.tb-draft-response').textContent;
const persistence = f => f.querySelector('.tb-draft-saved').textContent;

test('two independent local drafts restore offline, open disclosure, and remain saved without submission', async () => {
  const a = create();
  await type(a.forms[0], 'Workshop idea');
  await type(a.forms[1], 'Community question');
  assert.equal(a.saved.size, 2);
  assert.match(persistence(a.forms[0]), /Saved on this device at .*Not submitted/);
  const offline = create({saved:a.saved, online:false, path:'/contact/'});
  const [a0,a1] = offline.forms;
  assert.equal(a0.elements.body.value, 'Workshop idea');
  assert.equal(a1.elements.body.value, 'Community question');
  assert.equal(a0.disclosure.open, true);
  assert.equal(a0.querySelector('.tb-review').getAttribute('aria-disabled'), 'true');
  assert.equal(a0.querySelector('.tb-draft-count').textContent, '13 / 600 characters');
  assert.match(actionStatus(a0), /restored/i);
  await submit(a0);
  assert.equal(offline.checks(), 0);
  assert.equal(a0.submissions.length, 0);
  assert.match(actionStatus(a0), /offline.*not been submitted/i);
  assert.equal(offline.saved.size, 2);
});

test('reconnect does not auto-send, explicit review performs probe and one native GitHub GET', async () => {
  const env = create({online:false});
  const f = env.forms[0];
  await type(f, 'A topic\nSome details');
  await env.connection(true);
  assert.equal(f.submissions.length, 0);
  assert.equal(f.querySelector('.tb-review').getAttribute('aria-disabled'), 'false');
  const ev = await submit(f);
  assert.equal(ev.prevented, true);
  assert.equal(env.checks(), 1);
  assert.deepEqual(f.submissions, [{title:'Partnership — A topic',body:'A topic\nSome details'}]);
  assert.equal(env.saved.size, 1);
  await submit(f);
  assert.equal(f.submissions.length, 1, 'duplicate review blocked');
  env.pageshow();
  assert.equal(f.querySelector('.tb-review').disabled, false);
  assert.equal(f.elements.title.value,'Partnership');
  assert.match(actionStatus(f), /remains on this device/);
});

test('failed connectivity probe never submits; draft still available', async () => {
  const env = create({probe: () => false});
  const f = env.forms[0];
  await type(f,'Draft while connection is unusable');
  await submit(f);
  assert.equal(env.checks(),1);
  assert.equal(f.submissions.length,0);
  assert.equal(env.saved.size,1);
  assert.match(actionStatus(f), /could not be opened/);
  assert.equal(f.querySelector('.tb-review').disabled,false);
});

test('pending review is idempotent and cancels if content changes during probe', async () => {
  let finish;
  const env = create({probe: () => new Promise(resolve => { finish=resolve; })});
  const f = env.forms[0];
  await type(f,'Original');
  const first=submit(f);
  await submit(f);
  assert.equal(env.checks(),1);
  await type(f,'Changed');
  finish(true);
  await first;
  assert.equal(f.submissions.length,0);
  assert.match(actionStatus(f), /changed during/);
  assert.equal(JSON.parse([...env.saved.values()][0]).body,'Changed');
});

test('rejects whitespace and overlength, never probes invalid drafts', async () => {
  const env=create();
  const f=env.forms[0];
  await type(f,'  \n\t ');
  await submit(f);
  assert.match(f.elements.body.validity,/Write a message/);
  await type(f,'x'.repeat(601));
  await submit(f);
  assert.match(f.elements.body.validity,/600 characters/);
  assert.equal(f.submissions.length,0);
  assert.equal(env.checks(),0);
  assert.match(persistence(f), /too long to save/);
});

test('copy works without connection; clipboard rejection selects text', async () => {
  const env=create({online:false});
  const f=env.forms[0];
  await type(f,'  Public draft  ');
  await f.querySelector('.tb-copy').dispatch('click');
  assert.equal(env.clipboard(),'Public draft');
  assert.match(actionStatus(f),/Copied. Nothing submitted/);
  const blocked=create({online:false,clipFail:true,grouped:false});
  const b=blocked.forms[0];
  await type(b,'Fallback text');
  await b.querySelector('.tb-copy').dispatch('click');
  assert.equal(b.elements.body.selected,true);
  assert.match(actionStatus(b),/Text selected/);
});

test('discard is local and does not remove another form; cancelled discard preserves draft', async () => {
  const env=create();
  const [a,b]=env.forms;
  await type(a,'Discard me');
  await type(b,'Keep me');
  await a.querySelector('.tb-discard').dispatch('click');
  assert.equal(env.saved.size,1);
  assert.equal(a.elements.body.value,'');
  assert.equal(a.elements.body.focused,true);
  assert.equal(b.elements.body.value,'Keep me');
  assert.equal(a.submissions.length,0);
  assert.match(actionStatus(a),/discarded/);
  const refused=create({confirm:false});
  const f=refused.forms[0];
  await type(f,'Do not discard');
  await f.querySelector('.tb-discard').dispatch('click');
  assert.equal(refused.saved.size,1);
  assert.equal(f.elements.body.value,'Do not discard');
});

test('storage failure is explicit and review can be cancelled without pretending draft was saved', async () => {
  const env=create({blocked:true,confirm:false});
  const f=env.forms[0];
  assert.match(persistence(f),/unavailable/);
  await type(f,'Unsaved text');
  assert.match(persistence(f),/Latest edit is not saved/);
  await submit(f);
  assert.equal(f.submissions.length,0);
  assert.match(actionStatus(f),/Review cancelled/);
  assert.equal(f.elements.body.value,'Unsaved text');
});

test('corrupt records do not restore, can be discarded; no malformed or overlength record accepted', async () => {
  const saved=new Map([['techbuddys:draft:v1:contact:partnership','oops']]);
  const env=create({saved});
  const f=env.forms[0];
  assert.match(persistence(f),/could not be restored/);
  assert.equal(f.elements.body.value,'');
  await f.querySelector('.tb-discard').dispatch('click');
  assert.equal(saved.size,0);
});

test('same title on different pages never collides', async () => {
  const a=create({titles:['Draft'],path:'/events.html'});
  await type(a.forms[0],'Event text');
  const b=create({titles:['Draft'],path:'/journal.html',saved:a.saved});
  assert.equal(b.forms[0].elements.body.value,'');
  await type(b.forms[0],'Journal text');
  assert.equal(a.saved.size,2);
});
