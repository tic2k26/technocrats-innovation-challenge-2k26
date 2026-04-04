import React, { useRef, useEffect } from 'react';
import {StyleSheet, View, Pressable, Animated, Text} from 'react-native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/Ionicons';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';

import HomeScreen from '../screens/HomeScreen';
import RoutesScreen from '../screens/RoutesScreen';
import AlertsScreen from '../screens/AlertsScreen';
import SOSScreen from '../screens/SOSScreen';
import ProfileScreen from '../screens/ProfileScreen';
import PersonalInfoScreen from '../screens/PersonalInfoScreen';
import SecurityPrivacyScreen from '../screens/SecurityPrivacyScreen';
import NotificationsSettingsScreen from '../screens/NotificationsSettingsScreen';
import LanguageScreen from '../screens/LanguageScreen';
import SOSContactsScreen from '../screens/SOSContactsScreen';
import SigninScreen from '../screens/SigninScreen';
import { useSafety } from '../context/SafetyContext';
import { useTheme } from '../theme/ThemeContext';
import { useNavigation } from '@react-navigation/native';
import { useLanguage } from '../context/LanguageContext';

const Tab = createBottomTabNavigator();

const CircularTabButton = ({ children, onPress, accessibilityState, theme, label }: any) => {
  const isSelected = accessibilityState.selected;
  const scaleValue = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleValue, {
      toValue: 0.9,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleValue, {
      toValue: 1,
      friction: 4,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.tabButtonContainer}
    >
      <Animated.View style={[
        styles.circularButton,
        { 
          backgroundColor: isSelected ? theme.accent : theme.surface,
          transform: [{ scale: scaleValue }],
          shadowColor: isSelected ? theme.accent : '#000',
        }
      ]}>
        {children}
      </Animated.View>
      <Text style={[
        styles.tabLabel,
        { color: isSelected ? theme.accent : theme.textPrimary }
      ]}>
        {label?.toUpperCase()}
      </Text>
    </Pressable>
  );
};

const SOSCircularButton = ({ children, onPress, isSOSActive, label, theme }: any) => {
  const scaleValue = useRef(new Animated.Value(1)).current;
  const pulseValue = useRef(new Animated.Value(1)).current;
  
  useEffect(() => {
    if (isSOSActive) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseValue, { toValue: 1.15, duration: 800, useNativeDriver: true }),
          Animated.timing(pulseValue, { toValue: 1, duration: 800, useNativeDriver: true })
        ])
      ).start();
    } else {
      pulseValue.setValue(1);
    }
  }, [isSOSActive]);

  const handlePressIn = () => {
    Animated.spring(scaleValue, {
      toValue: 0.85,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleValue, {
      toValue: 1,
      friction: 4,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.tabButtonContainer}
    >
      <Animated.View style={[
        styles.sosButtonOuter,
        { transform: [{ scale: Animated.multiply(scaleValue, pulseValue) }] }
      ]}>
        <LinearGradient
          colors={isSOSActive ? ['#1B5E20', '#2E7D32', '#43A047'] : ['#CC0000', '#FF0000', '#FF4D4D']}
          style={styles.sosButtonInner}
        >
          {children}
        </LinearGradient>
      </Animated.View>
      <Text style={[
        styles.tabLabel,
        { color: isSOSActive ? '#CC0000' : theme.textPrimary, marginTop: 4 }
      ]}>
        {label?.toUpperCase()}
      </Text>
    </Pressable>
  );
};

export default function AppNavigator() {
  const insets = useSafeAreaInsets();
  const { userProfile, isAppReady, isSOSActive, triggerSOSFlow, confirmSafe } = useSafety();
  const { theme } = useTheme();
  const { t } = useLanguage();
  const navigation = useNavigation();

  if (!isAppReady) return null;

  if (!userProfile.isComplete) {
    return <SigninScreen />;
  }
  
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: [
          styles.tabBar,
          {
            backgroundColor: theme.background,
            borderTopColor: theme.border,
            height: 95 + insets.bottom,
            paddingBottom: insets.bottom > 10 ? insets.bottom : 15,
          }
        ],
      }}>
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarIcon: ({focused}) => (
            <Icon name="home" size={24} color={focused ? '#FFF' : theme.textSecondary} />
          ),
          tabBarButton: (props) => <CircularTabButton {...props} theme={theme} label={t('home')} />
        }}
      />
      <Tab.Screen
        name="Routes"
        component={RoutesScreen}
        options={{
          tabBarIcon: ({focused}) => (
            <Icon name="map" size={24} color={focused ? '#FFF' : theme.textSecondary} />
          ),
          tabBarButton: (props) => <CircularTabButton {...props} theme={theme} label={t('routes')} />
        }}
      />
      <Tab.Screen
        name="SOS"
        component={SOSScreen}
        options={{
          tabBarIcon: () => (
            <Icon name={isSOSActive ? "shield-checkmark" : "shield"} size={28} color="#FFF" />
          ),
          tabBarButton: (props) => (
            <SOSCircularButton 
              {...props} 
              isSOSActive={isSOSActive}
              label={t('sos')}
              theme={theme}
              onPress={(e: any) => {
                if (!isSOSActive) {
                  triggerSOSFlow();
                }
                props.onPress?.(e);
              }}
            />
          )
        }}
      />
      <Tab.Screen
        name="Alerts"
        component={AlertsScreen}
        options={{
          tabBarIcon: ({focused}) => (
            <Icon name="notifications" size={24} color={focused ? '#FFF' : theme.textSecondary} />
          ),
          tabBarButton: (props) => <CircularTabButton {...props} theme={theme} label={t('alerts')} />
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarIcon: ({focused}) => (
            <Icon name="person" size={24} color={focused ? '#FFF' : theme.textSecondary} />
          ),
          tabBarButton: (props) => <CircularTabButton {...props} theme={theme} label={t('profile')} />
        }}
      />
      {/* Hidden Screens */}
      <Tab.Screen
        name="PersonalInfo"
        component={PersonalInfoScreen}
        options={{ tabBarButton: () => null }}
      />
      <Tab.Screen
        name="SecurityPrivacy"
        component={SecurityPrivacyScreen}
        options={{ tabBarButton: () => null }}
      />
      <Tab.Screen
        name="NotificationsSettings"
        component={NotificationsSettingsScreen}
        options={{ tabBarButton: () => null }}
      />
      <Tab.Screen
        name="Language"
        component={LanguageScreen}
        options={{ tabBarButton: () => null }}
      />
      <Tab.Screen
        name="SOSContacts"
        component={SOSContactsScreen}
        options={{ tabBarButton: () => null }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    borderTopWidth: 1,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: -4},
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 15,
    paddingHorizontal: 10,
    paddingTop: 10,
  },
  tabButtonContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '900',
    marginTop: 6,
    letterSpacing: 1,
  },
  circularButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  sosButtonOuter: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 6,
    marginTop: -15, // Lift the SOS button slightly
  },
  sosButtonInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  }
});
