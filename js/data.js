// data.js
// this file handles all the data for the application
// it uses local storage to save everything

(function () {
  console.log("data.js loaded!");

  // this is the key used to save data in the browser
  var STORAGE_KEY = "farmerMarketRecords";

  // these are the default records that show up when you first open the site
  var seedRecords = [
    { id: 1, crop: "Tomato", district: "Colombo", category: "Vegetable", price: 310, date: "2026-05-18" },
    { id: 2, crop: "Tomato", district: "Kandy", category: "Vegetable", price: 285, date: "2026-05-18" },
    { id: 3, crop: "Tomato", district: "Jaffna", category: "Vegetable", price: 330, date: "2026-05-18" },
    { id: 4, crop: "Tomato", district: "Galle", category: "Vegetable", price: 295, date: "2026-05-18" },
    { id: 5, crop: "Carrot", district: "Nuwara Eliya", category: "Vegetable", price: 260, date: "2026-05-18" },
    { id: 6, crop: "Carrot", district: "Colombo", category: "Vegetable", price: 340, date: "2026-05-18" },
    { id: 7, crop: "Carrot", district: "Kandy", category: "Vegetable", price: 280, date: "2026-05-18" },
    { id: 8, crop: "Potato", district: "Nuwara Eliya", category: "Vegetable", price: 220, date: "2026-05-18" },
    { id: 9, crop: "Potato", district: "Colombo", category: "Vegetable", price: 275, date: "2026-05-18" },
    { id: 10, crop: "Onion", district: "Dambulla", category: "Vegetable", price: 190, date: "2026-05-18" },
    { id: 11, crop: "Onion", district: "Jaffna", category: "Vegetable", price: 170, date: "2026-05-18" },
    { id: 12, crop: "Banana", district: "Kurunegala", category: "Fruit", price: 180, date: "2026-05-18" },
    { id: 13, crop: "Banana", district: "Galle", category: "Fruit", price: 210, date: "2026-05-18" },
    { id: 14, crop: "Mango", district: "Kurunegala", category: "Fruit", price: 240, date: "2026-05-18" },
    { id: 15, crop: "Mango", district: "Colombo", category: "Fruit", price: 310, date: "2026-05-18" },
    { id: 16, crop: "Rice", district: "Anuradhapura", category: "Grain", price: 145, date: "2026-05-18" },
    { id: 17, crop: "Rice", district: "Polonnaruwa", category: "Grain", price: 150, date: "2026-05-18" },
    { id: 18, crop: "Chilli", district: "Dambulla", category: "Spice", price: 720, date: "2026-05-18" },
    { id: 19, crop: "Chilli", district: "Jaffna", category: "Spice", price: 760, date: "2026-05-18" },
    { id: 20, crop: "Tomato", district: "Dambulla", category: "Vegetable", price: 270, date: "2026-05-19" },
    { id: 21, crop: "Carrot", district: "Galle", category: "Vegetable", price: 360, date: "2026-05-19" },
    { id: 22, crop: "Potato", district: "Kandy", category: "Vegetable", price: 245, date: "2026-05-19" },
    { id: 23, crop: "Mango", district: "Jaffna", category: "Fruit", price: 225, date: "2026-05-19" },
    { id: 24, crop: "Rice", district: "Colombo", category: "Grain", price: 168, date: "2026-05-19" }
  ];

  // this is called once to put the initial data into local storage
  function seedData() {
    var existingData = localStorage.getItem(STORAGE_KEY);
    if (existingData == null) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seedRecords));
    }
  }

  // get all the saved crop records from local storage
  function getRecords() {
    seedData();
    var data = localStorage.getItem(STORAGE_KEY);
    if (data == null) {
      return [];
    }
    return JSON.parse(data);
  }

  // save all records back to local storage
  function saveRecords(records) {
    var json = JSON.stringify(records);
    localStorage.setItem(STORAGE_KEY, json);
  }

  // add a new record
  function addRecord(record) {
    var records = getRecords();
    // give it a unique id based on the current time
    record.id = Date.now();
    records.push(record);
    saveRecords(records);
  }

  // update an existing record by its id
  function updateRecord(id, updatedRecord) {
    var records = getRecords();
    for (var i = 0; i < records.length; i++) {
      if (Number(records[i].id) == Number(id)) {
        updatedRecord.id = Number(id);
        records[i] = updatedRecord;
        break;
      }
    }
    saveRecords(records);
  }

  // delete a record by its id
  function deleteRecord(id) {
    var records = getRecords();
    var newRecords = [];
    for (var i = 0; i < records.length; i++) {
      if (Number(records[i].id) != Number(id)) {
        newRecords.push(records[i]);
      }
    }
    saveRecords(newRecords);
  }

  // get all unique values for a given field (like crop names or districts)
  function uniqueValues(key) {
    var records = getRecords();
    var values = [];
    for (var i = 0; i < records.length; i++) {
      var val = records[i][key];
      // only add if we haven't seen this value before
      var found = false;
      for (var j = 0; j < values.length; j++) {
        if (values[j] == val) {
          found = true;
          break;
        }
      }
      if (!found) {
        values.push(val);
      }
    }
    // sort alphabetically
    values.sort();
    return values;
  }

  // get price data for a specific crop, grouped by date and sorted chronologically
  function getTrendSeries(crop) {
    var records = getRecords();

    // first filter by the crop we want
    var filtered = [];
    for (var i = 0; i < records.length; i++) {
      if (records[i].crop == crop) {
        filtered.push(records[i]);
      }
    }

    // group prices by date
    var grouped = {};
    for (var j = 0; j < filtered.length; j++) {
      var record = filtered[j];
      var date = record.date;
      if (!grouped[date]) {
        grouped[date] = [];
      }
      grouped[date].push(Number(record.price));
    }

    // convert grouped object into sorted array
    var dates = Object.keys(grouped);
    dates.sort();

    var labels = [];
    var prices = [];

    for (var k = 0; k < dates.length; k++) {
      var d = dates[k];
      var priceList = grouped[d];
      var sum = 0;
      for (var p = 0; p < priceList.length; p++) {
        sum += priceList[p];
      }
      var avg = Math.round(sum / priceList.length);

      labels.push(d);
      prices.push(avg);
    }

    return {
      labels: labels,
      prices: prices
    };
  }

  // validate a record before saving it
  function validateRecord(record) {
    var errors = [];
    var textPattern = /^[A-Za-z\s]+$/;

    // get today's date
    var today = new Date();
    var year = today.getFullYear();
    var month = today.getMonth() + 1;
    if (month < 10) month = "0" + month;
    var day = today.getDate();
    if (day < 10) day = "0" + day;
    var todayStr = year + "-" + month + "-" + day;

    // check crop name
    if (record.crop == null || record.crop.length < 2 || !textPattern.test(record.crop)) {
      errors.push("Enter a valid crop name.");
    }

    // check district name
    if (record.district == null || record.district.length < 2 || !textPattern.test(record.district)) {
      errors.push("Enter a valid district name.");
    }

    // check category
    var validCategories = ["Vegetable", "Fruit", "Grain", "Spice"];
    var categoryOk = false;
    for (var i = 0; i < validCategories.length; i++) {
      if (record.category == validCategories[i]) {
        categoryOk = true;
        break;
      }
    }
    if (!categoryOk) {
      errors.push("Select a valid category.");
    }

    // check price range
    var priceNum = Number(record.price);
    if (isNaN(priceNum) || priceNum < 1 || priceNum > 5000) {
      errors.push("Price must be between Rs. 1 and Rs. 5000.");
    }

    // check date
    if (record.date == null || record.date > todayStr) {
      errors.push("Date cannot be empty or in the future.");
    }

    return errors;
  }

  // helper to format a price value with Rs symbol and /kg
  function formatPrice(price) {
    return "Rs. " + Number(price).toLocaleString("en-LK") + "/kg";
  }

  // mobile nav toggle functionality
  function setupNavigation() {
    var toggle = document.querySelector(".nav-toggle");
    var links = document.querySelector(".nav-links");

    if (toggle == null || links == null) {
      return;
    }

    // create a backdrop overlay for closing the menu when tapping outside
    var overlay = document.createElement("div");
    overlay.className = "nav-overlay";
    document.body.appendChild(overlay);

    // helper to open the mobile menu
    function openMenu() {
      links.classList.add("open");
      toggle.textContent = "\u2715"; // X icon when open
      overlay.classList.add("visible");
      document.body.style.overflow = "hidden";
    }

    // helper to close the mobile menu
    function closeMenu() {
      links.classList.remove("open");
      toggle.textContent = "\u2630"; // hamburger when closed
      overlay.classList.remove("visible");
      document.body.style.overflow = "";
    }

    // toggle menu on hamburger click
    toggle.addEventListener("click", function(e) {
      e.stopPropagation();
      if (links.classList.contains("open")) {
        closeMenu();
      } else {
        openMenu();
      }
    });

    // close menu when tapping the overlay backdrop
    overlay.addEventListener("click", function() {
      closeMenu();
    });

    // close the mobile menu when any nav link is clicked
    var navLinkElements = links.querySelectorAll("a");
    for (var i = 0; i < navLinkElements.length; i++) {
      navLinkElements[i].addEventListener("click", function() {
        closeMenu();
      });
    }

    // close menu when pressing Escape key
    document.addEventListener("keydown", function(e) {
      if (e.key == "Escape" && links.classList.contains("open")) {
        closeMenu();
      }
    });

    // clean up when resizing to desktop viewport
    var resizeTimer = null;
    window.addEventListener("resize", function() {
      if (resizeTimer) {
        clearTimeout(resizeTimer);
      }
      resizeTimer = setTimeout(function() {
        if (window.innerWidth > 1024 && links.classList.contains("open")) {
          closeMenu();
        }
      }, 150);
    });
  }

  // helper to animate a single counter (so we dont have closure issues with var)
  function animateSingleCounter(counter) {
    var target = Number(counter.dataset.count);
    var value = 0;
    var step = Math.max(1, Math.ceil(target / 40));

    var timer = setInterval(function() {
      value += step;
      if (value >= target) {
        value = target;
        clearInterval(timer);
      }
      counter.textContent = value;
    }, 25);
  }

  // animated counter numbers on the home page
  function animateCounters() {
    var counters = document.querySelectorAll("[data-count]");

    for (var i = 0; i < counters.length; i++) {
      animateSingleCounter(counters[i]);
    }
  }

  // export all the functions so other pages can use them
  window.FarmerData = {
    getRecords: getRecords,
    saveRecords: saveRecords,
    addRecord: addRecord,
    updateRecord: updateRecord,
    deleteRecord: deleteRecord,
    uniqueValues: uniqueValues,
    getTrendSeries: getTrendSeries,
    validateRecord: validateRecord,
    formatPrice: formatPrice
  };

  // when the page loads, set up the data and navigation
  document.addEventListener("DOMContentLoaded", function() {
    seedData();
    setupNavigation();
    animateCounters();
  });
})();
