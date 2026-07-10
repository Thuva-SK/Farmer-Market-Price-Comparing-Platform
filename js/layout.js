// layout.js
// this file adds the navbar and footer to every page

(function () {
  console.log("layout.js loaded");

  // work out which page we are on so we can highlight the right nav link
  // work out which page we are on so we can highlight the right nav link
  function currentPage() {
    var path = window.location.pathname;
    var parts = path.split("/");
    var page = parts[parts.length - 1];

    if (page == "") {
      return "index.html";
    }
    return page;
  }

  // since all pages are now at the root level, no base path adjustment is needed
  function basePath() {
    return "";
  }

  // create a single navigation link with active state
  function navLink(page, label, extraClass) {
    if (typeof extraClass == "undefined") {
      extraClass = "";
    }

    var active = "";
    if (currentPage() == page) {
      active = "active";
    }

    // combine active class and extra class
    var classes = "";
    if (active && extraClass) {
      classes = active + " " + extraClass;
    } else if (active) {
      classes = active;
    } else if (extraClass) {
      classes = extraClass;
    }

    return '<a class="' + classes + '" href="' + basePath() + page + '">' + label + "</a>";
  }

  // this adds the navigation bar to the page
  function renderNavbar() {
    var mount = document.getElementById("navbar");
    if (mount == null) {
      return;
    }

    var bp = basePath();

    mount.innerHTML =
      '<header class="site-header">' +
        '<nav class="navbar">' +
          '<a class="brand" href="' + bp + 'index.html">' +
            '<img class="brand-logo" src="' + bp + 'assets/images/logo.jpg" alt="FMPCD Logo">' +
            '<span class="brand-full">Farmer Market Price<small>Comparing Dashboard</small></span>' +
            '<span class="brand-short">FMPCD</span>' +
          "</a>" +
          '<button class="nav-toggle" type="button" aria-label="Open navigation">☰</button>' +
          '<div class="nav-links">' +
            navLink("index.html", "Home") +
            navLink("dashboard.html", "Dashboard") +
            navLink("comparison.html", "Comparison") +
            navLink("trends.html", "Trends") +
            navLink("tips.html", "Tips") +
          "</div>" +
        "</nav>" +
      "</header>";
  }

  // this adds the footer to the page
  function renderFooter() {
    var mount = document.getElementById("footer");
    if (mount == null) {
      return;
    }

    var bp = basePath();

    mount.innerHTML =
      '<footer class="footer">' +
        '<div class="footer-simple">' +
          '<a class="brand footer-logo" href="' + bp + 'index.html">' +
            '<img class="brand-logo brand-logo--footer" src="' + bp + 'assets/images/logo.jpg" alt="FMPCD Logo">' +
            '<span class="brand-full">Farmer Market Price<small>Comparing Dashboard</small></span>' +
            '<span class="brand-short">FMPCD</span>' +
          "</a>" +
          '<div class="footer-simple-links">' +
            '<a href="' + bp + 'dashboard.html">Dashboard</a>' +
            '<a href="' + bp + 'comparison.html">Comparison</a>' +
            '<a href="' + bp + 'trends.html">Trends</a>' +
            '<a href="' + bp + 'tips.html">Tips</a>' +
          "</div>" +
          '<p>(c) 2026 Farmer Market Price Comparing Dashboard. All rights reserved.</p>' +
        "</div>" +
      "</footer>";
  }

  // when the page is ready, add the navbar and footer
  document.addEventListener("DOMContentLoaded", function() {
    renderNavbar();
    renderFooter();
  });
})();
