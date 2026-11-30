import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { supabase } from "../lib/supabase";

type Category = { id: string; name: string };
type Listing = { id: string; title: string; status: "draft" | "active" | "paused" | "archived"; city: string | null; country: string | null };

type Props = { onBack: () => void };

export default function ProviderScreen({ onBack }: Props) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("0");
  const [currency, setCurrency] = useState("USD");
  const [pricingType, setPricingType] = useState<"fixed" | "hourly" | "quote">("fixed");
  const [city, setCity] = useState("");
  const [region, setRegion] = useState("");
  const [country, setCountry] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!supabase) { setLoading(false); return; }
    setLoading(true);
    const { data: auth, error: authError } = await supabase.auth.getUser();
    if (authError || !auth.user) { setLoading(false); Alert.alert("Sign in required", "Sign in with a provider account to manage services."); onBack(); return; }
    const { data: profile, error: profileError } = await supabase.from("profiles").select("account_type").eq("id", auth.user.id).single();
    if (profileError || profile?.account_type !== "provider") { setLoading(false); Alert.alert("Provider account required", "Only service provider accounts can publish services."); onBack(); return; }
    const [catResult, listResult] = await Promise.all([
      supabase.from("service_categories").select("id,name").order("sort_order"),
      supabase.from("services").select("id,title,status,city,country").eq("provider_id", auth.user.id).order("created_at", { ascending: false }).limit(50),
    ]);
    if (catResult.error) Alert.alert("Categories unavailable", catResult.error.message);
    else { setCategories((catResult.data ?? []) as Category[]); if (catResult.data?.length) setCategoryId(catResult.data[0].id); }
    if (listResult.error) Alert.alert("Services unavailable", listResult.error.message);
    else setListings((listResult.data ?? []) as Listing[]);
    setLoading(false);
  }, [onBack]);

  useEffect(() => { load().catch(e => { setLoading(false); Alert.alert("Could not load services", e instanceof Error ? e.message : "Please try again."); }); }, [load]);

  async function createListing(status: "draft" | "active") {
    if (!supabase) { Alert.alert("Connection required", "Configure the Supabase connection before publishing."); return; }
    const cleanTitle = title.trim();
    const cleanDescription = description.trim();
    const amount = Number(price);
    if (cleanTitle.length < 3 || cleanTitle.length > 120) { Alert.alert("Check service title", "Use between 3 and 120 characters."); return; }
    if (cleanDescription.length < 10 || cleanDescription.length > 5000) { Alert.alert("Check description", "Use between 10 and 5,000 characters."); return; }
    if (!Number.isFinite(amount) || amount < 0) { Alert.alert("Check price", "Enter a valid amount of zero or more."); return; }
    if (!/^[A-Z]{3}$/.test(currency.trim().toUpperCase())) { Alert.alert("Check currency", "Enter a three-letter currency code, such as USD, NGN or GBP."); return; }
    if (!categoryId) { Alert.alert("Choose a category", "Select the category that best describes your service."); return; }
    setSaving(true);
    try {
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (authError || !auth.user) throw new Error("Your session has expired. Please sign in again.");
      const { error } = await supabase.from("services").insert({
        provider_id: auth.user.id, category_id: categoryId, title: cleanTitle, description: cleanDescription,
        price: amount, currency: currency.trim().toUpperCase(), pricing_type: pricingType,
        city: city.trim() || null, region: region.trim() || null, country: country.trim() || null, status,
      });
      if (error) throw error;
      Alert.alert(status === "active" ? "Service published" : "Draft saved", status === "active" ? "Your service is now available in the HelpNearby marketplace." : "You can publish this service later.");
      setTitle(""); setDescription(""); setPrice("0"); setCity(""); setRegion(""); setCountry("");
      await load();
    } catch (e) {
      Alert.alert("Could not save service", e instanceof Error ? e.message : "Please try again.");
    } finally { setSaving(false); }
  }

  async function changeStatus(item: Listing) {
    if (!supabase) return;
    const next = item.status === "active" ? "paused" : "active";
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) { Alert.alert("Sign in required", "Please sign in again."); onBack(); return; }
    const { error } = await supabase.from("services").update({ status: next, updated_at: new Date().toISOString() }).eq("id", item.id).eq("provider_id", auth.user.id);
    if (error) { Alert.alert("Could not update service", error.message); return; }
    setListings(current => current.map(row => row.id === item.id ? { ...row, status: next } : row));
  }

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#087F5B" /><Text style={styles.muted}>Loading provider workspace…</Text></View>;

  return <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
    <TouchableOpacity onPress={onBack} style={styles.back}><Text style={styles.link}>← Back to profile</Text></TouchableOpacity>
    <Text style={styles.eyebrow}>PROVIDER WORKSPACE</Text>
    <Text style={styles.heading}>Your services</Text>
    <Text style={styles.intro}>Create a clear listing so people nearby can understand what you offer and how to contact you.</Text>
    <View style={styles.card}>
      <Text style={styles.section}>Create a service</Text>
      <Text style={styles.label}>Service title</Text>
      <TextInput value={title} onChangeText={setTitle} style={styles.input} placeholder="e.g. Home cleaning and deep cleaning" maxLength={120} />
      <Text style={styles.label}>Category</Text>
      <View style={styles.chips}>{categories.map(c => <TouchableOpacity key={c.id} onPress={() => setCategoryId(c.id)} style={[styles.chip, categoryId === c.id && styles.chipSelected]}><Text style={[styles.chipText, categoryId === c.id && styles.chipTextSelected]}>{c.name}</Text></TouchableOpacity>)}</View>
      <Text style={styles.label}>Description</Text>
      <TextInput value={description} onChangeText={setDescription} style={[styles.input, styles.multiline]} placeholder="Describe your service, experience, what's included and any important details." multiline maxLength={5000} />
      <Text style={styles.label}>Price</Text>
      <View style={styles.row}>
        <TextInput value={price} onChangeText={setPrice} style={[styles.input, styles.priceInput]} placeholder="0" keyboardType="decimal-pad" />
        <TextInput value={currency} onChangeText={setCurrency} style={[styles.input, styles.currencyInput]} placeholder="USD" autoCapitalize="characters" maxLength={3} />
      </View>
      <Text style={styles.label}>Pricing method</Text>
      <View style={styles.row}>
        {(["fixed", "hourly", "quote"] as const).map(p => <TouchableOpacity key={p} onPress={() => setPricingType(p)} style={[styles.priceChoice, pricingType === p && styles.chipSelected]}><Text style={[styles.chipText, pricingType === p && styles.chipTextSelected]}>{p === "quote" ? "Get a quote" : p === "hourly" ? "Per hour" : "Fixed price"}</Text></TouchableOpacity>)}
      </View>
      <Text style={styles.label}>Service location</Text>
      <TextInput value={city} onChangeText={setCity} style={styles.input} placeholder="City" />
      <TextInput value={region} onChangeText={setRegion} style={[styles.input, styles.spaced]} placeholder="State / Region" />
      <TextInput value={country} onChangeText={setCountry} style={[styles.input, styles.spaced]} placeholder="Country" />
      <TouchableOpacity style={[styles.primary, saving && styles.disabled]} onPress={() => createListing("active")} disabled={saving}>{saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>Publish service</Text>}</TouchableOpacity>
      <TouchableOpacity style={[styles.secondary, saving && styles.disabled]} onPress={() => createListing("draft")} disabled={saving}><Text style={styles.link}>Save as draft</Text></TouchableOpacity>
    </View>
    <View style={styles.card}>
      <Text style={styles.section}>Manage your listings</Text>
      {listings.length === 0 ? <Text style={styles.muted}>Your services will appear here after you create one.</Text> : listings.map(item => <View key={item.id} style={styles.listing}>
        <View style={{ flex: 1 }}><Text style={styles.listingTitle}>{item.title}</Text><Text style={styles.muted}>{[item.city, item.country].filter(Boolean).join(", ") || "Location not set"}</Text><Text style={styles.status}>{item.status.toUpperCase()}</Text></View>
        {(item.status === "active" || item.status === "paused") && <TouchableOpacity onPress={() => changeStatus(item)} style={styles.smallButton}><Text style={styles.link}>{item.status === "active" ? "Pause" : "Publish"}</Text></TouchableOpacity>}
      </View>)}
    </View>
  </ScrollView>;
}

