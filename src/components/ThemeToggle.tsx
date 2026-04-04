import React, { useRef, useEffect } from 'react';
import { Animated, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import Icon from 'react-native-vector-icons/Ionicons';

export default function ThemeToggle() {
  const { isDarkMode, toggleTheme, theme } = useTheme();
  
  // Animation values
  const switchAnim = useRef(new Animated.Value(isDarkMode ? 1 : 0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(switchAnim, {
      toValue: isDarkMode ? 1 : 0,
      duration: 300,
      useNativeDriver: false, // Color interpolation doesn't support native driver
    }).start();
  }, [isDarkMode, switchAnim]);

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.9,
      useNativeDriver: false,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: false,
      friction: 4,
    }).start();
    toggleTheme();
  };

  const trackColor = switchAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['#E2E8F0', '#334155']
  });

  const thumbPosition = switchAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [4, 30] // (Track Width - Thumb Width - padding) = (54 - 20 - 4 padding left)
  });

  return (
    <Pressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      accessible={true}
      accessibilityRole="switch"
      accessibilityState={{ checked: isDarkMode }}
      accessibilityLabel={`Toggle ${isDarkMode ? 'Light' : 'Dark'} Mode`}
    >
      <Animated.View style={[styles.track, { backgroundColor: trackColor, transform: [{ scale: scaleAnim }] }]}>
        <Animated.View style={[styles.thumb, { backgroundColor: theme.surface, transform: [{ translateX: thumbPosition }] }]}>
          <Icon 
            name={isDarkMode ? 'moon' : 'sunny'} 
            size={14} 
            color={isDarkMode ? '#0F172A' : '#F59E0B'} 
          />
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    width: 54,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    padding: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  thumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 3,
  },
});
