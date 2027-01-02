import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { toHtml, toPlain } from "./richtext.ts";

describe("lesson text", () => {
  const samples = [
    "<h2>Rent doesn't care</h2><p>Some costs are the same. Your <strong>shop licence</strong> is one. These are <em>fixed</em>.</p><ul><li>the cloth</li><li>the bag</li></ul>",
    "<ol><li>one</li><li>two</li></ol><h3>After</h3><p>Line one<br>Line two</p>",
    "<p>2 * 3 = 6 and a &lt; b &amp; c</p><p># not a heading</p><p>- not a bullet</p><p>1. not numbered</p>",
  ];
  for (const html of samples) {
    it(`goes there and back: ${html.slice(0, 40)}`, () => {
      const plain = toPlain(html);
      assert.notEqual(plain, null);
      assert.equal(toPlain(toHtml(plain!)), plain);
      assert.equal(toHtml(plain!), html);
    });
  }
  it("reads the editor's lists, which wrap items in paragraphs", () => {
    assert.equal(toPlain("<ul><li><p>a</p></li><li><p><b>b</b></p></li></ul>"), "- a\n- **b**");
  });
  it("refuses anything it would lose", () => {
    for (const html of [
      '<p>See <a href="https://x.test">this</a></p>', "<table><tr><td>1</td></tr></table>", '<p><img src="x.png"></p>',
      "<pre><code>x</code></pre>", "<blockquote><p>q</p></blockquote>", "<ul><li>a<ul><li>b</li></ul></li></ul>", "<p><u>u</u></p>",
      '<p class="x">styled</p>',
    ]) assert.equal(toPlain(html), null, html);
  });
  it("never lets typed text become tags", () => {
    assert.equal(toHtml("<script>alert(1)</script>"), "<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>");
    assert.equal(toHtml('- <img src=x onerror="y">'), '<ul><li>&lt;img src=x onerror="y"&gt;</li></ul>');
  });
});
