// Plant settings: the only file that changes from one plant to another.
// Cells are found by file name: "<cell> Weekly Production.xlsx".
//
// The js/ files are plain scripts that share one global object, Gate, loaded in order by
// index.html. The same files run in the browser, in the Tarter Portal's snapshot engine
// (snapshot.json) and in the Node tests, so they use no import/export and no DOM.

var Gate = Gate || {};

Gate.PLANT = {
  name: "Tarter Gate",
  code: "TGC",
  // Epicor site used to look up standards (cell E1 in every workbook says the same).
  site: "MfgSys",
  // Every screen shows plant wall-clock time, whatever zone its device is set to.
  timeZone: "America/New_York",
  standardsFile: "Production Standards.xlsx",
  // On/off switch per cell, kept with the workbooks: a CELL column and a SHOW column
  // (YES / NO). A cell set to YES appears on the all-cells screen. Without this file the
  // screen uses showCells below.
  settingsFile: "Dashboard Settings.xlsx",
  // West's safety board file, if the feed has it: the daily toolbox topics list (the same
  // meetings and topics at both plants). Without it, a Toolbox Topics tab in settingsFile.
  topicsFile: "TV Board Info.xlsx",
  cellFilePattern: /^(.+?) Weekly Production\.xlsx$/i,
  // Shift windows in plant time. 2nd shift ends after midnight and belongs to the day it started.
  shifts: {
    "1st": { label: "1ST SHIFT", start: 6 * 60, minutes: 630, hours: 10.5 },
    "2nd": { label: "2ND SHIFT", start: 16 * 60 + 30, minutes: 570, hours: 9.5 },
    wknd: { label: "WEEKEND", start: 4 * 60, minutes: 750, hours: 12.5 }
  },
  areas: [
    { name: "WELD", cells: ["TK1", "TK2", "Manual Weld", "K9", "AMI", "AWL1", "AWL2"] },
    { name: "FINISH", cells: ["E-Coat", "Powder Coat"] },
    { name: "ASSEMBLY", cells: ["Gate Line", "Feeder Shop", "Cattle", "Assembly"] }
  ],
  // Cells on the all-cells screen when there is no Dashboard Settings.xlsx (the rollout
  // starts with TK1 and TK2, Mike 11/4); [] shows every cell above.
  // Any cell can still be opened on its own with ?cell=<name>.
  showCells: ["TK1", "TK2"],
  // % to goal color bands, same as West: 80%+ on pace, 60-79% behind, under 60% off pace.
  bands: { on: 80, behind: 60 }
};

// Where things are in every weekly tab (the layout of Paul's Production Schedule Test,
// one block of 7 columns per day: A-G, I-O, Q-W, ...).
Gate.LAYOUT = {
  blockWidth: 8,
  topRow: 2, // Monday-Friday 1st shift, Saturday and Sunday weekend
  bottomRow: 35, // Monday-Friday 2nd shift
  valuesOffset: 2, // operators (B), hours (C), downtime (D)
  scheduledOffsets: [4, 17],
  unscheduledOffsets: [19, 27]
};

// Day 0 = Monday. Which block holds each day and shift.
Gate.blockPosition = function (dayIndex, shift) {
  var L = Gate.LAYOUT;
  if (shift === "2nd") return dayIndex <= 4 ? { top: L.bottomRow, k: dayIndex } : null;
  if (shift === "1st") return dayIndex <= 4 ? { top: L.topRow, k: dayIndex } : null;
  if (shift === "wknd") return dayIndex >= 5 ? { top: L.topRow, k: dayIndex } : null;
  return null;
};

Gate.allCells = function () {
  return Gate.PLANT.areas.reduce(function (all, a) { return all.concat(a.cells); }, []);
};

/**
 * The areas and cells on the all-cells screen: `list` (from Dashboard Settings.xlsx, via
 * the data) when there is one, else PLANT.showCells; an empty list shows every cell.
 */
Gate.shownAreas = function (list) {
  var show = Array.isArray(list) ? list : Gate.PLANT.showCells || [];
  var lower = show.map(function (c) { return String(c).toLowerCase(); });
  return Gate.PLANT.areas.map(function (a) {
    return { name: a.name, cells: show.length ? a.cells.filter(function (c) { return lower.indexOf(c.toLowerCase()) >= 0; }) : a.cells.slice() };
  }).filter(function (a) { return a.cells.length; });
};
