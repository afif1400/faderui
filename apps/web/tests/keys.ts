import { fireEvent } from "@testing-library/react";

const valueSetter = Object.getOwnPropertyDescriptor(
  HTMLInputElement.prototype,
  "value",
)?.set;

// Only these input types have a text selection; the others throw on `setSelectionRange`.
const HAS_CARET = new Set(["text", "search", "url", "tel", "password"]);

function edit(input: HTMLInputElement, next: string, caret: number, inputType: string, data: string | null) {
  valueSetter?.call(input, next);
  fireEvent(input, new InputEvent("input", { bubbles: true, inputType, data }));
  // Not what a browser does: there the caret has moved before `input` fires,
  // and `selectionchange` follows later. The simulated DOM fires
  // `selectionchange` at once from `setSelectionRange`, and a component that
  // listens for it would see the new caret before the new text. So during
  // `input` the caret sits at the end of the text, which is right only for an
  // edit at the end. Check an edit in the middle of a field in a real browser.
  if (HAS_CARET.has(input.type)) input.setSelectionRange(caret, caret);
}

/**
 * Presses a key on a text field the way a browser does: the keydown first,
 * then, unless a handler prevented it, the browser's own edit (`beforeinput`,
 * the new value, `input`). A synthetic keydown alone never edits the field, so
 * a component that leaves editing to the browser needs the second half.
 */
export function press(input: HTMLInputElement, key: string) {
  if (!fireEvent.keyDown(input, { key })) return;
  const start = input.selectionStart ?? input.value.length;
  const end = input.selectionEnd ?? start;
  const value = input.value;

  if (key.length === 1) {
    if (start === end && input.maxLength > 0 && value.length >= input.maxLength) return;
    const before = new InputEvent("beforeinput", {
      bubbles: true,
      cancelable: true,
      inputType: "insertText",
      data: key,
    });
    if (!fireEvent(input, before)) return;
    edit(input, value.slice(0, start) + key + value.slice(end), start + 1, "insertText", key);
  } else if (key === "Backspace") {
    const from = start === end ? Math.max(0, start - 1) : start;
    if (from === end) return;
    const before = new InputEvent("beforeinput", {
      bubbles: true,
      cancelable: true,
      inputType: "deleteContentBackward",
    });
    if (!fireEvent(input, before)) return;
    edit(input, value.slice(0, from) + value.slice(end), from, "deleteContentBackward", null);
  }
}

/** Replaces a field's text as paste, autofill or a dictation result would. */
export function fill(input: HTMLInputElement, next: string) {
  edit(input, next, next.length, "insertReplacementText", next);
}
