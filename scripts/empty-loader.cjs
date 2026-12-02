// Turbopack loader that replaces a module with an empty one.
// Used for Next's built-in polyfill bundle (Array.prototype.at/flat/flatMap, Object.fromEntries/hasOwn,
// String.prototype.trimStart/trimEnd, ...): this site only supports browsers that already have all of them
// (Chrome/Edge/Firefox 111+, Safari 16.4+), so shipping the polyfills only adds ~13 KB of dead JavaScript.
module.exports = function emptyLoader() {
  return "";
};
