import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack>
      {/* Les onglets apparaissent comme un écran unique dans le Stack */}
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      {/* Écran de modification de train (hors onglets) */}
      <Stack.Screen
        name="modifier-train"
        options={{
          title: 'Modifier le train',
          presentation: 'modal', // Ouvre en modal (optionnel)
        }}
      />
    </Stack>
  );
}