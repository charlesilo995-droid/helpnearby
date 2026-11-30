import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const categories = [
  { icon: "🧹", name: "Cleaning" },
  { icon: "🔧", name: "Repairs" },
  { icon: "🚚", name: "Moving" },
  { icon: "🌿", name: "Gardening" },
  { icon: "💇", name: "Beauty" },
  { icon: "📚", name: "Tutoring" },
  { icon: "🐾", name: "Pet care" },
  { icon: "＋", name: "More" },
];

export default function App() {
  const [search, setSearch] = useState("");

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.page}>
        <View style={styles.header}>
          <View style={styles.brandMark}><Text style={styles.brandMarkText}>H</Text></View>
          <View style={styles.brandWords}>
            <Text style={styles.brand}>HelpNearby</Text>
            <Text style={styles.tagline}>Local help. Wherever you are.</Text>
          </View>
          <TouchableOpacity style={styles.signIn} accessibilityRole="button">
            <Text style={styles.signInText}>Sign in</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.hero}>
          <Text style={styles.eyebrow}>YOUR NEIGHBOURHOOD, CONNECTED</Text>
          <Text style={styles.heading}>Find the right help,</Text>
          <Text style={styles.headingAccent}>right around you.</Text>
          <Text style={styles.subheading}>
            Discover skilled people for everyday tasks, home services and more.
          </Text>
          <View style={styles.searchBox}>
            <Text style={styles.searchIcon}>⌕</Text>
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="What service do you need?"
              placeholderTextColor="#81908B"
              style={styles.searchInput}
              returnKeyType="search"
              accessibilityLabel="Search for a service"
            />
          </View>
          <TouchableOpacity style={styles.primaryButton} accessibilityRole="button">
            <Text style={styles.primaryButtonText}>Explore services  →</Text>
          </TouchableOpacity>
          <Text style={styles.locationHint}>Available for local communities worldwide</Text>
        </View>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Explore by category</Text>
            <Text style={styles.sectionSubtitle}>What can we help you with?</Text>
          </View>
          <Text style={styles.viewAll}>View all</Text>
        </View>
        <View style={styles.categoryGrid}>
          {categories.map((item) => (
            <TouchableOpacity key={item.name} style={styles.categoryCard} accessibilityRole="button">
              <Text style={styles.categoryIcon}>{item.icon}</Text>
              <Text style={styles.categoryName}>{item.name}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.providerBanner}>
          <View style={styles.providerCopy}>
            <Text style={styles.providerTitle}>Share your skills.</Text>
            <Text style={styles.providerText}>Connect with people who need your services.</Text>
            <Text style={styles.providerLink}>Become a provider  →</Text>
          </View>
          <Text style={styles.providerEmoji}>🤝</Text>
        </View>

        <Text style={styles.footer}>HELPNEARBY  •  LOCAL COMMUNITIES, GLOBAL CONNECTIONS</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F7FAF8" },
  page: { padding: 22, paddingBottom: 44, maxWidth: 900, width: "100%", alignSelf: "center" },
  header: { flexDirection: "row", alignItems: "center", marginBottom: 30 },
  brandMark: { width: 42, height: 42, borderRadius: 14, backgroundColor: "#087F5B", alignItems: "center", justifyContent: "center" },
  brandMarkText: { color: "#FFFFFF", fontSize: 23, fontWeight: "800" },
  brandWords: { marginLeft: 10, flex: 1 },
  brand: { color: "#10231D", fontSize: 18, fontWeight: "800" },
  tagline: { color: "#71817B", fontSize: 11, marginTop: 2 },
  signIn: { borderWidth: 1, borderColor: "#D9E5DF", borderRadius: 12, paddingVertical: 10, paddingHorizontal: 15 },
  signInText: { color: "#087F5B", fontWeight: "700" },
  hero: { backgroundColor: "#E7F4EE", borderRadius: 26, padding: 24, marginBottom: 34 },
  eyebrow: { color: "#087F5B", fontWeight: "800", fontSize: 10, letterSpacing: 1.5, marginBottom: 14 },
  heading: { color: "#10231D", fontSize: 34, lineHeight: 39, fontWeight: "800" },
  headingAccent: { color: "#087F5B", fontSize: 34, lineHeight: 39, fontWeight: "800" },
  subheading: { color: "#52665D", fontSize: 15, lineHeight: 23, marginTop: 13, marginBottom: 20, maxWidth: 470 },
  searchBox: { backgroundColor: "#FFFFFF", borderRadius: 14, paddingHorizontal: 14, height: 54, flexDirection: "row", alignItems: "center" },
  searchIcon: { color: "#087F5B", fontSize: 26, marginRight: 9 },
  searchInput: { flex: 1, color: "#10231D", fontSize: 14, outlineStyle: "none" } as any,
  primaryButton: { backgroundColor: "#087F5B", borderRadius: 14, padding: 16, alignItems: "center", marginTop: 12 },
  primaryButtonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },
  locationHint: { textAlign: "center", color: "#71817B", fontSize: 11, marginTop: 14 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  sectionTitle: { color: "#10231D", fontSize: 21, fontWeight: "800" },
  sectionSubtitle: { color: "#71817B", fontSize: 12, marginTop: 4 },
  viewAll: { color: "#087F5B", fontWeight: "700", fontSize: 13 },
  categoryGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 30 },
  categoryCard: { width: "23%", minWidth: 72, flexGrow: 1, backgroundColor: "#FFFFFF", borderRadius: 16, paddingVertical: 17, alignItems: "center", borderWidth: 1, borderColor: "#E8EFEB" },
  categoryIcon: { fontSize: 25, marginBottom: 8 },
  categoryName: { color: "#263B32", fontWeight: "700", fontSize: 11 },
  providerBanner: { backgroundColor: "#123C30", borderRadius: 22, padding: 22, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  providerCopy: { flex: 1, paddingRight: 12 },
  providerTitle: { color: "#FFFFFF", fontSize: 21, fontWeight: "800" },
  providerText: { color: "#D3E6DD", fontSize: 13, lineHeight: 20, marginTop: 7 },
  providerLink: { color: "#8DE0BA", fontSize: 13, fontWeight: "800", marginTop: 14 },
  providerEmoji: { fontSize: 42 },
  footer: { textAlign: "center", color: "#91A099", fontSize: 9, letterSpacing: 1, marginTop: 28 },
});
