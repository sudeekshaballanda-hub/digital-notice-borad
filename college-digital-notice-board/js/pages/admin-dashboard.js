// Purpose: Adds premium analytics, activity, and live refresh to the existing admin dashboard logic.
(function () {
  "use strict";
  if (!window.NB.accessGuard.apply()) return;
  var charts = window.NB.charts;
  var notices = window.NB.notices;
  var activity = window.NB.activity;

  /** Render every overview and analytics chart from live notice data. */
  function renderCharts() {
    var stats = notices.getDashboardStats();
    if (!stats.ok) return;
    charts.categoryChart(document.getElementById("category-chart"),stats.data.categories);
    charts.categoryChart(document.getElementById("analytics-category-chart"),stats.data.categories);
    charts.donutChart(document.getElementById("donut-chart"),stats.data.priorities);
    charts.donutChart(document.getElementById("analytics-donut-chart"),stats.data.priorities);
    charts.statusChart(document.getElementById("status-chart"),notices.getStatusBreakdown().data);
    var weekly=notices.getPublishedPerWeek();
    if (weekly.ok) {
      charts.lineChart(document.getElementById("line-chart"),weekly.data);
      charts.lineChart(document.getElementById("analytics-line-chart"),weekly.data);
    }
    var expiring=notices.getExpiringSoon().data;
    document.getElementById("analytics-expiring").innerHTML=expiring.length?expiring.map(function(notice){
      var days=window.NB.utils.differenceInDays(window.NB.utils.todayString(),notice.expiryDate);
      return '<div class="expiring-item"><span>'+window.NB.utils.escapeHTML(notice.title)+'</span><span class="badge priority-important">'+(days===0?"Today":days+" days")+'</span></div>';
    }).join(""):window.NB.ui.emptyState("clock","Nothing expiring","No active notices expire within seven days.");
  }

  /** Render the latest five administrator activity entries. */
  function renderActivity() {
    var entries=activity.getAll();
    document.getElementById("activity-list").innerHTML=entries.length?entries.slice(0,8).map(function(entry){
      var title=entry.noticeTitle?": "+window.NB.utils.escapeHTML(entry.noticeTitle):"";
      var time=new Date(entry.timestamp).toLocaleString("en-IN",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"});
      return '<div class="recent-item"><span><strong>'+window.NB.utils.escapeHTML(entry.action)+'</strong>'+title+'<br><small>'+window.NB.utils.escapeHTML(entry.adminUsername)+" · "+time+'</small></span></div>';
    }).join(""):window.NB.ui.emptyState("clock","No activity","Administrator actions will appear here.");
  }

  /** Refresh dashboard summary and list surfaces after storage changes. */
  function refresh() { renderCharts(); renderActivity(); }
  window.NB.ui.refreshAfterStorageChange=function(){refresh();if(window.NB.adminDashboardRefresh)window.NB.adminDashboardRefresh();};
  refresh();
})();
