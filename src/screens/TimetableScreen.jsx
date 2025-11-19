// src/screens/TimetableScreen.jsx
import React, { useMemo } from "react";
import { View, Text, ScrollView, StyleSheet, Button } from "react-native";
import generateTimetable from "../utils/generateTimetable.js";

// small palette of visually-distinct pastel colors
const COLORS = [
  "#E3F2FD","#FFF3E0","#E8F5E9","#F3E5F5","#FFFDE7","#ECEFF1","#FFEBEE","#EDE7F6","#E0F7FA","#FFF8E1"
];

function formatTime(totalMinutes) {
  const h24 = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  const suffix = h24 >= 12 ? "PM" : "AM";
  const h12 = ((h24 + 11) % 12) + 1;
  return `${h12}:${m.toString().padStart(2, "0")} ${suffix}`;
}
function buildPeriodLabels(periods, periodLengthMin, startHour = 9, startMinute = 0) {
  const labels = [];
  let cursor = startHour * 60 + startMinute;
  for (let p = 0; p < periods; p++) {
    const start = cursor;
    const end = cursor + periodLengthMin;
    labels.push(`P${p + 1}\n${formatTime(start)}-${formatTime(end)}`);
    cursor = end;
  }
  return labels;
}

// create a deterministic color for each subject string
function subjectColorMap(subjects = []) {
  const map = {};
  subjects.forEach((subj, i) => {
    map[subj] = COLORS[i % COLORS.length];
  });
  return map;
}

