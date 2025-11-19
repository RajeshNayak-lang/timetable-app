import React from "react";
import { View, Text, Button, StyleSheet } from "react-native";

export default function InputScreen({ navigation }) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Input Screen</Text>
      <Text style={styles.note}>This is a placeholder Input screen.</Text>
      <Button title="Go to Timetable" onPress={() => navigation.navigate("Timetable")} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", padding: 16 },
  title: { fontSize: 20, fontWeight: "700", marginBottom: 8 },
  note: { marginBottom: 12, color: "#444" },
});
