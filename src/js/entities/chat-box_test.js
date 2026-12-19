// Measure every character as 10px wide. Only needed while importing.
globalThis.document = { createElement: () => ({ getContext: () => ({ measureText: (text) => ({ width: text.length * 10 }) }) }) };
const { ChatBox, wrapText } = await import("./chat-box.js");
delete globalThis.document;

const measure = (text) => text.length;
function equal(actual, expected) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw Error(`Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

Deno.test("chat text wraps at words and splits words that are too long", () => {
  equal(wrapText("hi", 10, measure), ["hi"]);
  equal(wrapText("ready to race now", 10, measure), ["ready to", "race now"]);
  equal(wrapText("bawkbawkbawk", 5, measure), ["bawkb", "awkba", "wk"]);
  equal(wrapText("oh bawkbawk no", 5, measure), ["oh", "bawkb", "awk", "no"]);
});

Deno.test("a new chat message replaces the old one without closing the box", () => {
  const chat = new ChatBox();
  const wait = (seconds) => {
    for (let i = 0; i < seconds * 60; i++) chat.update(1 / 60);
  };
  chat.say("something rather long");
  wait(4);
  equal(chat.open, 1);
  chat.say("hi");
  equal(chat.open, 1);
  wait(4);
  equal(chat.lines, ["hi"]);
  equal(chat.open, 1);
  wait(1);
  equal(chat.isVisible, false);
});

Deno.test("the chat box changes height gradually for a message with more lines", () => {
  const chat = new ChatBox();
  chat.say("hi");
  equal(chat.height, 1);
  chat.update(1);
  chat.say("a message that needs two lines");
  equal(chat.lines.length, 2);
  equal(chat.height, 1);
  chat.update(0.09);
  if (!(chat.height > 1 && chat.height < 2)) throw Error(`Height jumped to ${chat.height}`);
  chat.update(1);
  equal(chat.height, 2);
});
