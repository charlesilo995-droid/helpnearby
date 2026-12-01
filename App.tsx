import { useCallback, useEffect, useState } from "react";
import { Linking, Platform, SafeAreaView, StyleSheet } from "react-native";
import { StatusBar } from "expo-status-bar";
import HomeScreen from "./src/screens/HomeScreen";
import AuthScreen from "./src/screens/AuthScreen";
import ProfileScreen from "./src/screens/ProfileScreen";
import ProviderScreen from "./src/screens/ProviderScreen";
import BrowseScreen from "./src/screens/BrowseScreen";
import ServiceDetailScreen from "./src/screens/ServiceDetailScreen";
import { supabase } from "./src/lib/supabase";

type AccountType = "customer" | "provider";
type AuthMode = "signin" | "signup" | "recovery" | "reset";
type Screen = "home" | "auth" | "profile" | "provider" | "browse" | "service";
type Selection = { categoryId?: string | null; categoryName?: string; search?: string };
type ServiceSelection = { id: string; title: string };

async function acceptNativeAuthUrl(url: string) {
  if (!supabase || Platform.OS === "web") return;
  try {
    const parsed = new URL(url);
    const code = parsed.searchParams.get("code");
    if (code) {
      await supabase.auth.exchangeCodeForSession(code);
      return;
    }
    const hash = parsed.hash.startsWith("#") ? parsed.hash.slice(1) : parsed.hash;
    const tokens = new URLSearchParams(hash);
    const access_token = tokens.get("access_token");
    const refresh_token = tokens.get("refresh_token");
    if (access_token && refresh_token) {
      await supabase.auth.setSession({ access_token, refresh_token });
    }
  } catch {
    // Ignore unrelated deep links; Supabase reports invalid/expired auth links in the UI.
  }
}

export default function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [accountType, setAccountType] = useState<AccountType>("customer");
  const [authMode, setAuthMode] = useState<AuthMode>("signin");
  const [selection, setSelection] = useState<Selection>({});
  const [service, setService] = useState<ServiceSelection | null>(null);

  useEffect(() => {
    if (!supabase) return;
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        setAuthMode("reset");
        setScreen("auth");
      } else if (event === "SIGNED_IN" || (event === "INITIAL_SESSION" && session)) {
        setScreen("profile");
      } else if (event === "SIGNED_OUT") {
        setScreen("home");
      }
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (Platform.OS === "web") return;
    const handleUrl = ({ url }: { url: string }) => { void acceptNativeAuthUrl(url); };
    const subscription = Linking.addEventListener("url", handleUrl);
    void Linking.getInitialURL().then(url => { if (url) return acceptNativeAuthUrl(url); }).catch(() => undefined);
    return () => subscription.remove();
  }, []);

  const goHome = useCallback(() => setScreen("home"), []);
  const goProfile = useCallback(() => setScreen("profile"), []);
  const goProvider = useCallback(() => setScreen("provider"), []);
  const openBrowse = useCallback((next: Selection = {}) => { setSelection(next); setScreen("browse"); }, []);
  const openService = useCallback((next: ServiceSelection) => { setService(next); setScreen("service"); }, []);
  const openAuth = useCallback((type: AccountType, mode: AuthMode) => {
    setAccountType(type); setAuthMode(mode); setScreen("auth");
  }, []);

  return <SafeAreaView style={styles.safe}>
    <StatusBar style="dark" />
    {screen === "home" ? <HomeScreen onOpenAuth={openAuth} onOpenProfile={goProfile} onOpenBrowse={openBrowse} onOpenService={openService} />
      : screen === "auth" ? <AuthScreen key={authMode} onBack={goHome} onAuthenticated={goProfile} initialAccountType={accountType} initialMode={authMode} />
      : screen === "profile" ? <ProfileScreen onBack={goHome} onSignedOut={goHome} onManageServices={goProvider} />
      : screen === "provider" ? <ProviderScreen onBack={goProfile} />
      : screen === "browse" ? <BrowseScreen selection={selection} onBack={goHome} onOpenService={openService} />
      : <ServiceDetailScreen serviceId={service?.id ?? ""} fallbackTitle={service?.title ?? "Service"} onBack={() => openBrowse(selection)} onBook={() => openAuth("customer", "signin")} />}
  </SafeAreaView>;
}
const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: "#F7FAF8" } });
