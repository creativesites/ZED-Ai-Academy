/**
 * Lesson text, between the website's HTML and the plain marks people type on a phone:
 *   # heading    ## smaller heading    - bullet    1. numbered    **bold**    *italic*
 * Anything those can't hold (links, tables, pictures, code) is left alone: `toPlain` returns null,
 * and the app shows the block as one to change on the website. Nothing is ever silently lost.
 */

const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&#x27;": "'", "&apos;": "'", "&nbsp;": " " };
const decode = (s: string) => s.replace(/&(amp|lt|gt|quot|apos|nbsp|#39|#x27);/g, (m) => ENTITIES[m]);
const encode = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Stars and leading marks that are part of the words, not formatting. */
const escapeMarks = (s: string) => s.replace(/\\/g, "\\\\").replace(/\*/g, "\\*");
const escapeStart = (line: string) => line.replace(/^(#{1,2} |- |\d+\. )/, "\\$1");

function inline(html: string): string | null {
  let out = "", bold = 0, italic = 0;
  for (const part of html.split(/(<[^>]*>)/)) {
    if (!part.startsWith("<")) {
      out += escapeMarks(decode(part.replace(/\s+/g, " ")));
      continue;
    }
    const tag = /^<(\/?)(strong|b|em|i)\s*>$/i.exec(part);
    if (!tag) return null;
    const isBold = /^(strong|b)$/i.test(tag[2]);
    const depth = (isBold ? (bold += tag[1] ? -1 : 1) : (italic += tag[1] ? -1 : 1));
    if (depth < 0 || depth > 1) return null;
    out += isBold ? "**" : "*";
  }
  return bold || italic ? null : out.trim();
}

export function toPlain(html: string): string | null {
  const blocks: string[] = [];
  let rest = html.trim();
  if (rest && !rest.startsWith("<")) rest = `<p>${rest}</p>`;
  while (rest) {
    const open = /^<(h2|h3|p|ul|ol)\s*>/i.exec(rest);
    if (!open) return null;
    const tag = open[1].toLowerCase(), close = new RegExp(`</${tag}\\s*>`, "i").exec(rest);
    if (!close) return null;
    const body = rest.slice(open[0].length, close.index);
    rest = rest.slice(close.index + close[0].length).trim();
    if (tag === "ul" || tag === "ol") {
      const lines: string[] = [];
      let list = body.trim();
      while (list) {
        // The website's editor wraps each item's words in a paragraph.
        const item = /^<li\s*>\s*(?:<p\s*>([\s\S]*?)<\/p>|([\s\S]*?))\s*<\/li\s*>/i.exec(list);
        if (!item) return null;
        const words = inline(item[1] ?? item[2] ?? "");
        if (words === null) return null;
        lines.push(`${tag === "ul" ? "-" : `${lines.length + 1}.`} ${words}`);
        list = list.slice(item[0].length).trim();
      }
      if (lines.length) blocks.push(lines.join("\n"));
    } else {
      const words = body.split(/<br\s*\/?>/i).map(inline);
      if (words.some((w) => w === null)) return null;
      if (tag === "p") {
        const text = words.map((w) => escapeStart(w!)).join("\n");
        if (text) blocks.push(text);
      } else blocks.push(`${tag === "h2" ? "#" : "##"} ${words.join(" ")}`);
    }
  }
  return blocks.join("\n\n");
}

function marks(line: string): string {
  // Set the escaped characters aside, turn pairs of stars into tags, then put them back.
  const kept: string[] = [];
  const held = line.replace(/\\(.)/g, (_, c: string) => `\u0000${kept.push(c) - 1}\u0000`);
  return encode(held)
    .replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(?=\S)([^*]*?\S)\*/g, "<em>$1</em>")
    .replace(/\u0000(\d+)\u0000/g, (_, i: string) => encode(kept[Number(i)]));
}

export function toHtml(plain: string): string {
  const out: string[] = [];
  let list: { tag: "ul" | "ol"; items: string[] } | null = null, para: string[] = [];
  const flush = () => {
    if (list) out.push(`<${list.tag}>${list.items.map((i) => `<li>${i}</li>`).join("")}</${list.tag}>`);
    if (para.length) out.push(`<p>${para.join("<br>")}</p>`);
    list = null;
    para = [];
  };
  for (const raw of plain.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trim();
    const head = /^(#{1,2}) (.*)$/.exec(line), item = /^(?:(-)|\d+\.) (.*)$/.exec(line);
    if (!line) flush();
    else if (head) {
      flush();
      const tag = head[1] === "#" ? "h2" : "h3";
      out.push(`<${tag}>${marks(head[2])}</${tag}>`);
    } else if (item) {
      const tag = item[1] ? "ul" : "ol";
      if (para.length || (list && list.tag !== tag)) flush();
      (list ??= { tag, items: [] }).items.push(marks(item[2]));
    } else {
      if (list) flush();
      para.push(marks(line));
    }
  }
  flush();
  return out.join("");
}
