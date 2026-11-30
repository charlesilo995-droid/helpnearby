import { useCallback, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView, StyleSheet } from "react-native";
import HomeScreen from "./src/screens/HomeScreen";
import AuthScreen from "./src/screens/AuthScreen";
import ProfileScreen from "./src/screens/ProfileScreen";
import ProviderScreen from "./src/screens/ProviderScreen";

type AccountType = "customer" | "provider";
type AuthMode = "signin" | "signup";
type Screen = "home" | "auth" | "profile" | "provider";

export default function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [accountType, setAccountType] = useState<AccountType>("customer");
  const [authMode, setAuthMode] = useState<AuthMode>("signin");

  const goHome = useCallback(() => setScreen("home"), []);
  const goProfile = useCallback(() => setScreen("profile"), []);
  const goProvider = useCallback(() => setScreen("provider"), []);

  function openAuth(type: AccountType, mode: AuthMode) {
    setAccountType(type);
    setAuthMode(mode);
    setScreen("auth");
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      {screen === "home" ? (
        <HomeScreen onOpenAuth={openAuth} onOpenProfile={goProfile} />
      ) : screen === "auth" ? (
        <AuthScreen onBack={goHome} onAuthenticated={goProfile} initialAccountType={accountType} initialMode={authMode} />
      ) : screen === "profile" ? (
        <ProfileScreen onBack={goHome} onSignedOut={goHome} onManageServices={goProvider} />
      ) : (
        <ProviderScreen onBack={goProfile} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F7FAF8" },
});
