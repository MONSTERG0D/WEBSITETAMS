/* The style meter in the corner: it rises as you scroll down the page. */
TAS.ready(function () {
  var root = TAS.root, $ = TAS.$, T = TAS.T, devilTrigger = TAS.devilTrigger;

  var rank = $(".rank");
  if (rank) {
    var letters = ["D", "C", "B", "A", "S", "SS", "SSS"], words = ["Dull", "Cool", "Bravo", "Absolute", "Stylish", "Sensational", "Smokin' Sexy Style"];
    var rb = $("b", rank), rs = $("span", rank), cur = -1;
    var rupd = function () {
      var max = root.scrollHeight - window.innerHeight, p = max > 0 ? window.scrollY / max : 0;
      rank.classList.toggle("show", window.scrollY > 300);
      var i = Math.min(letters.length - 1, Math.floor(p * letters.length));
      if (i !== cur) { if (cur >= 0 && i > cur && i >= 4) devilTrigger(); cur = i; rb.textContent = letters[i]; rs.textContent = T(words[i]); rb.classList.add("pop"); setTimeout(function () { rb.classList.remove("pop"); }, 260); }
    };
    window.addEventListener("scroll", rupd, { passive: true }); rupd();
  }
});
