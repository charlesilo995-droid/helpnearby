import { useState } from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView, StyleSheet } from "react-native";
import HomeScreen from "./src/screens/HomeScreen";
import AuthScreen from "./src/screens/AuthScreen";

type AccountType = "customer" | "provider";
type AuthMode = "signin" | "signup";

export default function App() {
  const [screen, setScreen] = useState<"home" | "auth">("home");
  const [accountType, setAccountType] = useState<AccountType>("customer");
  const [authMode, setAuthMode] = useState<AuthMode>("signin");

  function openAuth(type: AccountType, mode: AuthMode) {
    setAccountType(type);
    setAuthMode(mode);
    setScreen("auth");
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      {screen === "home" ? (
        <HomeScreen onOpenAuth={openAuth} />
      ) : (
        <AuthScreen onBack={() => setScreen("home")} onAuthenticated={() => setScreen("home")} initialAccountType={accountType} initialMode={authMode} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F7FAF8" },
});
