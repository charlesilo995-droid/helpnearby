import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { isSupabaseConfigured, supabase } from "../lib/supabase";

type Category = { id: string; name: string; slug: string; icon_name: string | null };
type Service = { id: string; title: string; description: string; price: number; currency: string; pricing_type: string; city: string | null; region: string | null; country: string | null; category_id: string | null };

const icons: Record<string, string> = { cleaning: "🧹", repairs: "🔧", moving: "🚚", gardening: "🌿", beauty: "💇", tutoring: "📚", "pet-care": "🐾" };

type HomeScreenProps = { onOpenAuth: (accountType: "customer" | "provider", mode: "signin" | "signup") => void; onOpenProfile: () => void };

export default function HomeScreen({ onOpenAuth, onOpenProfile }: HomeScreenProps) {
  const [search, setSearch] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase) { setLoading(false); setError("Add your Supabase URL and publishable key to enable live marketplace data."); return; }
      const [cats, listings] = await Promise.all([
        supabase.from("service_categories").select("id,name,slug,icon_name").order("sort_order"),
        supabase.from("services").select("id,title,description,price,currency,pricing_type,city,region,country,category_id").eq("status", "active").order("created_at", { ascending: false }).limit(24),
      ]);
      if (!active) return;
      if (cats.error) setError(cats.error.message); else setCategories((cats.data ?? []) as Category[]);
      if (listings.error) setError(listings.error.message); else setServices((listings.data ?? []) as Service[]);
      setLoading(false);
    }
    load().catch((e: unknown) => { if (active) { setError(e instanceof Error ? e.message : "Unable to load services."); setLoading(false); } });
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => services.filter(s => {
    const q = search.trim().toLowerCase();
    const matchesText = !q || [s.title, s.description, s.city, s.region, s.country].filter(Boolean).join(" ").toLowerCase().includes(q);
    return matchesText && (!categoryId || s.category_id === categoryId);
  }), [services, search, categoryId]);

  return <ScrollView contentContainerStyle={styles.page}>
    <View style={styles.header}>
      <View style={styles.logo}><Text style={styles.logoText}>H</Text></View>
      <View style={{ flex: 1, marginLeft: 10 }}><Text style={styles.brand}>HelpNearby</Text><Text style={styles.tagline}>Local help. Wherever you are.</Text></View>
      <View style={{ flexDirection: "row", gap: 8 }}><TouchableOpacity style={styles.outlineButton} onPress={() => onOpenAuth("customer", "signin")}><Text style={styles.greenText}>Sign in</Text></TouchableOpacity><TouchableOpacity style={styles.outlineButton} onPress={onOpenProfile}><Text style={styles.greenText}>My account</Text></TouchableOpacity></View>
    </View>
    <View style={styles.hero}>
      <Text style={styles.eyebrow}>YOUR NEIGHBOURHOOD, CONNECTED</Text>
      <Text style={styles.heroTitle}>Find the right help,</Text><Text style={styles.heroAccent}>right around you.</Text>
      <Text style={styles.body}>Discover skilled people for everyday tasks, home services and more.</Text>
      <TextInput value={search} onChangeText={setSearch} placeholder="What service do you need?" placeholderTextColor="#81908B" style={styles.search} returnKeyType="search" />
      <TouchableOpacity style={styles.primary} onPress={() => setCategoryId(null)}><Text style={styles.primaryText}>Explore services  →</Text></TouchableOpacity>
      <Text style={styles.hint}>Available for local communities worldwide</Text>
    </View>
    <View style={styles.sectionHead}><View><Text style={styles.sectionTitle}>Explore by category</Text><Text style={styles.muted}>What can we help you with?</Text></View><TouchableOpacity onPress={() => setCategoryId(null)}><Text style={styles.greenText}>View all</Text></TouchableOpacity></View>
    <View style={styles.grid}>{categories.map(c => <TouchableOpacity key={c.id} style={[styles.category, categoryId === c.id && styles.selected]} onPress={() => setCategoryId(categoryId === c.id ? null : c.id)}><Text style={styles.categoryIcon}>{c.icon_name && c.icon_name.length <= 4 ? c.icon_name : icons[c.slug] ?? "✦"}</Text><Text style={styles.categoryName}>{c.name}</Text></TouchableOpacity>)}</View>
    <View style={styles.sectionHead}><View><Text style={styles.sectionTitle}>Services near you</Text><Text style={styles.muted}>Recently published services</Text></View>{loading ? <ActivityIndicator color="#087F5B" /> : null}</View>
    {!isSupabaseConfigured && <View style={styles.notice}><Text style={styles.noticeTitle}>Connect your marketplace</Text><Text style={styles.muted}>{error}</Text></View>}
    {!!error && isSupabaseConfigured && <Text style={styles.error}>{error}</Text>}
    {!loading && filtered.length === 0 && <View style={styles.empty}><Text style={styles.sectionTitle}>No services listed yet</Text><Text style={styles.muted}>{search || categoryId ? "Try another search or category." : "Published provider services will appear here."}</Text></View>}
    {filtered.map(s => <View key={s.id} style={styles.service}><View style={styles.serviceRow}><Text style={styles.serviceTitle}>{s.title}</Text><Text style={styles.price}>{s.currency.trim()} {Number(s.price).toLocaleString()}</Text></View><Text style={styles.description}>{s.description}</Text><Text style={styles.muted}>{[s.city, s.region, s.country].filter(Boolean).join(", ") || "Location not specified"}</Text><Text style={styles.pricing}>{s.pricing_type.replaceAll("_", " ")}</Text></View>)}
    <TouchableOpacity style={styles.provider} onPress={() => onOpenAuth("provider", "signup")}><View style={{ flex: 1 }}><Text style={styles.providerTitle}>Share your skills.</Text><Text style={styles.providerBody}>Connect with people who need your services.</Text><Text style={styles.providerLink}>Become a provider  →</Text></View><Text style={{ fontSize: 40 }}>🤝</Text></TouchableOpacity>
    <Text style={styles.footer}>HELPNEARBY  •  LOCAL COMMUNITIES, GLOBAL CONNECTIONS</Text>
  </ScrollView>;
}

