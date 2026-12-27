import React, { useRef, useLayoutEffect } from "react";
import {
  Bold,
  Italic,
  Heading2,
  Quote,
  List,
  Undo2,
  Redo2,
} from "lucide-react";
import { Icon } from "./ui";
// Store the same plain markup as the original editor. Paste only plain text.
function serialize(node) {
  if (node.nodeType === Node.TEXT_NODE) return node.data;
  const text = Array.from(node.childNodes, serialize).join("");
  switch (node.nodeName) {
    case "BR":
      return "\n";
    case "B":
    case "STRONG":
      return text ? "**" + text + "**" : "";
    case "I":
    case "EM":
      return text ? "_" + text + "_" : "";
    case "H2":
      return "## " + text.trimEnd() + "\n";
    case "BLOCKQUOTE":
      return "> " + text.trimEnd() + "\n";
    case "LI":
      return "- " + text.trimEnd() + "\n";
    case "P":
    case "DIV":
      return text.replace(/\n$/, "") + "\n";
    default:
      return text;
  }
}
export function Rich({ text, change }) {
  const box = useRef();
  useLayoutEffect(() => {
    const root = box.current;
    for (const line of text.split("\n")) {
      const el = document.createElement(
        line.startsWith("## ")
          ? "h2"
          : line.startsWith("> ")
            ? "blockquote"
            : line.startsWith("- ")
              ? "li"
              : "div",
      );
      const body = line.replace(/^(## |> |- )/, "");
      if (!body) el.append(document.createElement("br"));
      for (const part of body.split(/(\*\*[^*]+\*\*|_[^_]+_)/g)) {
        if (!part) continue;
        if (/^\*\*[^*]+\*\*$/.test(part) || /^_[^_]+_$/.test(part)) {
          const b = part.startsWith("**"),
            child = document.createElement(b ? "strong" : "em");
          child.textContent = part.slice(b ? 2 : 1, b ? -2 : -1);
          el.append(child);
        } else el.append(document.createTextNode(part));
      }
      root.append(el);
    }
  }, []);
  function save() {
    const rows = Array.from(box.current.childNodes, serialize);
    change(rows.join("").replace(/\n$/, ""));
  }
  return (
    <div className="richSurface">
      <div className="line wrap">
        {[
          [Bold, "Bold", "bold"],
          [Italic, "Italic", "italic"],
          [Heading2, "Heading", "formatBlock", "h2"],
          [Quote, "Quote", "formatBlock", "blockquote"],
          [List, "Bullet", "insertUnorderedList"],
          [Undo2, "Undo", "undo"],
          [Redo2, "Redo", "redo"],
        ].map(([icon, label, cmd, value]) => (
          <Icon
            key={label}
            icon={icon}
            label={label}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              box.current.focus();
              document.execCommand(cmd, false, value);
              save();
            }}
          />
        ))}
      </div>
      <div
        className="readPage"
        aria-label="Rich journal text"
        role="textbox"
        aria-multiline="true"
        contentEditable
        spellCheck={false}
        ref={box}
        onInput={save}
        onPaste={(e) => {
          e.preventDefault();
          document.execCommand(
            "insertText",
            false,
            e.clipboardData.getData("text/plain"),
          );
        }}
        onDrop={(e) => e.preventDefault()}
      />
    </div>
  );
}
