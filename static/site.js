// Progressive enhancement: the site works without this script.
(function () {
  var now = Date.now();

  // Strike through dates whose deadline has passed.
  document.querySelectorAll("[data-deadline]").forEach(function (el) {
    if (now > Date.parse(el.getAttribute("data-deadline"))) el.classList.add("past");
  });

  // Banner for the next upcoming deadline.
  var banner = document.getElementById("deadline-banner");
  if (banner) {
    var upcoming = JSON.parse(banner.getAttribute("data-deadlines"))
      .filter(function (d) { return now <= Date.parse(d.at); })
      .sort(function (a, b) { return Date.parse(a.at) - Date.parse(b.at); })[0];
    if (upcoming) {
      banner.textContent = upcoming.text;
      banner.hidden = false;
    }
  }

  // On narrow screens, collapse all FAQ items (the first three are open by default on desktop).
  if (window.matchMedia && window.matchMedia("(max-width: 40rem)").matches) {
    document.querySelectorAll(".faq details[open]").forEach(function (d) { d.open = false; });
  }
})();
