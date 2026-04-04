import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Platform,
  StatusBar,
  Animated,
  Easing,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/Ionicons';
import NotificationBellPopup from '../components/NotificationBellPopup';
import { useNavigation } from '@react-navigation/native';
import { useSafety } from '../context/SafetyContext';
import { useTheme } from '../theme/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

// ─────────────────────────────────────────────────────────────────────────────

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatShortId(sessionId: string): string {
  return '#' + sessionId.slice(-8).toUpperCase();
}

function formatSessionStart(isoStr: string): string {
  const d = new Date(isoStr);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

// ─────────────────────────────────────────────────────────────────────────────

export default function SOSScreen() {
  const navigation = useNavigation();
  const {
    triggerSOSFlow,
    confirmSafe,
    stopRecording,
    currentRisk,
    isSOSActive,
    sosSession,
    activeSessionDuration,
    isRecording,
    recordingTimeLeft,
  } = useSafety();
  const { theme, isDarkMode } = useTheme();
  const { t } = useLanguage();

  // ── Animations ──────────────────────────────────────────────────────────────

  // Pulsing red dot for REC indicator
  const recPulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (isRecording) {
      const anim = Animated.loop(
        Animated.sequence([
          Animated.timing(recPulse, { toValue: 1.45, duration: 560, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
          Animated.timing(recPulse, { toValue: 1.0, duration: 560, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
        ])
      );
      anim.start();
      return () => anim.stop();
    }
    recPulse.setValue(1);
  }, [isRecording, recPulse]);

  // Pulsing green glow for the session badge when ACTIVE
  const sessionGlow = useRef(new Animated.Value(0.7)).current;
  useEffect(() => {
    if (isSOSActive) {
      const anim = Animated.loop(
        Animated.sequence([
          Animated.timing(sessionGlow, { toValue: 1, duration: 900, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
          Animated.timing(sessionGlow, { toValue: 0.7, duration: 900, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
        ])
      );
      anim.start();
      return () => anim.stop();
    }
    sessionGlow.setValue(0.7);
  }, [isSOSActive, sessionGlow]);

  // ── Risk color ───────────────────────────────────────────────────────────────

  const riskColor =
    currentRisk.label === 'CRITICAL' ? '#8B0000' :
    currentRisk.label === 'HIGH' ? '#dc2626' :
    currentRisk.label === 'MEDIUM' ? '#d97706' : '#43A047';

  // ─── Render ──────────────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDarkMode ? theme.background : '#0D1B6E' }]}>
      <StatusBar barStyle="light-content" backgroundColor={isDarkMode ? theme.background : '#0D1B6E'} />

      {/* ── Header ── */}
      <LinearGradient colors={isDarkMode ? [theme.background, theme.background] : ['#0D1B6E', '#1a2c9e']} style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity style={styles.avatar} onPress={() => (navigation as any).navigate('Profile')}>
            <Icon name="person" size={17} color="#fff" />
          </TouchableOpacity>
          <Icon name="shield-half-outline" size={20} color="#7EB8FF" />
          <Text style={styles.headerTitle}>{t('shield_ai')}</Text>
        </View>
        <NotificationBellPopup iconColor="#fff" />
      </LinearGradient>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, { flexGrow: 1, backgroundColor: isDarkMode ? theme.background : '#F0F2FA' }]}>

        {/* ── Risk Status Banner ── */}
        <View style={[styles.riskBanner, { backgroundColor: riskColor }]}>
          <Icon
            name={currentRisk.label === 'SAFE' ? 'shield-checkmark' : 'warning'}
            size={14} color="#fff"
          />
          <Text style={styles.riskLabel}>  {currentRisk.label}  ·  {currentRisk.zone}</Text>
        </View>

        {/* ════════════════════════════════════════════
            SESSION PANEL — shown when session ACTIVE
            ════════════════════════════════════════════ */}
        {isSOSActive && sosSession ? (
          <View style={[styles.sessionCard, { backgroundColor: isDarkMode ? theme.surface : '#0D1B6E' }]}>

            {/* Session header row */}
            <View style={styles.sessionHeaderRow}>
              <Animated.View style={[styles.sessionActiveDot, { opacity: sessionGlow }]} />
              <Text style={styles.sessionActiveLabel}>{t('active_session')}</Text>
              <View style={styles.sessionIdBadge}>
                <Text style={styles.sessionIdText}>{formatShortId(sosSession.sessionId)}</Text>
              </View>
            </View>

            {/* Session meta */}
            <View style={styles.sessionMetaRow}>
              <View style={styles.sessionMetaItem}>
                <Icon name="time-outline" size={14} color="#7EB8FF" />
                <Text style={styles.sessionMetaLabel}>{t('started')}</Text>
                <Text style={styles.sessionMetaValue}>{formatSessionStart(sosSession.startTime)}</Text>
              </View>
              <View style={styles.sessionMetaDivider} />
              <View style={styles.sessionMetaItem}>
                <Icon name="stopwatch-outline" size={14} color="#7EB8FF" />
                <Text style={styles.sessionMetaLabel}>{t('duration')}</Text>
                <Text style={styles.sessionMetaValue}>{formatDuration(activeSessionDuration)}</Text>
              </View>
              <View style={styles.sessionMetaDivider} />
              <View style={styles.sessionMetaItem}>
                <Icon name="location-outline" size={14} color="#7EB8FF" />
                <Text style={styles.sessionMetaLabel}>{t('location')}</Text>
                <Text style={styles.sessionMetaValue}>
                  {sosSession.triggerLocation.latitude
                    ? `${sosSession.triggerLocation.latitude.toFixed(3)}, ${sosSession.triggerLocation.longitude!.toFixed(3)}`
                    : t('acquiring')}
                </Text>
              </View>
            </View>

            {/* ── Recording sub-panel ── */}
            {isRecording ? (
              <View style={styles.recPanel}>
                <View style={styles.recTopRow}>
                  <Animated.View style={[styles.recDot, { transform: [{ scale: recPulse }] }]} />
                  <Text style={styles.recLabelText}>{t('rec')}</Text>
                  <Icon name="videocam" size={13} color="#FF3B30" style={{ marginLeft: 6 }} />
                  <Text style={styles.recCapture}>  {t('capturing_evidence')}</Text>
                </View>

                <View style={styles.recTimerRow}>
                  <View style={styles.recTimerBlock}>
                    <Text style={styles.recTimerLabel}>{t('auto_stop_in')}</Text>
                    <Text style={styles.recTimerValue}>{formatDuration(recordingTimeLeft)}</Text>
                  </View>

                  <TouchableOpacity
                    style={styles.stopRecBtn}
                    onPress={stopRecording}
                    activeOpacity={0.8}>
                    <Icon name="stop-circle" size={18} color="#fff" />
                    <Text style={styles.stopRecText}>{t('stop_recording')}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              /* Recording done but session still ACTIVE */
              <View style={styles.recDonePanel}>
                <Icon name="checkmark-circle-outline" size={18} color="#43A047" />
                <Text style={styles.recDoneText}>
                  {t('rec_done_text')}
                </Text>
              </View>
            )}

            {/* ── "I'm Safe" — Primary action ── */}
            <TouchableOpacity
              style={styles.iamSafeBtn}
              onPress={confirmSafe}
              activeOpacity={0.85}>
              <LinearGradient
                colors={['#1B5E20', '#2E7D32', '#43A047']}
                style={styles.iamSafeGrad}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}>
                <Icon name="shield-checkmark" size={24} color="#fff" style={{ marginRight: 12 }} />
                <View>
                  <Text style={styles.iamSafeTitle}>{t('i_am_safe_title')}</Text>
                  <Text style={styles.iamSafeSub}>{t('i_am_safe_sub')}</Text>
                </View>
              </LinearGradient>
            </TouchableOpacity>

            <Text style={styles.iamSafeHint}>
              {t('i_am_safe_hint')}
            </Text>
          </View>

        ) : (
          /* ════════════════════════════════════════════
             IDLE STATE — no active session
             ════════════════════════════════════════════ */
          <>
            {/* Trigger SOS button */}
            <TouchableOpacity style={styles.triggerCard} onPress={triggerSOSFlow} activeOpacity={0.85}>
              <LinearGradient colors={['#7B0000', '#CC0000', '#FF3B30']} style={styles.triggerGrad}>
                <View style={styles.triggerIconOuter}>
                  <View style={styles.triggerIconInner}>
                    <Icon name="navigate" size={30} color="#fff" />
                  </View>
                </View>
                <Text style={styles.triggerTitle}>{t('trigger_sos')}</Text>
                <Text style={styles.triggerSub}>{t('trigger_sos_sub')}</Text>
                <View style={styles.triggerMetaRow}>
                  <Icon name="videocam-outline" size={13} color="rgba(255,255,255,0.7)" />
                  <Text style={styles.triggerMeta}>  {t('trigger_sos_meta1')}</Text>
                  <Text style={styles.triggerMetaSep}>  ·  </Text>
                  <Icon name="chatbubble-ellipses-outline" size={13} color="rgba(255,255,255,0.7)" />
                  <Text style={styles.triggerMeta}>  {t('trigger_sos_meta2')}</Text>
                </View>
              </LinearGradient>
            </TouchableOpacity>

            {/* Idle info */}
            <View style={[styles.idleInfoCard, { backgroundColor: theme.surface }]}>
              <Icon name="information-circle-outline" size={20} color={theme.accent} />
              <Text style={[styles.idleInfoText, { color: theme.textSecondary }]}>
                {t('no_active_session')} <Text style={{ fontWeight: '800', color: theme.textPrimary }}>{t('trigger_sos_cta')}</Text> {t('no_active_session2')}
              </Text>
            </View>
          </>
        )}

        <View style={{ height: 28 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0D1B6E',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 17, fontWeight: '800', color: '#fff', letterSpacing: 1.2 },

  scroll: { padding: 16, backgroundColor: '#F0F2FA' },

  // Risk banner
  riskBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginBottom: 14,
  },
  riskLabel: { color: '#fff', fontWeight: '800', fontSize: 12, letterSpacing: 0.5 },

  // ── Session card ──────────────────────────────────────────────────────────────
  sessionCard: {
    backgroundColor: '#0D1B6E',
    borderRadius: 24,
    overflow: 'hidden',
    marginBottom: 16,
    elevation: 12,
    shadowColor: '#0D1B6E',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
  },

  sessionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 14,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  sessionActiveDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#FF3B30',
  },
  sessionActiveLabel: {
    flex: 1,
    color: '#FF6B6B',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  sessionIdBadge: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  sessionIdText: {
    color: '#7EB8FF',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },

  sessionMetaRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 4,
  },
  sessionMetaItem: { flex: 1, alignItems: 'center', gap: 4 },
  sessionMetaDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.1)', marginVertical: 4 },
  sessionMetaLabel: { color: 'rgba(255,255,255,0.45)', fontSize: 9, fontWeight: '700', letterSpacing: 1 },
  sessionMetaValue: { color: '#fff', fontSize: 11, fontWeight: '700', textAlign: 'center' },

  // Recording sub-panel (inside session card)
  recPanel: {
    backgroundColor: 'rgba(255,59,48,0.08)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,59,48,0.2)',
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginHorizontal: 12,
    borderRadius: 14,
    marginBottom: 14,
  },
  recTopRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  recDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#FF3B30', marginRight: 6 },
  recLabelText: { color: '#FF3B30', fontWeight: '900', fontSize: 13, letterSpacing: 2 },
  recCapture: { color: 'rgba(255,255,255,0.5)', fontSize: 11, fontWeight: '600' },
  recTimerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  recTimerBlock: {},
  recTimerLabel: { color: 'rgba(255,255,255,0.45)', fontSize: 10, fontWeight: '700', letterSpacing: 1 },
  recTimerValue: { color: '#fff', fontSize: 34, fontWeight: '900', letterSpacing: 1.5 },

  stopRecBtn: {
    backgroundColor: '#C62828',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stopRecText: { color: '#fff', fontWeight: '800', fontSize: 11, letterSpacing: 0.5, lineHeight: 15 },

  // Recording done panel
  recDonePanel: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: 'rgba(67,160,71,0.1)',
    borderRadius: 14,
    padding: 14,
    marginHorizontal: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(67,160,71,0.25)',
  },
  recDoneText: { flex: 1, color: 'rgba(255,255,255,0.7)', fontSize: 12, lineHeight: 18 },

  // "I'm Safe" button
  iamSafeBtn: {
    marginHorizontal: 12,
    borderRadius: 18,
    overflow: 'hidden',
    marginBottom: 12,
    elevation: 8,
    shadowColor: '#2E7D32',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
  },
  iamSafeGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 24,
  },
  iamSafeTitle: { color: '#fff', fontSize: 20, fontWeight: '900', letterSpacing: 1.5 },
  iamSafeSub: { color: 'rgba(255,255,255,0.7)', fontSize: 11, marginTop: 2 },
  iamSafeHint: {
    color: 'rgba(255,255,255,0.35)',
    fontSize: 10,
    textAlign: 'center',
    paddingHorizontal: 20,
    paddingBottom: 18,
    lineHeight: 15,
  },

  // ── Idle / Trigger card ───────────────────────────────────────────────────────
  triggerCard: {
    borderRadius: 24,
    overflow: 'hidden',
    marginBottom: 16,
    elevation: 14,
    shadowColor: '#FF0000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 18,
  },
  triggerGrad: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 56,
    paddingHorizontal: 24,
  },
  triggerIconOuter: {
    width: 104,
    height: 104,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  triggerIconInner: {
    width: 78,
    height: 78,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  triggerTitle: { color: '#fff', fontSize: 26, fontWeight: '900', letterSpacing: 2.5 },
  triggerSub: { color: 'rgba(255,255,255,0.7)', fontSize: 13, marginTop: 6, marginBottom: 14 },
  triggerMetaRow: { flexDirection: 'row', alignItems: 'center' },
  triggerMeta: { color: 'rgba(255,255,255,0.6)', fontSize: 11, fontWeight: '600' },
  triggerMetaSep: { color: 'rgba(255,255,255,0.3)', fontSize: 11 },

  idleInfoCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    elevation: 3,
  },
  idleInfoText: {
    flex: 1,
    color: '#555',
    fontSize: 13,
    lineHeight: 20,
  },
});
