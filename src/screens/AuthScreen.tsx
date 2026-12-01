import { useState } from "react";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { supabase } from "../lib/supabase";

type AccountType = "customer" | "provider";
type AuthMode = "signin" | "signup" | "recovery" | "reset";
type Props = { onBack: () => void; onAuthenticated: () => void; initialAccountType?: AccountType; initialMode?: AuthMode };

const authRedirectUrl = () => Platform.OS === "web" && typeof window !== "undefined" ? window.location.origin : "helpnearby://";

export default function AuthScreen({ onBack, onAuthenticated, initialAccountType = "customer", initialMode = "signup" }: Props) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [accountType, setAccountType] = useState<AccountType>(initialAccountType);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">("success");
  const [verificationEmail, setVerificationEmail] = useState("");
  const [resending, setResending] = useState(false);

  function notify(title: string, body: string, type: "success" | "error" = "success") {
    setMessageType(type);
    setMessage(body);
    if (Platform.OS !== "web") Alert.alert(title, body);
  }

  async function resendVerification() {
    if (!supabase) return;
    const targetEmail = (verificationEmail || email).trim().toLowerCase();
    if (!targetEmail) { notify("Email required", "Enter your email address first.", "error"); return; }
    setResending(true);
    try {
      const { error } = await supabase.auth.resend({ type: "signup", email: targetEmail, options: { emailRedirectTo: authRedirectUrl() } });
      if (error) throw error;
      setVerificationEmail(targetEmail);
      notify("Email requested", "A new verification email has been requested. Check your inbox and spam folder.");
    } catch (e) {
      notify("Could not resend", e instanceof Error ? e.message : "Please try again later.", "error");
    } finally { setResending(false); }
  }

  async function submit() {
    if (!supabase) { notify("Connection needed", "HelpNearby needs its Supabase URL and publishable key configured.", "error"); return; }
    const cleanEmail = email.trim().toLowerCase();
    if (mode !== "reset" && mode !== "recovery" && (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail))) {
      notify("Check your email", "Enter a valid email address.", "error"); return;
    }
    if (mode === "signup" && !name.trim()) { notify("Your name", "Enter your name to create your account.", "error"); return; }
    if ((mode === "signup" || mode === "signin" || mode === "reset") && password.length < 8) {
      notify("Password too short", "Use at least 8 characters.", "error"); return;
    }
    if (mode === "reset" && password !== confirmPassword) { notify("Passwords do not match", "Enter the same new password in both fields.", "error"); return; }

    setLoading(true); setMessage("");
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail, password,
          options: { data: { display_name: name.trim(), account_type: accountType }, emailRedirectTo: authRedirectUrl() },
        });
        if (error) throw error;
        if (data.session) onAuthenticated();
        else {
          setVerificationEmail(cleanEmail);
          setMode("signin");
          notify("Verify your email", "Your account has been created. Open the verification link sent to your email, then return to HelpNearby and sign in.");
        }
      } else if (mode === "signin") {
        const { data, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
        if (error) throw error;
        if (!data.session) throw new Error("Sign-in did not create a session. Please try again.");
        onAuthenticated();
      } else if (mode === "recovery") {
        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, { redirectTo: authRedirectUrl() });
        if (error) throw error;
        notify("Check your email", "If an account exists for this address, a password-reset link has been sent.");
      } else {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        notify("Password updated", "Your password has been changed. You are now signed in.");
        onAuthenticated();
      }
    } catch (e) {
      const errorText = e instanceof Error ? e.message : "Something went wrong. Please try again.";
      const normalized = errorText.toLowerCase();
      if (normalized.includes("email rate limit") || normalized.includes("over_email_send_rate_limit")) {
        setVerificationEmail(cleanEmail);
        notify("Email limit reached", "Supabase has temporarily limited email delivery. Wait before requesting another message.", "error");
      } else if (normalized.includes("email not confirmed")) {
        setVerificationEmail(cleanEmail);
        notify("Verify your email", "This account exists, but its email has not been verified. Open the verification email before signing in.", "error");
      } else if (normalized.includes("invalid login credentials")) {
        notify("Sign-in unsuccessful", "The email or password is incorrect. Check both details, or use Forgot password.", "error");
      } else {
        notify(mode === "signup" ? "Sign-up failed" : mode === "signin" ? "Sign-in failed" : "Request failed", errorText, "error");
      }
    } finally { setLoading(false); }
  }

  const title = mode === "signup" ? "Join HelpNearby" : mode === "signin" ? "Welcome back" : mode === "recovery" ? "Reset your password" : "Choose a new password";
  const description = mode === "signup" ? "Create an account to find trusted local help or offer your skills." : mode === "signin" ? "Sign in to continue to your HelpNearby account." : mode === "recovery" ? "Enter your account email and we'll send you a secure reset link." : "Enter and confirm your new password to finish resetting your account.";

  return <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <TouchableOpacity onPress={onBack} style={styles.back}><Text style={styles.backText}>←  Back to HelpNearby</Text></TouchableOpacity>
      <View style={styles.brandRow}><View style={styles.logo}><Text style={styles.logoText}>H</Text></View><Text style={styles.brand}>HelpNearby</Text></View>
      <Text style={styles.eyebrow}>YOUR ACCOUNT, YOUR COMMUNITY</Text>
      <Text style={styles.title}>{title}</Text><Text style={styles.subtitle}>{description}</Text>

      {mode === "signup" && <>
        <Text style={styles.label}>I want to</Text>
        <View style={styles.roleRow}>
          <TouchableOpacity onPress={() => setAccountType("customer")} style={[styles.role, accountType === "customer" && styles.roleActive]}><Text style={styles.roleIcon}>🔎</Text><Text style={[styles.roleTitle, accountType === "customer" && styles.roleTitleActive]}>Find help</Text><Text style={styles.roleHint}>Book local services</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => setAccountType("provider")} style={[styles.role, accountType === "provider" && styles.roleActive]}><Text style={styles.roleIcon}>🧰</Text><Text style={[styles.roleTitle, accountType === "provider" && styles.roleTitleActive]}>Offer services</Text><Text style={styles.roleHint}>Find new customers</Text></TouchableOpacity>
        </View>
        <Text style={styles.label}>Full name</Text><TextInput value={name} onChangeText={setName} placeholder="Your name" style={styles.input} autoCapitalize="words" returnKeyType="next" />
      </>}
      {mode !== "reset" && mode !== "recovery" && <>
        <Text style={styles.label}>Email address</Text><TextInput value={email} onChangeText={setEmail} placeholder="you@example.com" style={styles.input} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" returnKeyType="next" />
      </>}
      {mode !== "recovery" && <>
        <Text style={styles.label}>{mode === "reset" ? "New password" : "Password"}</Text>
        <TextInput value={password} onChangeText={setPassword} placeholder="At least 8 characters" style={styles.input} secureTextEntry autoCapitalize="none" autoComplete={mode === "signin" ? "current-password" : "new-password"} />
      </>}
      {mode === "reset" && <><Text style={styles.label}>Confirm new password</Text><TextInput value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Enter your new password again" style={styles.input} secureTextEntry autoCapitalize="none" autoComplete="new-password" /></>}
      {!!message && <Text accessibilityRole="alert" style={[styles.message, messageType === "error" && styles.messageError]}>{message}</Text>}
      {!!verificationEmail && mode === "signin" && <TouchableOpacity onPress={resendVerification} disabled={resending} style={styles.resend}><Text style={styles.resendText}>{resending ? "Sending..." : "Resend verification email"}</Text></TouchableOpacity>}
      <TouchableOpacity style={[styles.submit, loading && styles.disabled]} onPress={submit} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitText}>{mode === "signup" ? "Create account" : mode === "signin" ? "Sign in" : mode === "recovery" ? "Send reset link" : "Update password"}</Text>}
      </TouchableOpacity>
      {mode === "signin" && <TouchableOpacity onPress={() => { setMode("recovery"); setMessage(""); }} style={styles.switch}><Text style={styles.switchLink}>Forgot password?</Text></TouchableOpacity>}
      {(mode === "signup" || mode === "signin") && <TouchableOpacity onPress={() => { setMode(mode === "signup" ? "signin" : "signup"); setMessage(""); setPassword(""); }} style={styles.switch}><Text style={styles.switchText}>{mode === "signup" ? "Already have an account? " : "New to HelpNearby? "}<Text style={styles.switchLink}>{mode === "signup" ? "Sign in" : "Create account"}</Text></Text></TouchableOpacity>}
      {(mode === "recovery" || mode === "reset") && <TouchableOpacity onPress={() => { setMode("signin"); setMessage(""); setPassword(""); setConfirmPassword(""); }} style={styles.switch}><Text style={styles.switchLink}>Back to sign in</Text></TouchableOpacity>}
      <Text style={styles.footnote}>Your account is protected by Supabase authentication. HelpNearby never asks you to share your password.</Text>
    </ScrollView>
  </KeyboardAvoidingView>;
}

