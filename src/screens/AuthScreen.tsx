import { useState } from "react";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { supabase } from "../lib/supabase";

type AccountType = "customer" | "provider";
type Props = { onBack: () => void; onAuthenticated: () => void; initialAccountType?: AccountType; initialMode?: "signin" | "signup" };

const authRedirectUrl = () =>
  Platform.OS === "web" && typeof window !== "undefined"
    ? window.location.origin
    : "helpnearby://";

export default function AuthScreen({ onBack, onAuthenticated, initialAccountType = "customer", initialMode = "signup" }: Props) {
  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const [accountType, setAccountType] = useState<AccountType>(initialAccountType);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [verificationEmail, setVerificationEmail] = useState("");
  const [resending, setResending] = useState(false);

  async function resendVerification() {
    if (!supabase) return;
    const targetEmail = (verificationEmail || email).trim().toLowerCase();
    if (!targetEmail) { Alert.alert("Email required", "Enter your email address first."); return; }
    setResending(true);
    try {
      const { error } = await supabase.auth.resend({ type: "signup", email: targetEmail, options: { emailRedirectTo: authRedirectUrl() } });
      if (error) throw error;
      setVerificationEmail(targetEmail);
      Alert.alert("Email requested", "A new verification email has been requested. Check your inbox and spam folder.");
    } catch (e) {
      const text = e instanceof Error ? e.message : "Could not resend the email. Please try again later.";
      Alert.alert("Could not resend", text);
    } finally {
      setResending(false);
    }
  }

  async function submit() {
    if (!supabase) {
      Alert.alert("Connection needed", "HelpNearby needs its Supabase URL and publishable key configured before accounts can be created.");
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) { Alert.alert("Check your email", "Enter a valid email address."); return; }
    if (password.length < 8) { Alert.alert("Password too short", "Use at least 8 characters."); return; }
    if (mode === "signup" && !name.trim()) { Alert.alert("Your name", "Enter your name to create your account."); return; }

    setLoading(true);
    setMessage("");
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { data: { display_name: name.trim(), account_type: accountType }, emailRedirectTo: authRedirectUrl() },
        });
        if (error) throw error;
        if (data.session) {
          onAuthenticated();
        } else {
          setVerificationEmail(cleanEmail);
          setMessage("Your account has been registered, but email verification is still required. Check your inbox and spam folder. You can request another verification email below.");
          Alert.alert("Verify your email", "Your account was registered. Check your inbox and spam folder for the verification link.");
          setMode("signin");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
        if (error) throw error;
        onAuthenticated();
      }
    } catch (e) {
      const errorText = e instanceof Error ? e.message : "Something went wrong. Please try again.";
      const normalizedError = errorText.toLowerCase();
      if (normalizedError.includes("email rate limit") || normalizedError.includes("over_email_send_rate_limit")) {
        setVerificationEmail(cleanEmail);
        setMessage("Supabase has temporarily limited verification emails. Your account may already exist. Please stop retrying for now; repeated attempts will keep hitting the limit. Try again after the limit resets, or sign in if you have already verified your email.");
        Alert.alert("Verification email limit reached", "Too many verification emails were requested. Your account may already exist. Please wait before requesting another email.");
      } else if (normalizedError.includes("email not confirmed")) {
        setVerificationEmail(cleanEmail);
        setMessage("This account is registered but its email has not been verified yet. Request a fresh verification email when email sending is available.");
        Alert.alert("Verify your email", "This account exists, but email verification is still required.");
      } else {
        setMessage(errorText);
        Alert.alert(mode === "signup" ? "Sign-up failed" : "Sign-in failed", errorText);
      }
    } finally {
      setLoading(false);
    }
  }

  return <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <TouchableOpacity onPress={onBack} style={styles.back}><Text style={styles.backText}>←  Back to HelpNearby</Text></TouchableOpacity>
      <View style={styles.brandRow}><View style={styles.logo}><Text style={styles.logoText}>H</Text></View><Text style={styles.brand}>HelpNearby</Text></View>
      <Text style={styles.eyebrow}>YOUR ACCOUNT, YOUR COMMUNITY</Text>
      <Text style={styles.title}>{mode === "signup" ? "Join HelpNearby" : "Welcome back"}</Text>
      <Text style={styles.subtitle}>{mode === "signup" ? "Create an account to find trusted local help or offer your skills." : "Sign in to continue to your HelpNearby account."}</Text>

      {mode === "signup" && <>
        <Text style={styles.label}>I want to</Text>
        <View style={styles.roleRow}>
          <TouchableOpacity onPress={() => setAccountType("customer")} style={[styles.role, accountType === "customer" && styles.roleActive]}>
            <Text style={styles.roleIcon}>🔎</Text><Text style={[styles.roleTitle, accountType === "customer" && styles.roleTitleActive]}>Find help</Text><Text style={styles.roleHint}>Book local services</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setAccountType("provider")} style={[styles.role, accountType === "provider" && styles.roleActive]}>
            <Text style={styles.roleIcon}>🧰</Text><Text style={[styles.roleTitle, accountType === "provider" && styles.roleTitleActive]}>Offer services</Text><Text style={styles.roleHint}>Find new customers</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.label}>Full name</Text>
        <TextInput value={name} onChangeText={setName} placeholder="Your name" style={styles.input} autoCapitalize="words" />
      </>}
      <Text style={styles.label}>Email address</Text>
      <TextInput value={email} onChangeText={setEmail} placeholder="you@example.com" style={styles.input} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
      <Text style={styles.label}>Password</Text>
      <TextInput value={password} onChangeText={setPassword} placeholder="At least 8 characters" style={styles.input} secureTextEntry autoCapitalize="none" />
      {!!message && <Text style={styles.message}>{message}</Text>}
      {!!verificationEmail && <TouchableOpacity onPress={resendVerification} disabled={resending} style={styles.resend}>
        <Text style={styles.resendText}>{resending ? "Sending..." : "Resend verification email"}</Text>
      </TouchableOpacity>}
      <TouchableOpacity style={[styles.submit, loading && styles.disabled]} onPress={submit} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitText}>{mode === "signup" ? "Create account" : "Sign in"}</Text>}
      </TouchableOpacity>
      <TouchableOpacity onPress={() => { setMode(mode === "signup" ? "signin" : "signup"); setMessage(""); }} style={styles.switch}>
        <Text style={styles.switchText}>{mode === "signup" ? "Already have an account? " : "New to HelpNearby? "}<Text style={styles.switchLink}>{mode === "signup" ? "Sign in" : "Create account"}</Text></Text>
      </TouchableOpacity>
      <Text style={styles.footnote}>Your account is protected by Supabase authentication. Your account type is stored in your HelpNearby profile.</Text>
    </ScrollView>
  </KeyboardAvoidingView>;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  page: { padding: 24, paddingBottom: 48, width: "100%", maxWidth: 560, alignSelf: "center", flexGrow: 1, backgroundColor: "#F7FAF8" },
  back: { paddingVertical: 10, marginBottom: 28 }, backText: { color: "#087F5B", fontWeight: "700" },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 28 },
  logo: { width: 40, height: 40, borderRadius: 13, backgroundColor: "#087F5B", alignItems: "center", justifyContent: "center" },
  logoText: { color: "#fff", fontSize: 22, fontWeight: "800" }, brand: { color: "#10231D", fontSize: 18, fontWeight: "800" },
  eyebrow: { color: "#087F5B", fontSize: 10, letterSpacing: 1.4, fontWeight: "800", marginBottom: 10 },
  title: { color: "#10231D", fontSize: 30, fontWeight: "800" }, subtitle: { color: "#64756D", fontSize: 14, lineHeight: 21, marginTop: 8, marginBottom: 24 },
  label: { color: "#263B32", fontWeight: "700", fontSize: 12, marginBottom: 8, marginTop: 14 },
  roleRow: { flexDirection: "row", gap: 10 }, role: { flex: 1, borderWidth: 1, borderColor: "#DFE9E3", borderRadius: 15, backgroundColor: "#fff", padding: 14 },
  roleActive: { borderColor: "#087F5B", backgroundColor: "#E7F4EE" }, roleIcon: { fontSize: 22, marginBottom: 7 },
  roleTitle: { color: "#263B32", fontWeight: "800", fontSize: 14 }, roleTitleActive: { color: "#087F5B" }, roleHint: { color: "#71817B", fontSize: 10, marginTop: 4 },
  input: { backgroundColor: "#fff", borderWidth: 1, borderColor: "#DFE9E3", borderRadius: 13, paddingHorizontal: 14, height: 52, color: "#10231D", fontSize: 14 },
  submit: { backgroundColor: "#087F5B", borderRadius: 14, padding: 16, alignItems: "center", marginTop: 24, minHeight: 54, justifyContent: "center" },
  disabled: { opacity: 0.65 }, submitText: { color: "#fff", fontWeight: "800", fontSize: 15 },
  switch: { alignItems: "center", padding: 18 }, switchText: { color: "#64756D", fontSize: 13 }, switchLink: { color: "#087F5B", fontWeight: "800" },
  message: { color: "#087F5B", backgroundColor: "#E7F4EE", borderRadius: 12, padding: 12, marginTop: 14, fontSize: 12, lineHeight: 18 },
  resend: { alignItems: "center", paddingVertical: 12 }, resendText: { color: "#087F5B", fontWeight: "800", fontSize: 13 },
  footnote: { color: "#91A099", textAlign: "center", fontSize: 10, lineHeight: 16, marginTop: 12 },
});
