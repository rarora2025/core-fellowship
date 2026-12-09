/**
 * True on a phone or tablet: a finger for a pointer and nothing to hover with.
 * There a text box is never focused for the person, because focusing one
 * scrolls the page to it and can bring the keyboard up over what they were reading.
 */
export function isTouch() {
  return typeof window !== "undefined" && window.matchMedia("(hover: none) and (pointer: coarse)").matches;
}
