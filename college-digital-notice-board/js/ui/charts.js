// Purpose: Builds accessible SVG/CSS analytics charts without external libraries.
(function () {
  "use strict";
  window.NB = window.NB || {};

  /** Render an accessible SVG area/line chart. */
  function lineChart(container, data) {
    var width = 640, height = 220, pad = 28;
    var max = Math.max.apply(null,data.map(function(item){return item.count;}).concat([1]));
    var points = data.map(function(item,index){
      var x = pad + index * ((width-pad*2)/(Math.max(data.length-1,1)));
      var y = height-pad-(item.count/max)*(height-pad*2);
      return {x:x,y:y,label:item.label,count:item.count};
    });
    var line = points.map(function(point,index){return (index?"L":"M")+point.x+" "+point.y;}).join(" ");
    var area = line+" L"+points[points.length-1].x+" "+(height-pad)+" L"+points[0].x+" "+(height-pad)+" Z";
    var grid = [0,.25,.5,.75,1].map(function(rate){var y=height-pad-rate*(height-pad*2);return '<line class="chart-grid-line" x1="'+pad+'" x2="'+(width-pad)+'" y1="'+y+'" y2="'+y+'"/>';}).join("");
    var dots = points.map(function(point){return '<circle class="chart-point" cx="'+point.x+'" cy="'+point.y+'" r="4"><title>'+point.label+': '+point.count+'</title></circle><text x="'+point.x+'" y="'+(height-8)+'" text-anchor="middle">'+point.label+'</text>';}).join("");
    container.innerHTML='<svg class="line-chart" viewBox="0 0 '+width+' '+height+'" role="img" aria-label="Publishing trend over eight weeks"><defs><linearGradient id="goldArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C6A36A" stop-opacity=".9"/><stop offset="1" stop-color="#C6A36A" stop-opacity="0"/></linearGradient></defs>'+grid+'<path class="chart-area" d="'+area+'"/><path class="chart-line" d="'+line+'"/>'+dots+'</svg><span class="sr-only"><table><thead><tr><th>Week</th><th>Notices</th></tr></thead><tbody>'+data.map(function(item){return '<tr><td>'+item.label+'</td><td>'+item.count+'</td></tr>';}).join("")+'</tbody></table></span>';
  }

  /** Render a CSS conic-gradient priority donut with legend. */
  function donutChart(container, priorities) {
    var total = priorities.reduce(function(sum,item){return sum+item.count;},0)||1;
    var colors={normal:"chart-normal",important:"chart-important",urgent:"chart-urgent"};
    var start=25, legend="", circles="";
    priorities.forEach(function(item){
      var fraction=item.count/total;
      var dash=fraction*100;
      var color=colors[item.priority];
      circles+='<circle class="'+color+'" cx="60" cy="60" r="40" fill="none" stroke-width="12" stroke-dasharray="'+dash+' 100" stroke-dashoffset="'+(-start)+'" pathLength="100"/>';
      start+=dash;
      legend+='<div class="legend-row"><span><i class="legend-dot '+color+'"></i>'+item.priority.charAt(0).toUpperCase()+item.priority.slice(1)+'</span><strong>'+item.count+'</strong></div>';
    });
    container.innerHTML='<div class="donut-wrap"><div class="donut donut-svg" role="img" aria-label="'+total+' notices by priority"><svg viewBox="0 0 120 120" aria-hidden="true">'+circles+'</svg><div class="donut-center"><strong>'+total+'</strong><small>Total</small></div></div><div class="legend">'+legend+'</div></div><span class="sr-only"><table><tbody>'+priorities.map(function(item){return '<tr><td>'+item.priority+'</td><td>'+item.count+'</td></tr>';}).join("")+'</tbody></table></span>';
  }

  /** Render a horizontal category bar chart. */
  function categoryChart(container, categories) {
    var max=Math.max.apply(null,categories.map(function(item){return item.count;}).concat([1]));
    container.innerHTML=categories.map(function(item){
      var width=Math.round(item.count/max*100);
      return '<div class="bar-row"><span>'+window.NB.utils.escapeHTML(item.name)+'</span><meter class="chart-meter" min="0" max="'+max+'" value="'+item.count+'"></meter><strong>'+item.count+'</strong></div>';
    }).join("");
  }

  /** Render a status stacked bar. */
  function statusChart(container, states) {
    var total=states.reduce(function(sum,item){return sum+item.count;},0)||1;
    var colors={active:"chart-success",scheduled:"chart-info",expired:"chart-normal",draft:"chart-draft"};
    var segments=states.map(function(item){var width=Math.round(item.count/total*100);return '<span class="status-segment '+colors[item.state]+' status-width-'+width+'" title="'+item.state+': '+item.count+'" aria-label="'+item.state+': '+item.count+'"></span>';}).join("");
    container.innerHTML='<div class="stacked-track" role="img" aria-label="Status distribution">'+segments+'</div><div class="legend">'+states.map(function(item){return '<div class="legend-row"><span><i class="legend-dot '+colors[item.state]+'"></i>'+item.state+'</span><strong>'+item.count+'</strong></div>';}).join("")+'</div><span class="sr-only"><table>'+states.map(function(item){return '<tr><td>'+item.state+'</td><td>'+item.count+'</td></tr>';}).join("")+'</table></span>';
  }

  window.NB.charts={lineChart:lineChart,donutChart:donutChart,categoryChart:categoryChart,statusChart:statusChart};
})();
