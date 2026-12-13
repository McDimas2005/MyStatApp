// src/navigation.js
import React from 'react';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Easing, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors } from './theme';
import useReducedMotion from './hooks/useReducedMotion';
import MyFinanceScreen from './finance/MyFinanceScreen';
import BudgetScreen from './finance/BudgetScreen';
import BudgetCategoriesScreen from './finance/BudgetCategoriesScreen';
import FinanceGoalForm from './finance/FinanceGoalForm';
import FinanceData from './finance/FinanceData';

import HomeScreen from './screens/HomeScreen';
import HabitsScreen from './screens/HabitsScreen';
import AddHabitScreen from './screens/AddHabitScreen';
import HabitDetailScreen from './screens/HabitDetailScreen';
import CoreDetailScreen from './screens/CoreDetailScreen';
import SkillsScreen from './screens/SkillsScreen';
import SkillDetailScreen from './screens/SkillDetailScreen';
import AnalyticsScreen from './screens/AnalyticsScreen';
import SettingsScreen from './screens/SettingsScreen';
import QuickLogScreen from './screens/QuickLogScreen';
import CoreFormScreen from './screens/CoreFormScreen';
import SkillFormScreen from './screens/SkillFormScreen';
import CoreStreakCalendarScreen from './screens/CoreStreakCalendarScreen';

const HomeStackNav = createNativeStackNavigator();
const AnalyticsStackNav = createNativeStackNavigator();
const SettingsStackNav = createNativeStackNavigator();
const FinanceStackNav = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const linking = {
  prefixes: ['mystat://'],
  config: {
    screens: {
      HomeTab: {
        screens: {
          HomeMain: 'home',
          QuickLog: 'app/quick-log',
        },
      },
      AnalyticsTab: {
        screens: {
          AnalyticsMain: 'analytics',
        },
      },
      MyFinanceTab: {
        initialRouteName: 'FinanceMain',
        screens: {
          FinanceMain: { path: 'finance', alias: ['app/finance'] },
          FinanceBudget: { path: 'finance/budget', alias: ['app/finance/budget'] },
          FinanceCategories: 'finance/budget/categories',
        },
      },
      SettingsTab: {
        screens: {
          SettingsMain: 'settings',
        },
      },
    },
  },
};

const tabs = {
  HomeTab: {
    label: 'Home',
    icon: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v6H4a1 1 0 0 1-1-1z',
  },
  AnalyticsTab: {
    label: 'Analytics',
    icon: 'M4 3v16a1 1 0 0 0 1 1h15M8 15v-3m5 3V8m5 7V5',
  },
  MyFinanceTab: {
    label: 'MyFinance',
    icon: 'M20 9V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-3m1-6h-5a3 3 0 0 0 0 6h5V9Zm-5 3h.01',
  },
  SettingsTab: {
    label: 'Settings',
    icon: 'M4 7h3m5 0h8M4 12h9m5 0h2M4 17h4m5 0h7M7 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0m6 5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0m-5 5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
  },
};

const navigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.accent,
    background: colors.canvas,
    card: colors.surface,
    text: colors.ink,
    border: colors.border,
  },
};

const stackOptions = {
  headerTintColor: colors.ink,
  headerTitleStyle: { fontWeight: '700' },
  headerShadowVisible: false,
  contentStyle: { backgroundColor: colors.canvas },
};

const tabTransition = {
  animation: 'timing',
  config: { duration: 160, easing: Easing.out(Easing.cubic) },
};