const styles = StyleSheet.create({
  flex: { flex: 1 }, page: { padding: 24, paddingBottom: 48, width: "100%", maxWidth: 560, alignSelf: "center", flexGrow: 1, backgroundColor: "#F7FAF8" },
  back: { paddingVertical: 10, marginBottom: 28 }, backText: { color: "#087F5B", fontWeight: "700" },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 28 }, logo: { width: 40, height: 40, borderRadius: 13, backgroundColor: "#087F5B", alignItems: "center", justifyContent: "center" },
  logoText: { color: "#fff", fontSize: 22, fontWeight: "800" }, brand: { color: "#10231D", fontSize: 18, fontWeight: "800" },
  eyebrow: { color: "#087F5B", fontSize: 10, letterSpacing: 1.4, fontWeight: "800", marginBottom: 10 }, title: { color: "#10231D", fontSize: 30, fontWeight: "800" },
  subtitle: { color: "#64756D", fontSize: 14, lineHeight: 21, marginTop: 8, marginBottom: 24 }, label: { color: "#263B32", fontWeight: "700", fontSize: 12, marginBottom: 8, marginTop: 14 },
  roleRow: { flexDirection: "row", gap: 10 }, role: { flex: 1, borderWidth: 1, borderColor: "#DFE9E3", borderRadius: 15, backgroundColor: "#fff", padding: 14, minHeight: 90 },
  roleActive: { borderColor: "#087F5B", backgroundColor: "#E7F4EE" }, roleIcon: { fontSize: 22, marginBottom: 7 }, roleTitle: { color: "#263B32", fontWeight: "800", fontSize: 14 },
  roleTitleActive: { color: "#087F5B" }, roleHint: { color: "#71817B", fontSize: 10, marginTop: 4 },
  input: { backgroundColor: "#fff", borderWidth: 1, borderColor: "#DFE9E3", borderRadius: 13, paddingHorizontal: 14, minHeight: 52, color: "#10231D", fontSize: 14 },
  submit: { backgroundColor: "#087F5B", borderRadius: 14, padding: 16, alignItems: "center", marginTop: 24, minHeight: 54, justifyContent: "center" }, disabled: { opacity: 0.65 }, submitText: { color: "#fff", fontWeight: "800", fontSize: 15 },
  switch: { alignItems: "center", padding: 16, minHeight: 48, justifyContent: "center" }, switchText: { color: "#64756D", fontSize: 13 }, switchLink: { color: "#087F5B", fontWeight: "800" },
  message: { color: "#087F5B", backgroundColor: "#E7F4EE", borderRadius: 12, padding: 12, marginTop: 14, fontSize: 12, lineHeight: 18 },
  messageError: { color: "#9B342B", backgroundColor: "#FCECE9" }, resend: { alignItems: "center", paddingVertical: 12 }, resendText: { color: "#087F5B", fontWeight: "800", fontSize: 13 },
  footnote: { color: "#687A71", textAlign: "center", fontSize: 10, lineHeight: 16, marginTop: 12 },
});
