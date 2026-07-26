import React, { useEffect, useRef } from 'react';
import { Modal, View, StyleSheet, Animated, TouchableWithoutFeedback, Platform } from 'react-native';
import { Colors, Radius, Spacing } from '../../constants/theme';

type Props = {
  visible: boolean;
  onDismiss?: () => void;
  children?: React.ReactNode;
  height?: number;
};

const SlideUpModal: React.FC<Props> = ({ visible, onDismiss, children, height = 340 }) => {
  const translateY = useRef(new Animated.Value(height)).current;

  useEffect(() => {
    if (visible) {
      Animated.timing(translateY, { toValue: 0, useNativeDriver: true, duration: 300 }).start();
    } else {
      Animated.timing(translateY, { toValue: height, useNativeDriver: true, duration: 240 }).start();
    }
  }, [visible, translateY, height]);

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onDismiss}>
      <TouchableWithoutFeedback onPress={onDismiss}>
        <View style={styles.backdrop} />
      </TouchableWithoutFeedback>

      <Animated.View style={[styles.container, { transform: [{ translateY }] }]}>
        <View style={styles.handle} />
        <View style={styles.content}>{children}</View>
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.overlay,
    zIndex: 10,
  },
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 11,
    backgroundColor: Colors.bgCard,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.sm,
    paddingBottom: Platform.OS === 'ios' ? 34 : Spacing.lg,
    shadowColor: Colors.shadowLg,
    shadowOpacity: 1,
    shadowOffset: { width: 0, height: -4 },
    shadowRadius: 16,
    elevation: 10,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.divider,
    alignSelf: 'center',
    marginVertical: Spacing.sm,
  },
  content: {
    maxHeight: 640,
  },
});

export default SlideUpModal;
