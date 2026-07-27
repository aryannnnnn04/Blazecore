import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { FadeInView, PressableScale } from '../../components/Animate';
import { Colors, Spacing, Radius, FontSize } from '../../constants/theme';

const features = [
  {
    title: 'Cost Estimator',
    description: 'Calculate material costs',
    icon: 'calculator-variant',
    color: Colors.accent,
    route: '/(tabs)/estimator' as const,
  },
  {
    title: 'Dashboard',
    description: 'Manage projects',
    icon: 'view-dashboard-outline',
    color: Colors.accentDark,
    route: '/(tabs)/saved-projects' as const,
  },
  {
    title: 'Task Scheduler',
    description: 'Plan your timeline',
    icon: 'calendar-clock',
    color: Colors.success,
    route: '/(tabs)/scheduler' as const,
  },
  {
    title: 'Project Tasks',
    description: 'Organize phases',
    icon: 'clipboard-check-outline',
    color: Colors.warning,
    route: '/(tabs)/tasks' as const,
  },
];

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

export default function HomeScreen() {
  const router = useRouter();

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Top Bar */}
      <FadeInView distance={8}>
        <View style={styles.topBar}>
          <View>
            <Text style={styles.greeting}>{getGreeting()}</Text>
            <Text style={styles.title}>BlazeCore</Text>
          </View>
          <TouchableOpacity
            style={styles.profileButton}
            onPress={() => router.push('/profile')}
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons name="account" size={26} color={Colors.accent} />
          </TouchableOpacity>
        </View>
      </FadeInView>

      {/* Hero Card */}
      <FadeInView delay={80}>
        <PressableScale
          scaleTo={0.98}
          onPress={() => router.push('/(tabs)/estimator')}
        >
          <LinearGradient
            colors={[Colors.accent, Colors.accentDark]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroCard}
          >
            <View style={styles.heroContent}>
              <Text style={styles.heroEyebrow}>BUILD SMART. BUILD FAST.</Text>
              <Text style={styles.heroTitle}>Estimate your{'\n'}construction cost</Text>
              <View style={styles.heroCta}>
                <Text style={styles.heroCtaText}>Start Estimating</Text>
                <MaterialCommunityIcons name="arrow-right" size={16} color={Colors.accentDark} />
              </View>
            </View>
            <View style={styles.heroIconWrap}>
              <MaterialCommunityIcons name="home-analytics" size={72} color="rgba(255,255,255,0.35)" />
            </View>
          </LinearGradient>
        </PressableScale>
      </FadeInView>

      {/* Quick Stats */}
      <FadeInView delay={160}>
        <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <View style={[styles.statIconChip, { backgroundColor: Colors.accentLight + '50' }]}>
            <MaterialCommunityIcons name="hammer-wrench" size={18} color={Colors.accent} />
          </View>
          <Text style={styles.statNumber}>4</Text>
          <Text style={styles.statLabel}>Tools</Text>
        </View>
        <View style={styles.statCard}>
          <View style={[styles.statIconChip, { backgroundColor: Colors.success + '18' }]}>
            <MaterialCommunityIcons name="currency-inr" size={18} color={Colors.success} />
          </View>
          <Text style={styles.statNumber}>₹0</Text>
          <Text style={styles.statLabel}>Estimated</Text>
        </View>
        <View style={styles.statCard}>
          <View style={[styles.statIconChip, { backgroundColor: Colors.info + '18' }]}>
            <MaterialCommunityIcons name="folder-outline" size={18} color={Colors.info} />
          </View>
          <Text style={styles.statNumber}>0</Text>
          <Text style={styles.statLabel}>Projects</Text>
        </View>
        </View>
      </FadeInView>

      {/* Features Grid */}
      <FadeInView delay={220}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Tools</Text>
          <Text style={styles.sectionSubtitle}>Everything you need for your project</Text>
        </View>
      </FadeInView>

      <View style={styles.featuresGrid}>
        {features.map((feature, index) => (
          <FadeInView key={index} delay={260 + index * 70} style={styles.featureCardWrap}>
            <PressableScale
              style={styles.featureCard}
              onPress={() => router.push(feature.route)}
            >
              <View style={styles.featureCardTop}>
                <View style={[styles.cardIconContainer, { backgroundColor: feature.color + '15' }]}>
                  <MaterialCommunityIcons name={feature.icon as any} size={26} color={feature.color} />
                </View>
                <MaterialCommunityIcons name="chevron-right" size={20} color={Colors.textMuted} />
              </View>
              <Text style={styles.cardTitle}>{feature.title}</Text>
              <Text style={styles.cardDescription}>{feature.description}</Text>
            </PressableScale>
          </FadeInView>
        ))}
      </View>

      {/* Info Tip */}
      <FadeInView delay={560}>
        <View style={styles.tipCard}>
          <View style={styles.tipIcon}>
            <MaterialCommunityIcons name="lightbulb-on-outline" size={20} color={Colors.warning} />
          </View>
          <View style={styles.tipContent}>
            <Text style={styles.tipTitle}>Pro Tip</Text>
            <Text style={styles.tipText}>
              Start with the Cost Estimator to calculate your project expenses, then track progress with the scheduler.
            </Text>
          </View>
        </View>
      </FadeInView>

      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingTop: 60,
    paddingBottom: Spacing.lg,
  },
  greeting: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    fontWeight: '500',
    letterSpacing: 0.4,
    marginBottom: 2,
  },
  title: {
    fontSize: FontSize.xl,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.5,
  },
  profileButton: {
    width: 46,
    height: 46,
    borderRadius: Radius.full,
    backgroundColor: Colors.bgCard,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 6,
    elevation: 2,
  },
  heroCard: {
    flexDirection: 'row',
    marginHorizontal: Spacing.xl,
    borderRadius: Radius.xl,
    padding: Spacing.xxl,
    overflow: 'hidden',
    shadowColor: 'rgba(160, 120, 80, 0.35)',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 16,
    elevation: 6,
  },
  heroContent: {
    flex: 1,
  },
  heroEyebrow: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.85)',
    letterSpacing: 1.4,
    marginBottom: Spacing.sm,
  },
  heroTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: '#FFFFFF',
    lineHeight: 24,
    marginBottom: Spacing.lg,
  },
  heroCta: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
    gap: 6,
  },
  heroCtaText: {
    fontSize: FontSize.sm,
    fontWeight: '700',
    color: Colors.accentDark,
  },
  heroIconWrap: {
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    gap: Spacing.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadowMd,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 6,
    elevation: 2,
  },
  statIconChip: {
    width: 34,
    height: 34,
    borderRadius: Radius.full,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  statNumber: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: 2,
  },
  statLabel: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  sectionHeader: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xxxl,
    paddingBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: Spacing.xl,
    gap: Spacing.md,
  },
  featureCardWrap: {
    width: '47.5%',
  },
  featureCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadowMd,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 10,
    elevation: 3,
  },
  featureCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  cardIconContainer: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  cardDescription: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    lineHeight: 16,
  },
  tipCard: {
    flexDirection: 'row',
    backgroundColor: Colors.accentLight + '30',
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    marginHorizontal: Spacing.xl,
    marginTop: Spacing.xxxl,
    borderWidth: 1,
    borderColor: Colors.accentLight,
  },
  tipIcon: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    backgroundColor: Colors.bgCard,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  tipContent: {
    flex: 1,
  },
  tipTitle: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  tipText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
});