const styles = StyleSheet.create({
  page: { padding: 22, paddingBottom: 48, width: "100%", maxWidth: 760, alignSelf: "center", backgroundColor: "#F7FAF8" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, backgroundColor: "#F7FAF8" },
  back: { paddingVertical: 12, marginBottom: 18 }, link: { color: "#087F5B", fontWeight: "800" },
  eyebrow: { color: "#087F5B", fontSize: 10, fontWeight: "900", letterSpacing: 1.4 }, heading: { color: "#10231D", fontSize: 30, fontWeight: "900", marginTop: 8 },
  intro: { color: "#71817B", fontSize: 13, lineHeight: 20, marginTop: 8, marginBottom: 20 },
  card: { backgroundColor: "#fff", borderRadius: 18, padding: 18, borderWidth: 1, borderColor: "#E8EFEB", marginBottom: 18 },
  section: { color: "#10231D", fontSize: 18, fontWeight: "900", marginBottom: 8 }, label: { color: "#263B32", fontWeight: "800", fontSize: 12, marginTop: 15, marginBottom: 7 },
  input: { borderWidth: 1, borderColor: "#DFE9E3", borderRadius: 12, paddingHorizontal: 13, minHeight: 49, color: "#10231D", backgroundColor: "#fff" },
  multiline: { height: 120, paddingTop: 12, textAlignVertical: "top" }, row: { flexDirection: "row", gap: 9, alignItems: "center" }, priceInput: { flex: 1 }, currencyInput: { width: 92 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 }, chip: { borderWidth: 1, borderColor: "#DFE9E3", borderRadius: 30, paddingVertical: 9, paddingHorizontal: 12, backgroundColor: "#fff" },
  chipSelected: { borderColor: "#087F5B", backgroundColor: "#E7F4EE" }, chipText: { color: "#52665D", fontSize: 11, fontWeight: "700" }, chipTextSelected: { color: "#087F5B" },
  priceChoice: { flex: 1, alignItems: "center", borderWidth: 1, borderColor: "#DFE9E3", borderRadius: 12, paddingVertical: 12, backgroundColor: "#fff" },
  spaced: { marginTop: 9 }, primary: { backgroundColor: "#087F5B", borderRadius: 13, padding: 16, alignItems: "center", marginTop: 22, minHeight: 52, justifyContent: "center" },
  primaryText: { color: "#fff", fontWeight: "900" }, secondary: { borderWidth: 1, borderColor: "#CFE1D7", borderRadius: 13, padding: 14, alignItems: "center", marginTop: 10 }, disabled: { opacity: 0.6 },
  listing: { flexDirection: "row", alignItems: "center", borderTopWidth: 1, borderTopColor: "#EEF2EF", paddingVertical: 14, gap: 12 }, listingTitle: { color: "#10231D", fontSize: 14, fontWeight: "800" },
  status: { color: "#087F5B", fontSize: 9, fontWeight: "900", letterSpacing: 1, marginTop: 6 }, smallButton: { borderWidth: 1, borderColor: "#CFE1D7", borderRadius: 10, paddingVertical: 9, paddingHorizontal: 12 },
  muted: { color: "#71817B", fontSize: 12, marginTop: 4 },
});
