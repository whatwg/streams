'use strict';
const { createRequire, isBuiltin } = require('module');
const fs = require('fs');
const { pathToFileURL } = require('url');

// Loads a CommonJS module and its dependencies inside the given jsdom window, so that they use the window's globals.
// Node.js built-in modules are shared with the test runner.
module.exports = (window, entryPath) => {
  const cache = new Map();

  function load(filename) {
    if (cache.has(filename)) {
      return cache.get(filename).exports;
    }
    const module = { exports: {} };
    cache.set(filename, module);

    const nodeRequire = createRequire(filename);
    const localRequire = id => {
      return isBuiltin(id) ? nodeRequire(id) : load(nodeRequire.resolve(id));
    };

    const source = fs.readFileSync(filename, 'utf8');
    const wrapper = window.eval(
      `(function (exports, require, module) {${source}\n})\n//# sourceURL=${pathToFileURL(filename)}`
    );
    wrapper.call(module.exports, module.exports, localRequire, module);
    return module.exports;
  }

  return load(entryPath);
};
