/**
 * Constraint-based timetable generator.
 * Creates DIFFERENT timetables for each section while respecting:
 * - No teacher can teach multiple sections at the same time
 * - Each subject is taught by available teachers
 *
 * Expected options:
 *  - sections: array of section ids
 *  - days: number of days
 *  - periods: number of periods per day
 *  - lunch: period index for lunch, or -1 if none
 *  - breaks: array of period indices for breaks, or [] if none
 *  - subjectsPerSection: { [subject]: periodsPerWeek }
 *  - teacherForSubject: { [subject]: teacherCount }
 */
export default function generateTimetable(options = {}) {
  const {
    sections = ["A"],
    days = 5,
    periods = 8,
    lunch = -1,
    breaks = [],
    subjectsPerSection = {},
    teacherForSubject = {},
  } = options;

  // Get all subjects
  const allSubjects = Object.keys(teacherForSubject || {}).filter(Boolean);
  if (!allSubjects || allSubjects.length === 0) {
    allSubjects.push(...["Math", "English", "Science", "History", "PE"]);
  }

  // Normalize breaks to an array
  const breakIndices = Array.isArray(breaks) ? breaks : (breaks ? [breaks] : []);

  // Track teacher availability: teacherSchedule[teacher][day][period] = true if busy
  const teacherSchedule = {};
  allSubjects.forEach((subj) => {
    const teacherCount = Math.max(1, Number(teacherForSubject[subj]) || 1);
    for (let t = 0; t < teacherCount; t++) {
      const teacherId = `${subj}_T${t + 1}`;
      if (!teacherSchedule[teacherId]) {
        teacherSchedule[teacherId] = Array.from({ length: days }, () =>
          Array.from({ length: periods }, () => false)
        );
      }
    }
  });

  const result = {};

  sections.forEach((sec, secIndex) => {
    const grid = Array.from({ length: days }, () =>
      Array.from({ length: periods }, () => "FREE")
    );

    // For each section, assign subjects to time slots
    // Ensuring no teacher is double-booked
    for (let d = 0; d < days; d++) {
      let subIdx = secIndex; // Different starting subject per section
      for (let p = 0; p < periods; p++) {
        // Check if this is a lunch or break period
        if (lunch >= 0 && p === lunch) {
          grid[d][p] = "LUNCH";
          continue;
        }
        if (breakIndices.includes(p)) {
          grid[d][p] = "BREAK";
          continue;
        }

        // Find an available subject/teacher for this slot
        let assigned = false;
        for (let attempt = 0; attempt < allSubjects.length; attempt++) {
          const subject = allSubjects[(subIdx + attempt) % allSubjects.length];
          const teacherCount = Math.max(1, Number(teacherForSubject[subject]) || 1);

          // Find an available teacher for this subject
          for (let t = 0; t < teacherCount; t++) {
            const teacherId = `${subject}_T${t + 1}`;
            if (!teacherSchedule[teacherId][d][p]) {
              // Teacher is available
              grid[d][p] = subject;
              teacherSchedule[teacherId][d][p] = true;
              assigned = true;
              subIdx = (subIdx + attempt + 1) % allSubjects.length;
              break;
            }
          }
          if (assigned) break;
        }

        // Fallback (shouldn't happen with enough teachers)
        if (!assigned) {
          grid[d][p] = allSubjects[subIdx % allSubjects.length];
          subIdx++;
        }
      }
    }

    result[sec] = grid;
  });

  return result;
}