export default function TimetableScreen({ route, navigation }) {
  const config = route?.params?.config || {};
  console.log("TimetableScreen config:", config);

  const sections = Array.isArray(config.sections) ? config.sections : (Array.isArray(config.subjects) ? config.subjects : (typeof config.sections === "string" ? config.sections.split(",").map(s => s.trim()) : Object.keys(config.subjectsPerSection||{}) || ["A"]));
  const days = Number.isInteger(config.days) ? config.days : (Number(config.days) || 5);
  const periods = Number.isInteger(config.periods) ? config.periods : (Number(config.periods) || 8);
  const lunch = (typeof config.lunch === "number") ? config.lunch : (config.lunch ? Number(config.lunch) : -1);
  const breaks = Array.isArray(config.breaks) ? config.breaks.map(x=>Number(x)) : (config.break ? [Number(config.break)] : []);

  const periodLengthMin = Number(config.periodLengthMin) || 60;
  const startHour = Number(config.startHour) || 9;
  const startMinute = Number(config.startMinute) || 0;
  const endHour = Number(config.endHour) || 17;
  const endMinute = Number(config.endMinute) || 0;
  const breakDuration = Number(config.breakDuration) || 15;
  const lunchDuration = Number(config.lunchDuration) || 60;
  const subjectsWithDetails = config.subjectsWithDetails || [];

  const subjectsPerSection = config.subjectsPerSection || config.subjectsPerClass || {};
  const teacherForSubject = config.teacherForSubject || {};

  // compute palette mapping from subjects known in subjectsPerSection (or subjects list)
  const allSubjects = useMemo(() => {
    const s = new Set();
    if (Array.isArray(config.subjects)) config.subjects.forEach(x => s.add(x));
    Object.keys(subjectsPerSection||{}).forEach(x => s.add(x));
    return Array.from(s);
  }, [config, subjectsPerSection]);

  const colorFor = useMemo(() => subjectColorMap(allSubjects), [allSubjects]);

  const timetables = useMemo(() => {
    try {
      const out = generateTimetable({
        sections,
        days,
        periods,
        lunch,
        breaks,
        subjectsPerSection,
        teacherForSubject,
      });
      if (!out || typeof out !== "object") throw new Error("invalid generateTimetable output");
      return out;
    } catch (err) {
      console.error("generateTimetable error:", err);
      const fallback = {};
      sections.forEach((s) => {
        fallback[s] = Array.from({ length: days }, () => Array.from({ length: periods }, () => "FREE"));
        if (lunch >= 0 && lunch < periods) for (let d = 0; d < days; d++) fallback[s][d][lunch] = "LUNCH";
        if (Array.isArray(breaks) && breaks.length) for (let d = 0; d < days; d++) breaks.forEach(bi => { if (bi>=0 && bi<periods) fallback[s][d][bi] = "BREAK"; });
      });
      return fallback;
    }
  }, [config]);

  const periodLabels = useMemo(() => buildPeriodLabels(periods, periodLengthMin, startHour, startMinute), [periods, periodLengthMin, startHour, startMinute]);

  return (
    <ScrollView style={styles.page} contentContainerStyle={{ padding: 12 }}>
      <Text style={styles.title}>Generated Timetables</Text>

      <View style={styles.debugBox}>
        <Text style={{ fontWeight: "700" }}>Debug</Text>
        <Text>Sections: {JSON.stringify(sections)}</Text>
        <Text>Days: {days} Periods: {periods} Lunch: {lunch}</Text>
        <Text>Breaks: {JSON.stringify(breaks)}</Text>
        <Text>Period length: {periodLengthMin} min</Text>
        <View style={{ height: 8 }} />
        <Button title="Back" onPress={() => navigation.goBack()} />
      </View>

      {sections.map((sec) => (
        <View key={sec} style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Section: {sec}</Text>

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View>
              <View style={{ flexDirection: "row" }}>
                <View style={[styles.cellHeader, { width: 100 }]}>
                  <Text style={styles.headerText}>Day</Text>
                </View>

                {periodLabels.map((lab, p) => (
                  <View key={p} style={[styles.cellHeader, { width: 130 }]}>
                    <Text style={styles.headerText}>{lab}</Text>
                  </View>
                ))}
              </View>

              {Array.isArray(timetables[sec]) ? timetables[sec].map((row, d) => (
                <View key={d} style={{ flexDirection: "row" }}>
                  <View style={[styles.cell, { width: 100 }]}>
                    <Text style={{ fontWeight: "700" }}>Day {d + 1}</Text>
                  </View>

                  {Array.isArray(row) ? row.map((cellVal, p) => {

                    // ====== INSERTED: handle LUNCH and BREAK cells ======
                    if (cellVal === "LUNCH") {
                      return (
                        <View key={p} style={[styles.cell, { width: 130, minHeight: 60, backgroundColor: "#FFF3E0" }]}>
                          <Text style={{ fontWeight: "700" }}>LUNCH</Text>
                          <Text style={{ fontSize: 11, color: "#666", marginTop: 4 }}>{lunchDuration} min</Text>
                        </View>
                      );
                    }

                    if (cellVal === "BREAK") {
                      return (
                        <View key={p} style={[styles.cell, { width: 130, minHeight: 60, backgroundColor: "#E8F5E9" }]}>
                          <Text style={{ fontWeight: "700" }}>BREAK</Text>
                          <Text style={{ fontSize: 11, color: "#666", marginTop: 4 }}>{breakDuration} min</Text>
                        </View>
                      );
                    }
                    // ====== END INSERTED ======

                    const subj = (typeof cellVal === "string" && cellVal.split("\n")[0]) || String(cellVal || "");
                    const teacher = (() => {
                      // if cellVal includes "(Teacher)" as earlier generator did, extract
                      const m = String(cellVal).match(/\(([^)]+)\)$/);
                      if (m) return m[1];
                      return teacherForSubject[subj] ? (Array.isArray(teacherForSubject[subj]) ? teacherForSubject[subj].join(",") : String(teacherForSubject[subj])) : null;
                    })();

                    const bg = subj && colorFor[subj] ? colorFor[subj] : "#fff";

                    return (
                      <View key={p} style={[styles.cell, { width: 130, minHeight: 60, backgroundColor: bg }]}> 
                        <Text style={{ fontSize: 13, textAlign: "center", fontWeight: "600" }}>{subj}</Text>
                        {teacher ? <Text style={{ fontSize: 11, color: "#333", marginTop: 6 }}>{teacher}</Text> : null}
                      </View>
                    );
                  }) : (
                    <View style={[styles.cell, { width: 130 }]}>
                      <Text>Invalid row</Text>
                    </View>
                  )}
                </View>
              )) : (
                <Text style={{ color: "red" }}>No timetable for {sec}</Text>
              )}
            </View>
          </ScrollView>
        </View>
      ))}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#fff" },
  title: { fontSize: 20, fontWeight: "700", marginBottom: 12 },
  debugBox: { marginBottom: 12, padding: 10, borderWidth: 1, borderColor: "#bbb", backgroundColor: "#f9f9f9" },
  sectionCard: { marginBottom: 18, padding: 8, borderRadius: 8, borderWidth: 1, borderColor: "#ddd" },
  sectionTitle: { fontSize: 16, fontWeight: "600", marginBottom: 8 },
  cellHeader: { borderWidth: 1, borderColor: "#bbb", padding: 8, backgroundColor: "#f0f0f0", alignItems: "center", justifyContent: "center" },
  headerText: { fontWeight: "700", fontSize: 12, textAlign: "center" },
  cell: { borderWidth: 1, borderColor: "#ddd", padding: 8, alignItems: "center", justifyContent: "center" },
});
