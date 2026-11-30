import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { supabase } from "../lib/supabase";

type Profile = { id: string; display_name: string | null; account_type: "customer" | "provider"; phone: string | null; bio: string | null; city: string | null; region: string | null; country: string | null };
type Listing = { id: string; title: string; status: string; city: string | null; country: string | null };

type Props = { onBack: () => void; onSignedOut: () => void; onManageServices: () => void };

export default function ProfileScreen({ onBack, onSignedOut, onManageServices }: Props) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [city, setCity] = useState("");
  const [region, setRegion] = useState("");
  const [country, setCountry] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase) { setLoading(false); return; }
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (authError || !auth.user) { if (active) { setLoading(false); Alert.alert("Sign in required", "Please sign in to view your account."); onSignedOut(); } return; }
      const profileFields = "id,display_name,account_type,phone,bio,city,region,country";
      const { data, error } = await supabase.from("profiles").select(profileFields).eq("id", auth.user.id).maybeSingle();
      if (!active) return;
      if (error) throw error;
      let resolvedProfile = data;
      // Recover gracefully if an older or interrupted signup did not create its profile row.
      if (!resolvedProfile) {
        const metadata = auth.user.user_metadata ?? {};
        const fallbackName = String(metadata.display_name ?? metadata.full_name ?? auth.user.email?.split("@")[0] ?? "HelpNearby member").trim().slice(0, 80) || "HelpNearby member";
        const fallbackType = metadata.account_type === "provider" ? "provider" : "customer";
        const { data: created, error: createError } = await supabase.from("profiles").upsert({
          id: auth.user.id, display_name: fallbackName, account_type: fallbackType,
        }, { onConflict: "id" }).select(profileFields).single();
        if (createError) throw createError;
        resolvedProfile = created;
      }
      const p = resolvedProfile as Profile;
      setProfile(p); setName(p.display_name ?? ""); setPhone(p.phone ?? ""); setBio(p.bio ?? "");
      setCity(p.city ?? ""); setRegion(p.region ?? ""); setCountry(p.country ?? "");
      setEmail(auth.user.email ?? "");
      if (p.account_type === "provider") {
        const { data: rows, error: listingError } = await supabase.from("services").select("id,title,status,city,country").eq("provider_id", auth.user.id).order("created_at", { ascending: false }).limit(30);
        if (!active) return;
        if (listingError) Alert.alert("Listings unavailable", listingError.message);
        setListings((rows ?? []) as Listing[]);
      }
      setLoading(false);
    }
    load().catch(e => { if (active) { setLoading(false); Alert.alert("Unable to load account", e instanceof Error ? e.message : "Please try again."); } });
    return () => { active = false; };
  }, [onSignedOut]);

  async function save() {
    if (!supabase || !profile) return;
    setSaving(true);
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) { setSaving(false); onSignedOut(); return; }
    const { data, error } = await supabase.from("profiles").update({
      display_name: name.trim(), phone: phone.trim() || null, bio: bio.trim() || null,
      city: city.trim() || null, region: region.trim() || null, country: country.trim() || null,
      updated_at: new Date().toISOString(),
    }).eq("id", auth.user.id).select("id,display_name,account_type,phone,bio,city,region,country").single();
    setSaving(false);
    if (error) { Alert.alert("Could not save", error.message); return; }
    setProfile(data as Profile); Alert.alert("Profile saved", "Your HelpNearby profile has been updated.");
  }

  async function signOut() {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) { Alert.alert("Sign-out failed", error.message); return; }
    onSignedOut();
  }

  const activeCount = listings.filter(x => x.status === "active").length;
  const draftCount = listings.filter(x => x.status === "draft").length;

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#087F5B" /><Text style={styles.muted}>Loading your account…</Text></View>;
  if (!profile) return <View style={styles.center}><Text style={styles.heading}>Account not available</Text><TouchableOpacity onPress={onBack}><Text style={styles.link}>Back to HelpNearby</Text></TouchableOpacity></View>;

  return <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
    <TouchableOpacity onPress={onBack} style={styles.back}><Text style={styles.link}>← Back to HelpNearby</Text></TouchableOpacity>
    <Text style={styles.eyebrow}>YOUR HELPBNEARBY ACCOUNT</Text>
    <Text style={styles.heading}>My profile</Text>
    <View style={styles.accountCard}>
      <View style={styles.avatar}><Text style={styles.avatarText}>{(name.trim()[0] || "H").toUpperCase()}</Text></View>
      <View style={{ flex: 1 }}><Text style={styles.cardTitle}>{name || "HelpNearby member"}</Text><Text style={styles.muted}>{email}</Text><Text style={styles.role}>{profile.account_type === "provider" ? "SERVICE PROVIDER" : "CUSTOMER"}</Text></View>
    </View>
    {profile.account_type === "provider" && <View style={styles.dashboard}>
      <Text style={styles.sectionTitle}>Provider dashboard</Text>
      <TouchableOpacity style={styles.manageButton} onPress={onManageServices}><Text style={styles.manageButtonText}>Create and manage services  →</Text></TouchableOpacity>
      <Text style={styles.muted}>A quick overview of your services.</Text>
      <View style={styles.stats}>
        <View style={styles.stat}><Text style={styles.statNumber}>{listings.length}</Text><Text style={styles.statLabel}>Total listings</Text></View>
        <View style={styles.stat}><Text style={styles.statNumber}>{activeCount}</Text><Text style={styles.statLabel}>Published</Text></View>
        <View style={styles.stat}><Text style={styles.statNumber}>{draftCount}</Text><Text style={styles.statLabel}>Drafts</Text></View>
      </View>
      <Text style={styles.sectionTitle}>My services</Text>
      {listings.length === 0 ? <Text style={styles.empty}>You haven't published a service yet. Your services will appear here.</Text> : listings.map(item => <View key={item.id} style={styles.listing}><View style={{ flex: 1 }}><Text style={styles.cardTitle}>{item.title}</Text><Text style={styles.muted}>{[item.city, item.country].filter(Boolean).join(", ") || "Location not set"}</Text></View><Text style={[styles.status, item.status === "active" ? styles.active : styles.inactive]}>{item.status}</Text></View>)}
      <Text style={styles.note}>Manage your public service listings from the provider workspace.</Text>
    </View>}
    <View style={styles.formCard}>
      <Text style={styles.sectionTitle}>Personal information</Text>
      <Text style={styles.label}>Full name</Text><TextInput value={name} onChangeText={setName} style={styles.input} placeholder="Your name" />
      <Text style={styles.label}>Phone number</Text><TextInput value={phone} onChangeText={setPhone} style={styles.input} placeholder="Phone number" keyboardType="phone-pad" />
      <Text style={styles.label}>About you</Text><TextInput value={bio} onChangeText={setBio} style={[styles.input, styles.multiline]} placeholder="A short introduction" multiline />
      <Text style={styles.label}>City</Text><TextInput value={city} onChangeText={setCity} style={styles.input} placeholder="City" />
      <Text style={styles.label}>State / Region</Text><TextInput value={region} onChangeText={setRegion} style={styles.input} placeholder="State or region" />
      <Text style={styles.label}>Country</Text><TextInput value={country} onChangeText={setCountry} style={styles.input} placeholder="Country" />
      <TouchableOpacity style={[styles.primary, saving && styles.disabled]} onPress={save} disabled={saving}>{saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>Save profile</Text>}</TouchableOpacity>
    </View>
    <TouchableOpacity style={styles.signout} onPress={signOut}><Text style={styles.signoutText}>Sign out</Text></TouchableOpacity>
  </ScrollView>;
}

