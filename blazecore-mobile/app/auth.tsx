import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  Text,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { TextInput, Button } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Colors, Spacing, Radius, FontSize } from '../constants/theme';

const AuthScreen = () => {
  const router = useRouter();
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loginData, setLoginData] = useState({
    email: '',
    password: '',
  });

  const [signUpData, setSignUpData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
  });

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validatePassword = (password: string) => {
    return password.length >= 6;
  };

  const handleLogin = async () => {
    if (!loginData.email.trim()) {
      Alert.alert('Error', 'Please enter your email');
      return;
    }

    if (!validateEmail(loginData.email)) {
      Alert.alert('Error', 'Please enter a valid email address');
      return;
    }

    if (!loginData.password) {
      Alert.alert('Error', 'Please enter your password');
      return;
    }

    setLoading(true);
    try {
      // Simulate authentication delay
      await new Promise((resolve) => setTimeout(resolve, 1500));

      // Mock successful login - in production, call your backend
      console.log('Login successful:', loginData.email);

      // Navigate to home screen
      router.replace('/(tabs)');
    } catch {
      Alert.alert('Login Failed', 'Please check your credentials and try again');
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async () => {
    if (!signUpData.fullName.trim()) {
      Alert.alert('Error', 'Please enter your full name');
      return;
    }

    if (!signUpData.email.trim()) {
      Alert.alert('Error', 'Please enter your email');
      return;
    }

    if (!validateEmail(signUpData.email)) {
      Alert.alert('Error', 'Please enter a valid email address');
      return;
    }

    if (!signUpData.phone.trim()) {
      Alert.alert('Error', 'Please enter your phone number');
      return;
    }

    if (!signUpData.password) {
      Alert.alert('Error', 'Please enter a password');
      return;
    }

    if (!validatePassword(signUpData.password)) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }

    if (signUpData.password !== signUpData.confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      // Simulate registration delay
      await new Promise((resolve) => setTimeout(resolve, 1500));

      // Mock successful signup - in production, call your backend
      console.log('Sign up successful:', signUpData);

      Alert.alert('Success', 'Account created successfully! Please log in.');

      // Switch to login mode
      setIsSignUp(false);
      setLoginData({ email: signUpData.email, password: '' });
      setSignUpData({ fullName: '', email: '', password: '', confirmPassword: '', phone: '' });
    } catch {
      Alert.alert('Sign Up Failed', 'Please try again later');
    } finally {
      setLoading(false);
    }
  };

  const handleGuestLogin = () => {
    console.log('Guest login');
    Alert.alert('Guest Mode', 'You are now in guest mode. Some features may be limited.');
    router.replace('/(tabs)');
  };

  const inputTheme = {
    colors: {
      primary: Colors.accent,
      background: Colors.inputBg,
      text: Colors.textPrimary,
      placeholder: Colors.textMuted,
    },
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Logo & Header */}
        <View style={styles.headerSection}>
          <View style={styles.logoContainer}>
            <MaterialCommunityIcons name="home-city" size={44} color={Colors.accent} />
          </View>
          <Text style={styles.appName}>BlazeCore</Text>
          <Text style={styles.appTagline}>{isSignUp ? 'Create your account' : 'Welcome back'}</Text>
          <Text style={styles.appDescription}>
            {isSignUp
              ? 'Sign up to start calculating construction costs'
              : 'Sign in to continue managing your projects'}
          </Text>
        </View>

        {/* Forms */}
        <View style={styles.formContainer}>
          {!isSignUp ? (
            // Login Form
            <View style={styles.form}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email Address</Text>
                <TextInput
                  mode="outlined"
                  style={styles.input}
                  placeholder="you@example.com"
                  value={loginData.email}
                  onChangeText={(text) => setLoginData({ ...loginData, email: text })}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  editable={!loading}
                  left={<TextInput.Icon icon="email-outline" color={Colors.accent} />}
                  outlineColor={Colors.border}
                  activeOutlineColor={Colors.accent}
                  theme={inputTheme}
                />
              </View>

              <View style={styles.inputGroup}>
                <View style={styles.labelRow}>
                  <Text style={styles.label}>Password</Text>
                  <TouchableOpacity>
                    <Text style={styles.forgotPassword}>Forgot?</Text>
                  </TouchableOpacity>
                </View>
                <TextInput
                  mode="outlined"
                  style={styles.input}
                  placeholder="Enter your password"
                  value={loginData.password}
                  onChangeText={(text) => setLoginData({ ...loginData, password: text })}
                  secureTextEntry={!showPassword}
                  editable={!loading}
                  left={<TextInput.Icon icon="lock-outline" color={Colors.accent} />}
                  right={
                    <TextInput.Icon
                      icon={showPassword ? 'eye' : 'eye-off'}
                      color={Colors.textMuted}
                      onPress={() => setShowPassword(!showPassword)}
                    />
                  }
                  outlineColor={Colors.border}
                  activeOutlineColor={Colors.accent}
                  theme={inputTheme}
                />
              </View>

              <Button
                mode="contained"
                onPress={handleLogin}
                loading={loading}
                disabled={loading}
                style={styles.primaryButton}
                contentStyle={styles.buttonContent}
                labelStyle={styles.buttonLabel}
                buttonColor={Colors.accent}
                textColor="#FFFFFF"
              >
                {loading ? 'Signing In...' : 'Sign In'}
              </Button>

              <Button
                mode="outlined"
                onPress={handleGuestLogin}
                disabled={loading}
                style={styles.secondaryButton}
                contentStyle={styles.buttonContent}
                labelStyle={styles.secondaryButtonLabel}
                textColor={Colors.textSecondary}
              >
                Continue as Guest
              </Button>
            </View>
          ) : (
            // Sign Up Form
            <View style={styles.form}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Full Name</Text>
                <TextInput
                  mode="outlined"
                  style={styles.input}
                  placeholder="Enter your full name"
                  value={signUpData.fullName}
                  onChangeText={(text) => setSignUpData({ ...signUpData, fullName: text })}
                  editable={!loading}
                  left={<TextInput.Icon icon="account-outline" color={Colors.accent} />}
                  outlineColor={Colors.border}
                  activeOutlineColor={Colors.accent}
                  theme={inputTheme}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email Address</Text>
                <TextInput
                  mode="outlined"
                  style={styles.input}
                  placeholder="you@example.com"
                  value={signUpData.email}
                  onChangeText={(text) => setSignUpData({ ...signUpData, email: text })}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  editable={!loading}
                  left={<TextInput.Icon icon="email-outline" color={Colors.accent} />}
                  outlineColor={Colors.border}
                  activeOutlineColor={Colors.accent}
                  theme={inputTheme}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Phone Number</Text>
                <TextInput
                  mode="outlined"
                  style={styles.input}
                  placeholder="Enter your phone number"
                  value={signUpData.phone}
                  onChangeText={(text) => setSignUpData({ ...signUpData, phone: text })}
                  keyboardType="phone-pad"
                  editable={!loading}
                  left={<TextInput.Icon icon="phone-outline" color={Colors.accent} />}
                  outlineColor={Colors.border}
                  activeOutlineColor={Colors.accent}
                  theme={inputTheme}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Password</Text>
                <TextInput
                  mode="outlined"
                  style={styles.input}
                  placeholder="Create a password (min 6 characters)"
                  value={signUpData.password}
                  onChangeText={(text) => setSignUpData({ ...signUpData, password: text })}
                  secureTextEntry={!showPassword}
                  editable={!loading}
                  left={<TextInput.Icon icon="lock-outline" color={Colors.accent} />}
                  right={
                    <TextInput.Icon
                      icon={showPassword ? 'eye' : 'eye-off'}
                      color={Colors.textMuted}
                      onPress={() => setShowPassword(!showPassword)}
                    />
                  }
                  outlineColor={Colors.border}
                  activeOutlineColor={Colors.accent}
                  theme={inputTheme}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Confirm Password</Text>
                <TextInput
                  mode="outlined"
                  style={styles.input}
                  placeholder="Confirm your password"
                  value={signUpData.confirmPassword}
                  onChangeText={(text) => setSignUpData({ ...signUpData, confirmPassword: text })}
                  secureTextEntry={!showConfirmPassword}
                  editable={!loading}
                  left={<TextInput.Icon icon="lock-check-outline" color={Colors.accent} />}
                  right={
                    <TextInput.Icon
                      icon={showConfirmPassword ? 'eye' : 'eye-off'}
                      color={Colors.textMuted}
                      onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    />
                  }
                  outlineColor={Colors.border}
                  activeOutlineColor={Colors.accent}
                  theme={inputTheme}
                />
              </View>

              <Button
                mode="contained"
                onPress={handleSignUp}
                loading={loading}
                disabled={loading}
                style={styles.primaryButton}
                contentStyle={styles.buttonContent}
                labelStyle={styles.buttonLabel}
                buttonColor={Colors.accent}
                textColor="#FFFFFF"
              >
                {loading ? 'Creating Account...' : 'Create Account'}
              </Button>
            </View>
          )}

          {/* Social Login */}
          <View style={styles.dividerContainer}>
            <View style={styles.divider} />
            <Text style={styles.dividerText}>Or continue with</Text>
            <View style={styles.divider} />
          </View>

          <View style={styles.socialContainer}>
            <TouchableOpacity style={styles.socialButton} disabled={loading}>
              <MaterialCommunityIcons name="google" size={22} color="#DB4437" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.socialButton} disabled={loading}>
              <MaterialCommunityIcons name="facebook" size={22} color="#1877F2" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.socialButton} disabled={loading}>
              <MaterialCommunityIcons name="apple" size={22} color={Colors.textPrimary} />
            </TouchableOpacity>
          </View>

          {/* Toggle Sign Up / Login */}
          <View style={styles.toggleContainer}>
            <Text style={styles.toggleText}>
              {isSignUp ? 'Already have an account? ' : "Don't have an account? "}
            </Text>
            <TouchableOpacity
              onPress={() => {
                setIsSignUp(!isSignUp);
                setLoginData({ email: '', password: '' });
                setSignUpData({ fullName: '', email: '', password: '', confirmPassword: '', phone: '' });
              }}
              disabled={loading}
            >
              <Text style={styles.toggleButton}>{isSignUp ? 'Sign In' : 'Sign Up'}</Text>
            </TouchableOpacity>
          </View>

          {/* Terms & Privacy */}
          <Text style={styles.termsText}>
            By continuing, you agree to our{' '}
            <Text style={styles.termsLink}>Terms of Service</Text> and{' '}
            <Text style={styles.termsLink}>Privacy Policy</Text>
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: 40,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: Spacing.xxxl,
    paddingTop: Spacing.xl,
  },
  logoContainer: {
    width: 80,
    height: 80,
    borderRadius: Radius.xl,
    backgroundColor: Colors.accentLight + '55',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.accentLight,
  },
  appName: {
    fontSize: FontSize.xxl,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
    letterSpacing: -0.5,
  },
  appTagline: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.accentDark,
    marginBottom: Spacing.sm,
  },
  appDescription: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 280,
  },
  formContainer: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadowMd,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 16,
    elevation: 3,
  },
  form: {
    gap: Spacing.lg,
  },
  inputGroup: {
    gap: Spacing.sm,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  forgotPassword: {
    fontSize: FontSize.xs,
    color: Colors.accent,
    fontWeight: '600',
  },
  input: {
    backgroundColor: Colors.inputBg,
    fontSize: FontSize.md,
  },
  primaryButton: {
    borderRadius: Radius.md,
    marginTop: Spacing.xs,
  },
  secondaryButton: {
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: Radius.md,
  },
  secondaryButtonLabel: {
    fontSize: FontSize.sm,
    fontWeight: '600',
  },
  buttonContent: {
    height: 48,
  },
  buttonLabel: {
    fontSize: FontSize.sm,
    fontWeight: '700',
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: Spacing.xl,
    gap: Spacing.md,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  dividerText: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  socialContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.xl,
    marginBottom: Spacing.xl,
  },
  socialButton: {
    width: 52,
    height: 52,
    borderRadius: Radius.full,
    backgroundColor: Colors.bgSecondary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  toggleContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.lg,
    flexWrap: 'wrap',
  },
  toggleText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  toggleButton: {
    fontSize: FontSize.sm,
    color: Colors.accent,
    fontWeight: '700',
  },
  termsText: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 16,
  },
  termsLink: {
    color: Colors.accent,
    fontWeight: '600',
  },
});

export default AuthScreen;
