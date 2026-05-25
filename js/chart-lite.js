(function () {
  // this is our own chart class, no libraries needed!!
  // we wrote this ourselves
  // now with rotated labels, smart spacing, and hover tooltips!

  class Chart {
    constructor(canvas, config) {
      // store the canvas and its context for drawing
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.config = config;
      this.hoveredPoint = -1; // -1 means no point is hovered
      console.log("creating new chart...");

      // when window changes size, redraw everything
      var self = this;
      this.resizeHandler = function() {
        self.draw();
      };
      window.addEventListener("resize", this.resizeHandler);

      // setup mouse hover for tooltips
      this.setupHover();

      // draw the chart for the first time
      this.draw();
    }

    // listen for mouse moves to show tooltips on the chart
    setupHover() {
      var self = this;
      var canvas = this.canvas;

      canvas.addEventListener("mousemove", function(e) {
        var rect = canvas.getBoundingClientRect();
        var mouseX = e.clientX - rect.left;
        var mouseY = e.clientY - rect.top;

        // find the closest point on the chart
        var closest = -1;
        var closestDist = 30; // only snap if within 30px

        // we need the stored points from the last draw
        if (self.points) {
          for (var i = 0; i < self.points.length; i++) {
            var dx = mouseX - self.points[i].x;
            var dy = mouseY - self.points[i].y;
            var dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < closestDist) {
              closestDist = dist;
              closest = i;
            }
          }
        }

        if (closest != self.hoveredPoint) {
          self.hoveredPoint = closest;
          self.draw(); // redraw to show/hide tooltip
        }
      });

      // when mouse leaves the canvas, hide the tooltip
      canvas.addEventListener("mouseleave", function() {
        if (self.hoveredPoint != -1) {
          self.hoveredPoint = -1;
          self.draw();
        }
      });
    }

    // remove the chart and clean up
    destroy() {
      window.removeEventListener("resize", this.resizeHandler);
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this.points = null;
    }

    // this function sets up the canvas size based on the parent div
    setupCanvas() {
      var ratio = window.devicePixelRatio || 1;
      var w = Math.max(320, this.canvas.clientWidth);
      var h = Math.max(260, this.canvas.clientHeight);

      // set the actual pixel dimensions of the canvas
      this.canvas.width = w * ratio;
      this.canvas.height = h * ratio;

      // scale the drawing context so everything looks sharp on retina screens
      this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      // return the logical dimensions (not pixel dimensions)
      return { width: w, height: h };
    }

    // this is the main function that draws everything
    draw() {
      console.log("drawing chart...");

      // setup the canvas
      var size = this.setupCanvas();
      var ctx = this.ctx;
      var labels = this.config.data.labels;
      var dataset = this.config.data.datasets[0];

      // convert all values to numbers
      var values = [];
      for (var i = 0; i < dataset.data.length; i++) {
        values.push(Number(dataset.data[i]));
      }

      // padding around the chart area
      // more bottom padding for rotated date labels!
      var padding = { top: 34, right: 24, bottom: 76, left: 58 };

      // calculate the actual chart area inside the padding
      var chartWidth = size.width - padding.left - padding.right;
      var chartHeight = size.height - padding.top - padding.bottom;

      // find max value for scaling
      var maxValue = Math.max.apply(null, values);
      if (maxValue < 10) maxValue = 10;

      var minValue = 0;
      if (this.config.type == "line") {
        minValue = Math.min.apply(null, values);
      }

      var range = maxValue - minValue;
      if (range < 10) range = 10;

      // clear the canvas
      ctx.clearRect(0, 0, size.width, size.height);

      // draw the different parts of the chart
      this.drawGrid(ctx, padding, chartWidth, chartHeight, minValue, range);
      this.drawTitle(ctx, dataset.label, padding);

      if (this.config.type == "line") {
        this.drawLine(ctx, labels, values, dataset, padding, chartWidth, chartHeight, minValue, range);
      } else {
        this.drawBars(ctx, labels, values, dataset, padding, chartWidth, chartHeight, minValue, range);
      }

      // draw the hover tooltip on top of everything
      if (this.hoveredPoint != -1 && this.points && this.points.length > this.hoveredPoint) {
        this.drawTooltip(ctx, padding, chartWidth, chartHeight);
      }
    }

    // draws the chart title at the top
    drawTitle(ctx, title, padding) {
      ctx.fillStyle = "#10231b";
      ctx.font = "700 14px Inter, Arial, sans-serif";
      if (title) {
        ctx.fillText(title, padding.left, 20);
      }
    }

    // draws the horizontal grid lines and labels on the y-axis
    drawGrid(ctx, padding, chartWidth, chartHeight, minValue, range) {
      ctx.strokeStyle = "#dce9df";
      ctx.fillStyle = "#66756c";
      ctx.lineWidth = 1;
      ctx.font = "12px Inter, Arial, sans-serif";

      // draw 5 grid lines (from bottom to top)
      for (var i = 0; i <= 4; i++) {
        var y = padding.top + (chartHeight / 4) * i;
        var value = Math.round(minValue + range - (range / 4) * i);

        ctx.beginPath();
        ctx.moveTo(padding.left, y);
        ctx.lineTo(padding.left + chartWidth, y);
        ctx.stroke();

        // show the value label on the left side
        ctx.fillText(value, 12, y + 4);
      }
    }

    // draws the bars for the bar chart
    drawBars(ctx, labels, values, dataset, padding, chartWidth, chartHeight, minValue, range) {
      var gap = 18;
      var barWidth = (chartWidth - gap * (values.length - 1)) / values.length;
      if (barWidth < 24) barWidth = 24;

      // loop through each value and draw a bar
      for (var i = 0; i < values.length; i++) {
        var value = values[i];

        // calculate height of the bar
        var height = ((value - minValue) / range) * chartHeight;

        // calculate x and y position of the bar
        var x = padding.left + i * (barWidth + gap);
        var y = padding.top + chartHeight - height;

        // draw the bar with rounded corners
        ctx.fillStyle = dataset.backgroundColor || "#138a52";
        this.roundRect(ctx, x, y, barWidth, height, 8);
        ctx.fill();

        // draw the label below the bar
        ctx.fillStyle = "#66756c";
        ctx.font = "12px Inter, Arial, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(labels[i], x + barWidth / 2, padding.top + chartHeight + 24);

        // draw the value above the bar
        ctx.fillText(value, x + barWidth / 2, y - 8);
      }

      ctx.textAlign = "left";
    }

    // helper function to draw a rounded rectangle
    roundRect(ctx, x, y, width, height, radius) {
      // make sure radius isnt too big
      var safeRadius = Math.min(radius, width / 2, height / 2);

      ctx.beginPath();
      ctx.moveTo(x + safeRadius, y);
      ctx.lineTo(x + width - safeRadius, y);
      ctx.quadraticCurveTo(x + width, y, x + width, y + safeRadius);
      ctx.lineTo(x + width, y + height);
      ctx.lineTo(x, y + height);
      ctx.lineTo(x, y + safeRadius);
      ctx.quadraticCurveTo(x, y, x + safeRadius, y);
      ctx.closePath();
    }

    // figure out which labels to show so they dont overlap
    // returns an array of booleans: true means show the label for that index
    getLabelVisibility(count) {
      var visible = [];
      var step = 1;

      // if we have a lot of points, skip some labels
      if (count > 12) {
        step = 3;
      } else if (count > 7) {
        step = 2;
      }

      for (var i = 0; i < count; i++) {
        if (step == 1) {
          visible.push(true);
        } else {
          // always show first and last, show every Nth in between
          if (i == 0 || i == count - 1 || i % step == 0) {
            visible.push(true);
          } else {
            visible.push(false);
          }
        }
      }

      return visible;
    }

    // shows a tooltip box when hovering over a data point
    drawTooltip(ctx, padding, chartWidth, chartHeight) {
      var idx = this.hoveredPoint;
      var point = this.points[idx];
      if (point == null) return;

      var labels = this.config.data.labels;
      var label = labels[idx] || "";

      // draw a vertical dashed line at the hovered point
      ctx.save();
      ctx.strokeStyle = "#063f2f";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(point.x, padding.top);
      ctx.lineTo(point.x, padding.top + chartHeight);
      ctx.stroke();
      ctx.restore();

      // highlight the hovered point with a larger circle
      ctx.save();
      ctx.fillStyle = "#ffd43b";
      ctx.strokeStyle = "#073b2d";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(point.x, point.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // draw the tooltip box above the point
      var tooltipText = label + ": Rs. " + point.value + "/kg";
      ctx.save();
      ctx.font = "700 13px Inter, Arial, sans-serif";
      var textWidth = ctx.measureText(tooltipText).width;
      var boxWidth = textWidth + 20;
      var boxHeight = 32;

      // position the box above the point, centered
      var boxX = point.x - boxWidth / 2;
      var boxY = point.y - boxHeight - 16;

      // make sure tooltip doesnt go off the left or right edges
      if (boxX < 12) boxX = 12;
      if (boxX + boxWidth > this.canvas.width / (window.devicePixelRatio || 1) - 12) {
        boxX = this.canvas.width / (window.devicePixelRatio || 1) - boxWidth - 12;
      }

      // make sure it doesnt go off the top
      if (boxY < 8) boxY = point.y + 16;

      // draw the box background
      ctx.fillStyle = "#063f2f";
      this.roundRect(ctx, boxX, boxY, boxWidth, boxHeight, 6);
      ctx.fill();

      // draw the text inside the box
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(tooltipText, boxX + boxWidth / 2, boxY + boxHeight / 2);

      ctx.restore();
    }

    // draws a line chart with points and optional fill
    // simple style just like the comparison bar chart
    drawLine(ctx, labels, values, dataset, padding, chartWidth, chartHeight, minValue, range) {
      // calculate spacing between points
      var step = chartWidth;
      if (values.length > 1) {
        step = chartWidth / (values.length - 1);
      }

      // create points array with x,y coordinates
      var points = [];
      for (var i = 0; i < values.length; i++) {
        var pointX = padding.left + step * i;
        var pointY = padding.top + chartHeight - ((values[i] - minValue) / range) * chartHeight;
        points.push({
          x: pointX,
          y: pointY,
          value: values[i]
        });
      }

      // draw the fill area under the line
      if (dataset.fill && points.length > 1) {
        ctx.beginPath();
        ctx.moveTo(points[0].x, padding.top + chartHeight);
        for (var j = 0; j < points.length; j++) {
          ctx.lineTo(points[j].x, points[j].y);
        }
        ctx.lineTo(points[points.length - 1].x, padding.top + chartHeight);
        ctx.closePath();
        ctx.fillStyle = dataset.backgroundColor || "rgba(255, 210, 63, 0.2)";
        ctx.fill();
      }

      // draw the line itself
      ctx.beginPath();
      for (var k = 0; k < points.length; k++) {
        if (k == 0) {
          ctx.moveTo(points[k].x, points[k].y);
        } else {
          ctx.lineTo(points[k].x, points[k].y);
        }
      }
      ctx.strokeStyle = dataset.borderColor || "#138a52";
      ctx.lineWidth = dataset.borderWidth || 3;
      ctx.stroke();

      // draw a circle for each data point with labels and values
      for (var p = 0; p < points.length; p++) {
        var point = points[p];

        // fill circle
        ctx.fillStyle = dataset.pointBackgroundColor || "#ffd23f";
        ctx.strokeStyle = dataset.pointBorderColor || "#063f2f";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(point.x, point.y, dataset.pointRadius || 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // draw the label below the point (horizontal, just like comparison chart)
        ctx.fillStyle = "#66756c";
        ctx.font = "12px Inter, Arial, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(labels[p], point.x, padding.top + chartHeight + 24);

        // draw the value above the point (every point, just like comparison chart)
        ctx.fillStyle = "#063f2f";
        ctx.font = "700 12px Inter, Arial, sans-serif";
        ctx.fillText(point.value, point.x, point.y - 12);
      }

      ctx.textAlign = "left";
    }
  }

  window.Chart = Chart;
})();