const styles = StyleSheet.create({
  page: { padding: 22, paddingBottom: 50, width: "100%", maxWidth: 760, alignSelf: "center", backgroundColor: "#F7FAF8" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, backgroundColor: "#F7FAF8" },
  back: { paddingVertical: 12, marginBottom: 18 }, link: { color: "#087F5B", fontWeight: "800" },
  eyebrow: { color: "#087F5B", fontSize: 10, fontWeight: "800", letterSpacing: 1.3 }, heading: { color: "#10231D", fontSize: 30, fontWeight: "800", marginTop: 8, marginBottom: 20 },
  accountCard: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: "#fff", borderRadius: 18, padding: 18, borderWidth: 1, borderColor: "#E8EFEB", marginBottom: 18 },
  avatar: { width: 54, height: 54, borderRadius: 18, backgroundColor: "#E7F4EE", alignItems: "center", justifyContent: "center" }, avatarText: { color: "#087F5B", fontSize: 24, fontWeight: "800" },
  cardTitle: { color: "#10231D", fontSize: 15, fontWeight: "800" }, muted: { color: "#71817B", fontSize: 12, marginTop: 4 }, role: { color: "#087F5B", fontSize: 9, fontWeight: "900", letterSpacing: 1, marginTop: 7 },
  dashboard: { backgroundColor: "#E7F4EE", borderRadius: 18, padding: 18, marginBottom: 18 }, sectionTitle: { color: "#10231D", fontSize: 18, fontWeight: "800", marginBottom: 6 },
  manageButton: { backgroundColor: "#087F5B", borderRadius: 12, padding: 13, alignItems: "center", marginTop: 14 }, manageButtonText: { color: "#fff", fontSize: 12, fontWeight: "800" },
  stats: { flexDirection: "row", gap: 9, marginVertical: 17 }, stat: { flex: 1, backgroundColor: "#fff", borderRadius: 13, padding: 12, alignItems: "center" }, statNumber: { color: "#087F5B", fontSize: 23, fontWeight: "900" }, statLabel: { color: "#71817B", fontSize: 10, marginTop: 3 },
  listing: { flexDirection: "row", alignItems: "center", backgroundColor: "#fff", borderRadius: 12, padding: 13, marginTop: 9 }, status: { fontSize: 10, fontWeight: "900", textTransform: "uppercase" }, active: { color: "#087F5B" }, inactive: { color: "#8A6A2C" },
  empty: { color: "#71817B", fontSize: 12, lineHeight: 18, backgroundColor: "#fff", padding: 14, borderRadius: 12, marginTop: 10 }, note: { color: "#52665D", fontSize: 11, lineHeight: 17, marginTop: 14 },
  formCard: { backgroundColor: "#fff", borderRadius: 18, padding: 18, borderWidth: 1, borderColor: "#E8EFEB" }, label: { color: "#263B32", fontWeight: "700", fontSize: 12, marginTop: 14, marginBottom: 7 },
  input: { borderWidth: 1, borderColor: "#DFE9E3", borderRadius: 12, paddingHorizontal: 13, height: 49, color: "#10231D", backgroundColor: "#fff" }, multiline: { height: 90, paddingTop: 12, textAlignVertical: "top" },
  primary: { backgroundColor: "#087F5B", borderRadius: 13, padding: 15, alignItems: "center", marginTop: 22, minHeight: 52, justifyContent: "center" }, primaryText: { color: "#fff", fontWeight: "800" }, disabled: { opacity: 0.6 },
  signout: { borderWidth: 1, borderColor: "#E7D7D5", borderRadius: 13, padding: 15, alignItems: "center", marginTop: 18 }, signoutText: { color: "#A33D32", fontWeight: "800" },
});
