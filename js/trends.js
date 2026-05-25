// trends page javascript
// this page shows a line chart of price changes over time
// now with stats cards, change banner, and data table too!

document.addEventListener("DOMContentLoaded", function() {
  console.log("trends page loaded - redesigned version!");

  // get all the page elements
  var cropSelect = document.getElementById("trendCropSelect");
  var ctx = document.getElementById("trendChart");
  var summaryTitle = document.getElementById("trendSummaryTitle");
  var summary = document.getElementById("trendSummary");

  // new elements for the redesign
  var trendBanner = document.getElementById("trendBanner");
  var trendBannerLabel = document.getElementById("trendBannerLabel");
  var trendBannerValue = document.getElementById("trendBannerValue");
  var trendBannerSub = document.getElementById("trendBannerSub");
  var trendArrowUp = document.querySelector(".trend-arrow-up");
  var trendArrowDown = document.querySelector(".trend-arrow-down");

  // stat card elements
  var statOpen = document.getElementById("statOpen");
  var statClose = document.getElementById("statClose");
  var statChange = document.getElementById("statChange");
  var statHigh = document.getElementById("statHigh");
  var statLow = document.getElementById("statLow");
  var statAvg = document.getElementById("statAvg");

  // table elements
  var trendTableBody = document.getElementById("trendTableBody");
  var tableCount = document.getElementById("tableCount");

  var chart; // this will store our chart

  // fill the dropdown with crop names from the data
  function renderCropOptions() {
    var crops = FarmerData.uniqueValues("crop");
    var html = "";
    for (var i = 0; i < crops.length; i++) {
      html += '<option value="' + crops[i] + '">' + crops[i] + "</option>";
    }
    cropSelect.innerHTML = html;
  }

  // format price with Rs
  function fmtPrice(val) {
    return "Rs. " + val + "/kg";
  }

  // format price for stats (just the number)
  function fmtNum(val) {
    return "Rs. " + val;
  }

  // update the green/red banner at the top
  function renderBanner(crop, prices) {
    if (prices.length < 2) {
      trendBanner.className = "trend-banner trend-neutral";
      trendBannerLabel.textContent = crop || "Select a crop";
      trendBannerValue.textContent = "--";
      trendBannerSub.textContent = "Not enough data to show a trend yet.";
      trendArrowUp.classList.remove("hidden");
      trendArrowDown.classList.add("hidden");
      return;
    }

    var first = prices[0];
    var last = prices[prices.length - 1];
    var change = last - first;
    var percent = Math.round((change / first) * 100);
    var direction = "up";
    var directionText = "increased";

    if (change < 0) {
      direction = "down";
      directionText = "decreased";
      trendBanner.className = "trend-banner trend-down";
      trendArrowUp.classList.add("hidden");
      trendArrowDown.classList.remove("hidden");
    } else if (change > 0) {
      trendBanner.className = "trend-banner trend-up";
      trendArrowUp.classList.remove("hidden");
      trendArrowDown.classList.add("hidden");
    } else {
      direction = "neutral";
      trendBanner.className = "trend-banner trend-neutral";
      trendArrowUp.classList.remove("hidden");
      trendArrowDown.classList.add("hidden");
    }

    var sign = change >= 0 ? "+" : "";
    trendBannerLabel.textContent = crop + " price trend";
    trendBannerValue.textContent = sign + change + " Rs/kg  (" + sign + percent + "%)";
    trendBannerSub.textContent = "Price has " + directionText + " across " + prices.length + " market records.";
  }

  // update the 6 stat cards
  function renderStats(prices) {
    if (prices.length == 0) {
      statOpen.textContent = "--";
      statClose.textContent = "--";
      statChange.textContent = "--";
      statHigh.textContent = "--";
      statLow.textContent = "--";
      statAvg.textContent = "--";
      return;
    }

    var first = prices[0];
    var last = prices[prices.length - 1];
    var change = last - first;

    // find highest and lowest
    var highest = prices[0];
    var lowest = prices[0];
    var total = 0;

    for (var i = 0; i < prices.length; i++) {
      var p = prices[i];
      if (p > highest) highest = p;
      if (p < lowest) lowest = p;
      total += p;
    }

    var avg = Math.round(total / prices.length);

    statOpen.textContent = fmtNum(first);
    statClose.textContent = fmtNum(last);

    var changeClass = "";
    var changeSign = "";
    if (change > 0) {
      changeClass = "up";
      changeSign = "+";
    } else if (change < 0) {
      changeClass = "down";
    }
    statChange.textContent = changeSign + change;
    statChange.className = "trend-stat-value " + changeClass;

    statHigh.textContent = fmtNum(highest);
    statLow.textContent = fmtNum(lowest);
    statAvg.textContent = fmtNum(avg);
  }

  // fill the price history table
  function renderTable(labels, prices) {
    if (labels.length == 0) {
      trendTableBody.innerHTML = '<tr><td colspan="3" class="empty-state">Select a crop to view price history.</td></tr>';
      tableCount.textContent = "0 records";
      return;
    }

    tableCount.textContent = labels.length + " records";

    var html = "";
    var prevPrice = null;

    for (var i = 0; i < labels.length; i++) {
      var label = labels[i];
      var price = prices[i];
      var changeStr = "--";
      var changeClass = "neutral";

      if (prevPrice != null) {
        var diff = price - prevPrice;
        if (diff > 0) {
          changeStr = "+" + diff;
          changeClass = "up";
        } else if (diff < 0) {
          changeStr = "" + diff;
          changeClass = "down";
        } else {
          changeStr = "0";
          changeClass = "neutral";
        }
      }

      html += "<tr>" +
        "<td><strong>" + label + "</strong></td>" +
        "<td>" + fmtPrice(price) + "</td>" +
        '<td class="change-cell ' + changeClass + '">' + changeStr + "</td>" +
        "</tr>";

      prevPrice = price;
    }

    trendTableBody.innerHTML = html;
  }

  // this shows a text summary of whether prices went up or down
  function renderSummary(crop, prices) {
    if (prices.length < 2) {
      summaryTitle.textContent = crop + " Trend Summary";
      summary.textContent = "Add more " + crop + " records on different dates to build a stronger price trend and get better market insights.";
      return;
    }

    var first = prices[0];
    var last = prices[prices.length - 1];
    var change = last - first;
    var percent = Math.round((change / first) * 100);

    // find highest and lowest
    var highest = prices[0];
    var lowest = prices[0];
    var total = 0;

    for (var i = 0; i < prices.length; i++) {
      var p = prices[i];
      if (p > highest) highest = p;
      if (p < lowest) lowest = p;
      total += p;
    }

    var avg = Math.round(total / prices.length);
    var direction = "increased";
    if (change < 0) {
      direction = "decreased";
    }

    var advice = "";
    if (change > 0) {
      advice = "Prices are trending upward. Consider holding your stock for better rates in the coming days.";
    } else if (change < 0) {
      advice = "Prices are declining. You may want to sell soon before the price drops further.";
    } else {
      advice = "Prices have remained stable. This is a good time to plan your sales without urgency.";
    }

    summaryTitle.textContent = crop + " Trend Summary";
    summary.textContent = crop + " prices " + direction + " by Rs. " + Math.abs(change) + " per kg (" + percent + "%) over " + prices.length + " market records. The highest recorded price was Rs. " + highest + "/kg, the lowest was Rs. " + lowest + "/kg, and the average price was Rs. " + avg + "/kg. " + advice;
  }

  // main function to draw the line chart and update everything
  function renderChart() {
    var crop = cropSelect.value;
    var series = FarmerData.getTrendSeries(crop);

    // update all the new sections
    renderBanner(crop, series.prices);
    renderStats(series.prices);
    renderTable(series.labels, series.prices);
    renderSummary(crop, series.prices);

    // destroy old chart if it exists
    if (chart) {
      chart.destroy();
    }

    // make a new bar chart just like the comparison page
    chart = new Chart(ctx, {
      type: "bar",
      data: {
        labels: series.labels,
        datasets: [{
          label: crop + " price Rs/kg",
          data: series.prices,
          backgroundColor: "#17a35b",
          borderRadius: 8,
          hoverBackgroundColor: "#ffd43b"
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: "#10231b", font: { weight: "bold" } } }
        },
        scales: {
          y: { beginAtZero: true, ticks: { color: "#5f7167" }, grid: { color: "#d5eadc" } },
          x: { ticks: { color: "#5f7167" }, grid: { display: false } }
        }
      }
    });
  }

  // set up the page
  renderCropOptions();
  renderChart();

  // when user picks a different crop, redraw everything
  cropSelect.addEventListener("change", renderChart);
});