const styles = StyleSheet.create({
  page: { padding: 22, paddingBottom: 44, maxWidth: 900, width: "100%", alignSelf: "center", backgroundColor: "#F7FAF8" },
  header: { flexDirection: "row", alignItems: "center", marginBottom: 30 },
  logo: { width: 42, height: 42, borderRadius: 14, backgroundColor: "#087F5B", alignItems: "center", justifyContent: "center" },
  logoText: { color: "#fff", fontSize: 23, fontWeight: "800" }, brand: { color: "#10231D", fontSize: 18, fontWeight: "800" }, tagline: { color: "#71817B", fontSize: 11, marginTop: 2 },
  outlineButton: { borderWidth: 1, borderColor: "#D9E5DF", borderRadius: 12, paddingVertical: 10, paddingHorizontal: 15 }, greenText: { color: "#087F5B", fontWeight: "700" },
  hero: { backgroundColor: "#E7F4EE", borderRadius: 26, padding: 24, marginBottom: 34 }, eyebrow: { color: "#087F5B", fontWeight: "800", fontSize: 10, letterSpacing: 1.5, marginBottom: 14 },
  heroTitle: { color: "#10231D", fontSize: 34, lineHeight: 39, fontWeight: "800" }, heroAccent: { color: "#087F5B", fontSize: 34, lineHeight: 39, fontWeight: "800" },
  body: { color: "#52665D", fontSize: 15, lineHeight: 23, marginTop: 13, marginBottom: 20 }, search: { backgroundColor: "#fff", borderRadius: 14, paddingHorizontal: 14, height: 54, color: "#10231D" },
  primary: { backgroundColor: "#087F5B", borderRadius: 14, padding: 16, alignItems: "center", marginTop: 12 }, primaryText: { color: "#fff", fontSize: 15, fontWeight: "800" }, hint: { textAlign: "center", color: "#71817B", fontSize: 11, marginTop: 14 },
  sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }, sectionTitle: { color: "#10231D", fontSize: 21, fontWeight: "800" }, muted: { color: "#71817B", fontSize: 12, marginTop: 4 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 30 }, category: { width: "23%", minWidth: 72, flexGrow: 1, backgroundColor: "#fff", borderRadius: 16, paddingVertical: 17, alignItems: "center", borderWidth: 1, borderColor: "#E8EFEB" },
  selected: { borderColor: "#087F5B", backgroundColor: "#E7F4EE" }, categoryIcon: { fontSize: 25, marginBottom: 8 }, categoryName: { color: "#263B32", fontWeight: "700", fontSize: 11 },
  notice: { backgroundColor: "#FFF8E8", borderRadius: 16, padding: 18, marginBottom: 16 }, noticeTitle: { color: "#6A4A10", fontSize: 15, fontWeight: "800", marginBottom: 6 }, error: { color: "#A33D32", fontSize: 12, marginBottom: 12 },
  empty: { backgroundColor: "#fff", borderRadius: 18, padding: 22, alignItems: "center", marginBottom: 22 }, service: { backgroundColor: "#fff", borderRadius: 16, borderWidth: 1, borderColor: "#E8EFEB", padding: 16, marginBottom: 12 },
  serviceRow: { flexDirection: "row", justifyContent: "space-between", gap: 12 }, serviceTitle: { color: "#10231D", fontSize: 16, fontWeight: "800", flex: 1 }, price: { color: "#087F5B", fontWeight: "800" },
  description: { color: "#52665D", fontSize: 13, lineHeight: 19, marginTop: 8 }, pricing: { color: "#087F5B", fontSize: 10, fontWeight: "700", marginTop: 7, textTransform: "capitalize" },
  provider: { backgroundColor: "#123C30", borderRadius: 22, padding: 22, flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 20 },
  providerTitle: { color: "#fff", fontSize: 21, fontWeight: "800" }, providerBody: { color: "#D3E6DD", fontSize: 13, lineHeight: 20, marginTop: 7 }, providerLink: { color: "#8DE0BA", fontSize: 13, fontWeight: "800", marginTop: 14 },
  footer: { textAlign: "center", color: "#91A099", fontSize: 9, letterSpacing: 1, marginTop: 28 },
});
