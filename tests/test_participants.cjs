const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { test } = require("node:test");
const vm = require("node:vm");
const path = require("node:path");

class Element {
  constructor(tag) {
    this.tag = tag;
    this.children = [];
    this.listeners = {};
    this.value = "";
    this.classList = { remove() {}, add() {} };
  }
  set innerHTML(value) {
    this.html = value;
    this.children = [];
  }
  appendChild(child) { this.children.push(child); }
  replaceChildren(...children) { this.children = children; }
  get options() { return this.children; }
  setAttribute(name, value) { this[name] = value; }
  addEventListener(event, callback) { this.listeners[event] = callback; }
  reset() {}
}

async function setup({ confirmed = true, failure = null } = {}) {
  const ids = ["activities-list", "activity", "signup-form", "message", "email"];
  const elements = Object.fromEntries(ids.map(id => [id, new Element("div")]));
  elements.activity.appendChild(new Element("option"));
  const email = "student+test@example.com";
  const participants = [email];
  const requests = [];
  const alerts = [];
  const confirmations = [];
  let ready;
  const context = {
    document: {
      getElementById: id => elements[id],
      createElement: tag => new Element(tag),
      addEventListener: (event, callback) => { ready = callback; },
    },
    window: {
      confirm: message => { confirmations.push(message); return confirmed; },
      alert: message => alerts.push(message),
    },
    console: { error() {} },
    fetch: async (url, options = {}) => {
      requests.push({ url, method: options.method || "GET" });
      if (options.method === "DELETE") {
        if (failure === "network") throw new Error("Network error");
        if (failure) return { ok: false, json: async () => ({ detail: failure }) };
        participants.length = 0;
        return { ok: true, json: async () => ({ message: "Unregistered" }) };
      }
      return {
        ok: true,
        json: async () => ({
          "Chess & Games": {
            description: "", schedule: "", max_participants: 4, participants: [...participants],
          },
        }),
      };
    },
  };
  vm.runInNewContext(
    readFileSync(path.join(__dirname, "../src/static/app.js"), "utf8"), context
  );
  ready();
  await new Promise(setImmediate);
  const card = () => elements["activities-list"].children[0];
  const section = () => card().children[0];
  const button = section().children[1].children[0].children[1];
  return { elements, requests, alerts, confirmations, card, section, button, email };
}

test("cancel leaves participant registered without sending DELETE", async () => {
  const ui = await setup({ confirmed: false });
  await ui.button.listeners.click();
  assert.equal(ui.requests.length, 1);
  assert.match(ui.confirmations[0], /student\+test@example.com/);
  assert.equal(ui.section().children[1].children.length, 1);
});

test("confirm deletes the selected participant and refreshes list and capacity", async () => {
  const ui = await setup();
  ui.elements.activity.value = "Chess & Games";
  await ui.button.listeners.click();
  assert.deepEqual(ui.requests[1], {
    method: "DELETE",
    url: "/activities/Chess%20%26%20Games/signup?email=student%2Btest%40example.com",
  });
  assert.equal(ui.section().children[1].textContent, "No participants yet.");
  assert.match(ui.card().html, /4 spots left/);
  assert.equal(ui.elements.activity.children.length, 2);
  assert.equal(ui.elements.activity.value, "Chess & Games");
  assert.deepEqual(ui.alerts, []);
});

for (const failure of ["Participant not found", "network"]) {
  test(`delete failure is reported and leaves participant visible: ${failure}`, async () => {
    const ui = await setup({ failure });
    await ui.button.listeners.click();
    assert.deepEqual(ui.alerts, [failure === "network" ? "Network error" : failure]);
    assert.equal(ui.section().children[1].children.length, 1);
    assert.equal(ui.button.disabled, false);
  });
}
