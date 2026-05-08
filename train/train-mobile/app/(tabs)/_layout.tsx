import { Tabs } from 'expo-router';
import { Text } from 'react-native';

function TabIcon({ emoji }: { emoji: string }) {
  return <Text style={{ fontSize: 20 }}>{emoji}</Text>;
}

export default function TabLayout() {
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: '#007AFF' }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Trains',
          tabBarIcon: () => <TabIcon emoji="🚆" />,
        }}
      />
      <Tabs.Screen
        name="billets"
        options={{
          title: 'Mes Billets',
          tabBarIcon: () => <TabIcon emoji="🎫" />,
        }}
      />
      <Tabs.Screen
        name="ajouter"
        options={{
          title: 'Ajouter Train',
          tabBarIcon: () => <TabIcon emoji="➕" />,
        }}
      />
    </Tabs>
  );
}