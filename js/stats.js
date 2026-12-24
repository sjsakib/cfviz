(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CFVizStats = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  var EMPTY_VALUE = '—';

  function isLeapYear(year) {
    year = Number(year);
    return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  }

  function daysInYear(year) {
    return isLeapYear(year) ? 366 : 365;
  }

  function localDayKey(timestampSeconds) {
    var date = new Date(Number(timestampSeconds) * 1000);
    var month = date.getMonth() + 1;
    var day = date.getDate();
    return (
      date.getFullYear() +
      '-' +
      (month < 10 ? '0' + month : month) +
      '-' +
      (day < 10 ? '0' + day : day)
    );
  }

  function average(solved, days) {
    var solvedNumber = Number(solved);
    var daysNumber = Number(days);
    if (!isFinite(solvedNumber) || !isFinite(daysNumber)) return null;
    if (solvedNumber < 0 || daysNumber <= 0) return null;
    return solvedNumber / daysNumber;
  }

  function formatAverage(value) {
    if (value === null || value === undefined) return EMPTY_VALUE;
    var number = Number(value);
    if (!isFinite(number)) return EMPTY_VALUE;
    return number.toFixed(2);
  }

  function summarizeEvents(events) {
    var yearsMap = {};
    var totalActiveDays = {};
    var totalSolved = 0;
    var minYear = null;
    var maxYear = null;

    (events || []).forEach(function (event) {
      if (!event) return;
      var timestamp = Number(event.timestamp);
      if (!isFinite(timestamp)) return;

      var year = new Date(timestamp * 1000).getFullYear();
      var dayKey = localDayKey(timestamp);
      if (!yearsMap[year]) {
        yearsMap[year] = { solved: {}, activeDays: {} };
      }

      yearsMap[year].activeDays[dayKey] = true;
      totalActiveDays[dayKey] = true;

      if (
        event.problemId !== null &&
        event.problemId !== undefined &&
        event.problemId !== ''
      ) {
        if (!yearsMap[year].solved[event.problemId]) {
          yearsMap[year].solved[event.problemId] = true;
          totalSolved++;
        }
      }

      if (minYear === null || year < minYear) minYear = year;
      if (maxYear === null || year > maxYear) maxYear = year;
    });

    var years = Object.keys(yearsMap)
      .map(Number)
      .sort(function (a, b) {
        return a - b;
      })
      .map(function (year) {
        var entry = yearsMap[year];
        var solved = Object.keys(entry.solved).length;
        var activeDays = Object.keys(entry.activeDays).length;
        var calendarDays = daysInYear(year);
        return {
          year: year,
          solved: solved,
          activeDays: activeDays,
          calendarDays: calendarDays,
          avgPerCalendarDay: average(solved, calendarDays),
          avgPerActiveDay: average(solved, activeDays)
        };
      });

    var calendarDays = 0;
    if (minYear !== null) {
      for (var year = minYear; year <= maxYear; year++) {
        calendarDays += daysInYear(year);
      }
    }

    var activeDays = Object.keys(totalActiveDays).length;

    return {
      years: years,
      totals: {
        solved: totalSolved,
        activeDays: activeDays,
        calendarDays: calendarDays,
        avgPerCalendarDay: average(totalSolved, calendarDays),
        avgPerActiveDay: average(totalSolved, activeDays)
      }
    };
  }

  return {
    EMPTY_VALUE: EMPTY_VALUE,
    isLeapYear: isLeapYear,
    daysInYear: daysInYear,
    average: average,
    formatAverage: formatAverage,
    localDayKey: localDayKey,
    summarizeEvents: summarizeEvents
  };
});