function renderTabIcon({ color, focused }, icon) {
  return (
    <View style={[styles.tabIcon, focused && styles.activeTabIcon]}>
      <Svg width={21} height={21} viewBox="0 0 24 24">
        <Path
          d={icon}
          fill="none"
          stroke={color}
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}

// --- Stacks ---

function HomeStack() {
  return (
    <HomeStackNav.Navigator screenOptions={stackOptions}>
      <HomeStackNav.Screen name="HomeMain" component={HomeScreen} options={{ title: 'Home' }} />
      <HomeStackNav.Screen name="AddCore" component={CoreFormScreen} options={{ title: 'Create Core' }} />
      <HomeStackNav.Screen name="EditCore" component={CoreFormScreen} options={{ title: 'Edit Core' }} />
      <HomeStackNav.Screen name="AddSkill" component={SkillFormScreen} options={{ title: 'Create Skill' }} />
      <HomeStackNav.Screen name="EditSkill" component={SkillFormScreen} options={{ title: 'Edit Skill' }} />
      <HomeStackNav.Screen name="Habits" component={HabitsScreen} />
      <HomeStackNav.Screen name="AddHabit" component={AddHabitScreen} options={{ title: 'Add Habit' }} />
      <HomeStackNav.Screen name="EditHabit" component={AddHabitScreen} options={{ title: 'Edit Habit' }} />
      <HomeStackNav.Screen name="QuickLog" component={QuickLogScreen} options={{ title: 'Quick Log' }} />
      <HomeStackNav.Screen name="HabitDetail" component={HabitDetailScreen} options={{ title: 'Habit Detail' }} />
      <HomeStackNav.Screen name="CoreDetail" component={CoreDetailScreen} options={{ title: 'Core Detail' }} />
      <HomeStackNav.Screen name="Skills" component={SkillsScreen} />
      <HomeStackNav.Screen name="SkillDetail" component={SkillDetailScreen} options={{ title: 'Skill Detail' }} />
    </HomeStackNav.Navigator>
  );
}

function AnalyticsStack() {
  return (
    <AnalyticsStackNav.Navigator screenOptions={stackOptions}>
      <AnalyticsStackNav.Screen name="AnalyticsMain" component={AnalyticsScreen} options={{ title: 'Analytics' }} />
      <AnalyticsStackNav.Screen
        name="CoreStreakCalendar"
        component={CoreStreakCalendarScreen}
        options={{ title: 'Core Streak Calendar' }}
      />
    </AnalyticsStackNav.Navigator>
  );
}

function SettingsStack() {
  return (
    <SettingsStackNav.Navigator screenOptions={stackOptions}>
      <SettingsStackNav.Screen name="SettingsMain" component={SettingsScreen} options={{ title: 'Settings' }} />
    </SettingsStackNav.Navigator>
  );
}

function FinanceStack() {
  return (
    <FinanceStackNav.Navigator screenOptions={stackOptions}>
      <FinanceStackNav.Screen name="FinanceMain" component={MyFinanceScreen} options={{ title: 'MyFinance' }} />
      <FinanceStackNav.Screen name="FinanceBudget" component={BudgetScreen} options={{ title: 'Finance Management' }} />
      <FinanceStackNav.Screen name="FinanceCategories" component={BudgetCategoriesScreen} options={{ title: 'Budget categories' }} />
      <FinanceStackNav.Screen name="NewFinanceGoal" component={FinanceGoalForm} options={{ title: 'New goal' }} />
      <FinanceStackNav.Screen name="EditFinanceGoal" component={FinanceGoalForm} options={{ title: 'Edit goal' }} />
    </FinanceStackNav.Navigator>
  );
}

// --- Tab Navigator ---

export default function RootNavigator() {
  const reduceMotion = useReducedMotion();

  return (
    <FinanceData>
      <NavigationContainer linking={linking} theme={navigationTheme}>
        <Tab.Navigator
          screenOptions={({ route }) => {
            const { label, icon } = tabs[route.name];
            return {
              headerShown: false,
              tabBarLabel: label,
              tabBarLabelStyle: styles.tabLabel,
              tabBarIcon: (props) => renderTabIcon(props, icon),
              tabBarActiveTintColor: colors.accentDark,
              tabBarInactiveTintColor: colors.muted,
              tabBarStyle: styles.tabBar,
              tabBarIconStyle: styles.tabIconArea,
              animation: reduceMotion ? 'none' : 'fade',
              transitionSpec: reduceMotion ? undefined : tabTransition,
            };
          }}
        >
          <Tab.Screen name="HomeTab" component={HomeStack} />
          <Tab.Screen name="AnalyticsTab" component={AnalyticsStack} />
          <Tab.Screen name="MyFinanceTab" component={FinanceStack} />
          <Tab.Screen name="SettingsTab" component={SettingsStack} />
        </Tab.Navigator>
      </NavigationContainer>
    </FinanceData>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.surface,
    borderTopColor: colors.border,
    elevation: 0,
  },
  tabIconArea: { height: 24 },
  tabLabel: { fontSize: 11, lineHeight: 14, fontWeight: '700', flexShrink: 0 },
  tabIcon: {
    width: 50,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeTabIcon: { backgroundColor: colors.accentSoft },
});
