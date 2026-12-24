/* TAS.calm() is true when films should stay pictures: motion switched off, data saver on, or a very slow line. */
TAS.ready(function () {
  TAS.calm = function () {
    var net = navigator.connection || {};
    return TAS.reduced() || net.saveData === true || /2g/.test(net.effectiveType || "");
  };
});
