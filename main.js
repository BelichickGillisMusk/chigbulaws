(function () {
  document.addEventListener("click", function (event) {
    var button = event.target.closest(".post-share-copy");
    if (!button) return;
    var url = location.href.split("#")[0];
    var done = function () {
      button.textContent = "Copied";
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done).catch(function () {
        window.prompt("Copy link", url);
      });
      return;
    }
    window.prompt("Copy link", url);
  });
})();

window.toggleMenu = function () {
  var links = document.querySelector(".nav-links");
  var button = document.querySelector(".hamburger");
  if (!links) return;
  var open = links.classList.toggle("open");
  if (button) button.setAttribute("aria-expanded", open ? "true" : "false");
};

// Cookie notice: close it and remember the choice on this device.
(function () {
  var KEY = 'cookie-notice-closed';
  function hide() { var b = document.getElementById('cookie-banner'); if (b) b.remove(); }
  window.closeCookies = function () {
    try { localStorage.setItem(KEY, '1'); } catch (e) {}
    hide();
  };
  try { if (localStorage.getItem(KEY) === '1') hide(); } catch (e) {}
})();
