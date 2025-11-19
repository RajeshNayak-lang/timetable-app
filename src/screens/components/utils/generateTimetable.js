// src/utils/generateTimetable.js
/**
 * params: {
 *   sections: [ "A", "B" ],
 *   days: 5,
 *   periods: 8,
 *   lunch: 4,            // optional single lunch period index (0-based)
 *   break: 2,            // optional single break period index (0-based)
 *   breaks: [2, 5],      // optional array of break period indices (alternative to break)
 *   subjectsPerSection: { A: { Math:6, English:5 }, ... },
 *   teacherForSubject: { Math: "T1", English: "T2" }
 * }
 *
 * Returns: { sectionName: grid } where grid is [day][period] strings
 */
export default function generateTimetable(params = {}) {
  const {
    sections = ["A"],
    days = 5,
    periods = 8,
    lunch = -1,
    break: singleBreak = -1,
    breaks = [],
    subjectsPerSection = {},
    teacherForSubject = {},
  } = params;

  // unify break indices into a Set for quick checks
  const breakSet = new Set();
  if (Array.isArray(breaks)) breaks.forEach(b => {
    const bi = Number(b);
    if (!Number.isNaN(bi) && bi >= 0 && bi < periods) breakSet.add(bi);
  });
  const sb = Number(singleBreak);
  if (!Number.isNaN(sb) && sb >= 0 && sb < periods) breakSet.add(sb);

  const lunchIndex = (Number.isInteger(lunch) ? lunch : (Number(lunch) || -1));

  const timetables = {};

  // helper: build slot list of available (day,period) pairs excluding break/lunch
  const availableSlots = [];
  for (let d = 0; d < days; d++) {
    for (let p = 0; p < periods; p++) {
      if (p === lunchIndex) continue;
      if (breakSet.has(p)) continue;
      availableSlots.push({ day: d, period: p });
    }
  }

  // fallback subjects
  const fallbackSubjects = ["Math", "Physics", "Chemistry", "English", "Computer"];

  sections.forEach(sec => {
    // init grid with "FREE" then set BREAK/LUNCH markers
    const grid = Array.from({ length: days }, () => Array.from({ length: periods }, () => "FREE"));

    // mark lunch and breaks
    if (lunchIndex >= 0 && lunchIndex < periods) {
      for (let d = 0; d < days; d++) grid[d][lunchIndex] = "LUNCH";
    }
    if (breakSet.size > 0) {
      for (let d = 0; d < days; d++) {
        breakSet.forEach(bi => {
          if (bi >= 0 && bi < periods) grid[d][bi] = "BREAK";
        });
      }
    }

    // build subject flattened list for this section
    const subjReq = [];
    const subjMap = subjectsPerSection[sec] || null;

    if (subjMap && Object.keys(subjMap).length > 0) {
      Object.keys(subjMap).forEach(s => {
        const cnt = parseInt(subjMap[s], 10) || 0;
        for (let i = 0; i < cnt; i++) subjReq.push(s);
      });
    } else {
      // fallback: fill available slots with fallback subjects
      let i = 0;
      const totalSlots = availableSlots.length;
      while (subjReq.length < totalSlots) {
        subjReq.push(fallbackSubjects[i % fallbackSubjects.length]);
        i++;
      }
    }

    // place subjects into available slots round-robin with simple checks
    let slotPointer = 0;
    const teacherOccupied = {}; // teacher -> set of "day_period" strings

    const placeAtSlot = (slotIdx, subj) => {
      const { day, period } = availableSlots[slotIdx];
      if (grid[day][period] !== "FREE") return false;

      const teacher = teacherForSubject[subj] || null;
      const key = `${day}_${period}`;
      if (teacher && teacherOccupied[teacher] && teacherOccupied[teacher].has(key)) return false;

      // avoid more than 2 occurrences of same subject per day if possible
      let sameDayCount = 0;
      for (let p = 0; p < periods; p++) {
        if (grid[day][p] === subj) sameDayCount++;
      }
      if (sameDayCount >= 2) return false;

      grid[day][period] = teacher ? `${subj}\n(${teacher})` : subj;
      if (teacher) {
        teacherOccupied[teacher] = teacherOccupied[teacher] || new Set();
        teacherOccupied[teacher].add(key);
      }
      return true;
    };

    for (let r = 0; r < subjReq.length; r++) {
      const subj = subjReq[r];
      let placed = false;
      // try cycle through availableSlots starting from slotPointer
      for (let i = 0; i < availableSlots.length; i++) {
        const idx = (slotPointer + i) % availableSlots.length;
        if (placeAtSlot(idx, subj)) {
          placed = true;
          slotPointer = (idx + 1) % availableSlots.length;
          break;
        }
      }
      if (!placed) {
        // force place into any free available slot ignoring soft rules
        for (let i = 0; i < availableSlots.length; i++) {
          const { day, period } = availableSlots[i];
          if (grid[day][period] === "FREE") {
            grid[day][period] = subj;
            placed = true;
            break;
          }
        }
      }
    }

    timetables[sec] = grid;
  });

  return timetables;
}
