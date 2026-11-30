import { useState } from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView, StyleSheet } from "react-native";
import HomeScreen from "./src/screens/HomeScreen";
import AuthScreen from "./src/screens/AuthScreen";

type AccountType = "customer" | "provider";

export default function App() {
  const [screen, setScreen] = useState<"home" | "auth">("home");
  const [accountType, setAccountType] = useState<AccountType>("customer");

  function openAuth(type: AccountType) {
    setAccountType(type);
    setScreen("auth");
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      {screen === "home" ? (
        <HomeScreen onOpenAuth={openAuth} />
      ) : (
        <AuthScreen onBack={() => setScreen("home")} onAuthenticated={() => setScreen("home")} initialAccountType={accountType} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F7FAF8" },
});
