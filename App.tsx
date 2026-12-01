import { useCallback, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView, StyleSheet } from "react-native";
import HomeScreen from "./src/screens/HomeScreen";
import AuthScreen from "./src/screens/AuthScreen";
import ProfileScreen from "./src/screens/ProfileScreen";
import ProviderScreen from "./src/screens/ProviderScreen";
import BrowseScreen from "./src/screens/BrowseScreen";
import ServiceDetailScreen from "./src/screens/ServiceDetailScreen";

type AccountType = "customer" | "provider";
type AuthMode = "signin" | "signup";
type Screen = "home" | "auth" | "profile" | "provider" | "browse" | "service";
type Selection = { categoryId?: string | null; categoryName?: string; search?: string };
type ServiceSelection = { id: string; title: string };

export default function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [accountType, setAccountType] = useState<AccountType>("customer");
  const [authMode, setAuthMode] = useState<AuthMode>("signin");
  const [selection, setSelection] = useState<Selection>({});
  const [service, setService] = useState<ServiceSelection | null>(null);
  const goHome = useCallback(() => setScreen("home"), []);
  const goProfile = useCallback(() => setScreen("profile"), []);
  const goProvider = useCallback(() => setScreen("provider"), []);
  const openBrowse = useCallback((next: Selection = {}) => { setSelection(next); setScreen("browse"); }, []);
  const openService = useCallback((next: ServiceSelection) => { setService(next); setScreen("service"); }, []);
  function openAuth(type: AccountType, mode: AuthMode) { setAccountType(type); setAuthMode(mode); setScreen("auth"); }

  return <SafeAreaView style={styles.safe}>
    <StatusBar style="dark" />
    {screen === "home" ? <HomeScreen onOpenAuth={openAuth} onOpenProfile={goProfile} onOpenBrowse={openBrowse} onOpenService={openService} />
      : screen === "auth" ? <AuthScreen onBack={goHome} onAuthenticated={goProfile} initialAccountType={accountType} initialMode={authMode} />
      : screen === "profile" ? <ProfileScreen onBack={goHome} onSignedOut={goHome} onManageServices={goProvider} />
      : screen === "provider" ? <ProviderScreen onBack={goProfile} />
      : screen === "browse" ? <BrowseScreen selection={selection} onBack={goHome} onOpenService={openService} />
      : <ServiceDetailScreen serviceId={service?.id ?? ""} fallbackTitle={service?.title ?? "Service"} onBack={() => openBrowse(selection)} onBook={() => openAuth("customer", "signin")} />}
  </SafeAreaView>;
}
const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: "#F7FAF8" } });
