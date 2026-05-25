// comparison page javascript
// this page shows a bar chart comparing prices across districts

document.addEventListener("DOMContentLoaded", function() {
  console.log("comparison page loaded!");

  // get all the elements we need
  var cropSelect = document.getElementById("cropSelect");
  var insights = document.getElementById("comparisonInsights");
  var ctx = document.getElementById("comparisonChart");
  var chart; // will hold our chart object later

  // this function fills the dropdown with crop names
  function renderCropOptions() {
    var crops = FarmerData.uniqueValues("crop");
    var html = "";
    for (var i = 0; i < crops.length; i++) {
      html += '<option value="' + crops[i] + '">' + crops[i] + "</option>";
    }
    cropSelect.innerHTML = html;
  }

  // calculate the average price for each district for a given crop
  function getDistrictAverages(crop) {
    var allRecords = FarmerData.getRecords();
    var grouped = {};

    // filter records by the selected crop and group by district
    for (var i = 0; i < allRecords.length; i++) {
      var record = allRecords[i];
      if (record.crop == crop) {
        if (!grouped[record.district]) {
          grouped[record.district] = [];
        }
        grouped[record.district].push(Number(record.price));
      }
    }

    // calculate average for each district
    var result = [];
    var districts = Object.keys(grouped);
    for (var j = 0; j < districts.length; j++) {
      var district = districts[j];
      var prices = grouped[district];
      var sum = 0;
      for (var k = 0; k < prices.length; k++) {
        sum += prices[k];
      }
      var avg = Math.round(sum / prices.length);
      result.push({
        district: district,
        price: avg
      });
    }

    return result;
  }

  // shows the insight cards below the chart
  function renderInsights(data) {
    if (data.length == 0) {
      insights.innerHTML = "";
      return;
    }

    // find the highest and lowest priced districts
    var highest = data[0];
    var lowest = data[0];
    var total = 0;

    for (var i = 0; i < data.length; i++) {
      var item = data[i];
      if (item.price > highest.price) {
        highest = item;
      }
      if (item.price < lowest.price) {
        lowest = item;
      }
      total += item.price;
    }

    var average = Math.round(total / data.length);

    // generate the HTML for the insight cards
    insights.innerHTML =
      '<article class="stat-card"><span class="stat-number">' + highest.district + '</span><span>Highest price: ' + FarmerData.formatPrice(highest.price) + "</span></article>" +
      '<article class="stat-card"><span class="stat-number">' + lowest.district + '</span><span>Lowest price: ' + FarmerData.formatPrice(lowest.price) + "</span></article>" +
      '<article class="stat-card"><span class="stat-number">' + average + '</span><span>Average market price Rs/kg</span></article>';
  }

  // main function to draw the chart and update insights
  function renderChart() {
    var selectedCrop = cropSelect.value;
    var data = getDistrictAverages(selectedCrop);

    // update the insight cards
    renderInsights(data);

    // if there's already a chart, remove it first
    if (chart) {
      chart.destroy();
    }

    // get the labels and values for the chart
    var labels = [];
    var values = [];
    for (var i = 0; i < data.length; i++) {
      labels.push(data[i].district);
      values.push(data[i].price);
    }

    // create a new bar chart
    chart = new Chart(ctx, {
      type: "bar",
      data: {
        labels: labels,
        datasets: [{
          label: selectedCrop + " price Rs/kg",
          data: values,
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

  // set up the dropdown and draw the chart
  renderCropOptions();
  renderChart();

  // when user selects a different crop, redraw everything
  cropSelect.addEventListener("change", renderChart);
});
