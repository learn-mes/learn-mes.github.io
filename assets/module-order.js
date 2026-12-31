// The order modules are read in, and so the number each one shows.
//
// A module's section index (sec-N) never changes: purchases, translations,
// bookmarks and quiz progress are all stored under it, on the server and on
// people's devices. To move a module, move its index in ORDER; everything
// that shows a number or goes to the next module asks here.
//
// Product codes ("module-16", data-checkout="16") are section index + 1, the
// number a module was first sold under. They are never shown to anyone.
(function () {
  // MOM (17) comes before the two interview modules (15, 16).
  const ORDER = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 17, 15, 16];
  window.MES_MODULES = {
    order: ORDER,
    number: (section) => ORDER.indexOf(Number(section)) + 1,
    label: (section) => 'Module ' + String(ORDER.indexOf(Number(section)) + 1).padStart(2, '0'),
    // The product code for the module shown as number n, or 0.
    productOf: (n) => (ORDER[n - 1] === undefined ? 0 : ORDER[n - 1] + 1)
  };
})();
