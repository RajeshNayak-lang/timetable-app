import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  Button,
  ScrollView,
  StyleSheet,
  Alert,
  TouchableOpacity,
} from "react-native";

function NumberInput({ label, value, onChange, placeholder = "0" }) {
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        keyboardType="number-pad"
        value={String(value ?? "")}
        placeholder={placeholder}
        onChangeText={(t) => {
          if (t === "") return onChange("");
          const digits = t.replace(/[^0-9]/g, "");
          onChange(digits === "" ? "" : Number(digits));
        }}
      />
    </View>
  );
}

export default function SetupScreen({ navigation }) {
  const [numSubjects, setNumSubjects] = useState(3);
  const [numClassrooms, setNumClassrooms] = useState(3);
  const [periodLengthMin, setPeriodLengthMin] = useState(45);
  const [sectionsStr, setSectionsStr] = useState("A,B,C");
  const [startHour, setStartHour] = useState(9);
  const [startMinute, setStartMinute] = useState(0);
  const [endHour, setEndHour] = useState(17);
  const [endMinute, setEndMinute] = useState(0);
  const [subjects, setSubjects] = useState([]);

  useEffect(() => {
    const n = Number(numSubjects) || 0;
    setSubjects((prev) => {
      const copy = [...prev];
      while (copy.length < n) {
        copy.push({
          name: "",
          teachersCount: 1,
          periodsPerWeek: 4,
          isLab: false,
        });
      }
      if (copy.length > n) copy.length = n;
      return copy;
    });
  }, [numSubjects]);

  const updateSubject = (index, patch) => {
    setSubjects((prev) => {
      const copy = prev.map((s, i) => (i === index ? { ...s, ...patch } : s));
      return copy;
    });
  };

  const addSubjectRow = () => setNumSubjects((v) => (Number(v) || 0) + 1);

  const validateAndSubmit = () => {
    const nSubjects = Number(numSubjects) || 0;
    const nClassrooms = Number(numClassrooms) || 0;
    const pl = Number(periodLengthMin) || 0;

    if (nSubjects <= 0) {
      Alert.alert("Validation", "Please enter at least one subject.");
      return;
    }
    if (nClassrooms <= 0) {
      Alert.alert("Validation", "Please enter at least one classroom.");
      return;
    }
    if (pl <= 0) {
      Alert.alert(
        "Validation",
        "Please enter a valid period length in minutes."
      );
      return;
    }

    const sectionsList = sectionsStr
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    if (sectionsList.length === 0) {
      Alert.alert(
        "Validation",
        "Please enter at least one section (e.g., A,B,C)."
      );
      return;
    }

    for (let i = 0; i < subjects.length; i++) {
      const s = subjects[i];
      if (!s || !s.name || s.name.trim() === "") {
        Alert.alert("Validation", `Please provide a name for subject #${i + 1}.`);
        return;
      }
      if (!Number.isInteger(s.teachersCount) || s.teachersCount <= 0) {
        Alert.alert(
          "Validation",
          `Teachers count for "${s.name}" must be >= 1.`
        );
        return;
      }
      if (!Number.isInteger(s.periodsPerWeek) || s.periodsPerWeek < 0) {
        Alert.alert(
          "Validation",
          `Periods per week for "${s.name}" must be 0 or a positive integer.`
        );
        return;
      }
    }

    const subjectsPerSection = {};
    const teacherForSubject = {};

    const subjectNames = Array.isArray(subjects)
      ? subjects.map((s) => (s && s.name ? s.name : String(s)))
      : [];

    subjects.forEach((s) => {
      subjectsPerSection[s.name] = Number(s.periodsPerWeek) || 0;
      teacherForSubject[s.name] = Number(s.teachersCount) || 0;
    });

    const payload = {
      sections: sectionsList,
      subjects: subjectNames,
      numClassrooms: nClassrooms,
      periodLengthMin: pl,
      subjectsPerSection,
      teacherForSubject,
      break: -1,
      lunch: -1,
      startHour: Number(startHour) || 9,
      startMinute: Number(startMinute) || 0,
      endHour: Number(endHour) || 17,
      endMinute: Number(endMinute) || 0,
      subjectsWithDetails: subjects,
    };

    navigation.navigate("Timetable", { config: payload });
  };

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text style={styles.h1}>Setup Timetable Inputs</Text>

      <NumberInput
        label="Number of subjects"
        value={numSubjects}
        onChange={setNumSubjects}
      />

      <NumberInput
        label="Number of classrooms"
        value={numClassrooms}
        onChange={setNumClassrooms}
      />

      <View style={{ marginBottom: 12 }}>
        <Text style={styles.label}>
          Sections (comma-separated, e.g., A,B,C,D)
        </Text>
        <TextInput
          style={styles.input}
          value={sectionsStr}
          onChangeText={setSectionsStr}
          placeholder="A,B,C"
        />
      </View>

      <View style={{ flexDirection: "row", gap: 12, marginBottom: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Start Hour</Text>
          <TextInput
            style={styles.input}
            keyboardType="number-pad"
            value={String(startHour ?? "")}
            onChangeText={(t) => {
              const digits = t.replace(/[^0-9]/g, "");
              setStartHour(digits === "" ? "" : Math.min(23, Number(digits)));
            }}
            placeholder="9"
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Start Minute</Text>
          <TextInput
            style={styles.input}
            keyboardType="number-pad"
            value={String(startMinute ?? "")}
            onChangeText={(t) => {
              const digits = t.replace(/[^0-9]/g, "");
              setStartMinute(digits === "" ? "" : Math.min(59, Number(digits)));
            }}
            placeholder="0"
          />
        </View>
      </View>

      <View style={{ flexDirection: "row", gap: 12, marginBottom: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>End Hour</Text>
          <TextInput
            style={styles.input}
            keyboardType="number-pad"
            value={String(endHour ?? "")}
            onChangeText={(t) => {
              const digits = t.replace(/[^0-9]/g, "");
              setEndHour(digits === "" ? "" : Math.min(23, Number(digits)));
            }}
            placeholder="17"
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>End Minute</Text>
          <TextInput
            style={styles.input}
            keyboardType="number-pad"
            value={String(endMinute ?? "")}
            onChangeText={(t) => {
              const digits = t.replace(/[^0-9]/g, "");
              setEndMinute(digits === "" ? "" : Math.min(59, Number(digits)));
            }}
            placeholder="0"
          />
        </View>
      </View>

      <NumberInput
        label="Period length (minutes)"
        value={periodLengthMin}
        onChange={setPeriodLengthMin}
      />

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          marginVertical: 8,
        }}
      >
        <Text style={{ fontWeight: "700" }}>Subjects</Text>
        <TouchableOpacity onPress={addSubjectRow} style={styles.addBtn}>
          <Text style={{ color: "white" }}>+ Add</Text>
        </TouchableOpacity>
      </View>

      {subjects.map((s, i) => (
        <View key={i} style={styles.subjectRow}>
          <Text style={styles.subIndex}>#{i + 1}</Text>
          <View style={{ flex: 1 }}>
            <TextInput
              placeholder="Subject name (e.g. Math)"
              value={s.name}
              onChangeText={(t) => updateSubject(i, { name: t })}
              style={styles.input}
            />
            <View style={{ flexDirection: "row", gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Teachers count</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="number-pad"
                  value={String(s.teachersCount ?? "")}
                  onChangeText={(t) => {
                    const digits = t.replace(/[^0-9]/g, "");
                    updateSubject(i, {
                      teachersCount: digits === "" ? "" : Number(digits),
                    });
                  }}
                />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Periods per week</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="number-pad"
                  value={String(s.periodsPerWeek ?? "")}
                  onChangeText={(t) => {
                    const digits = t.replace(/[^0-9]/g, "");
                    updateSubject(i, {
                      periodsPerWeek: digits === "" ? "" : Number(digits),
                    });
                  }}
                />
              </View>
            </View>
            <TouchableOpacity
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginTop: 8,
                paddingVertical: 6,
              }}
              onPress={() => updateSubject(i, { isLab: !s.isLab })}
            >
              <View
                style={{
                  width: 18,
                  height: 18,
                  borderWidth: 1,
                  borderColor: "#007AFF",
                  borderRadius: 4,
                  backgroundColor: s.isLab ? "#007AFF" : "white",
                  marginRight: 8,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {s.isLab && (
                  <Text
                    style={{
                      color: "white",
                      fontWeight: "bold",
                      fontSize: 12,
                    }}
                  >
                    ✓
                  </Text>
                )}
              </View>
              <Text style={{ color: "#333" }}>Lab</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}

      <View style={{ marginVertical: 18 }}>
        <Button title="Generate Timetable" onPress={validateAndSubmit} />
      </View>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, backgroundColor: "#fff" },
  h1: { fontSize: 20, fontWeight: "700", marginBottom: 12 },
  label: { marginBottom: 6, color: "#333" },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    padding: 8,
    borderRadius: 6,
    marginBottom: 8,
  },
  subjectRow: { flexDirection: "row", alignItems: "flex-start", marginBottom: 12 },
  subIndex: { width: 30, textAlign: "center", fontWeight: "700", marginTop: 6 },
  addBtn: {
    backgroundColor: "#007AFF",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
});
