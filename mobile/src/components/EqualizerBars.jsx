import { useEffect, useRef } from "react";
import { View, Animated, StyleSheet } from "react-native";
import { COLORS } from "../constants/theme";

const EqualizerBars = ({ active = true }) => {
  const b1 = useRef(new Animated.Value(0.3)).current;
  const b2 = useRef(new Animated.Value(0.6)).current;
  const b3 = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    if (!active) {
      [b1, b2, b3].forEach((val) => val.setValue(0.28));
      return;
    }

    const animate = (val, dur) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(val, {
            toValue: 1,
            duration: dur,
            useNativeDriver: true,
          }),
          Animated.timing(val, {
            toValue: 0.25,
            duration: dur,
            useNativeDriver: true,
          }),
        ])
      );

    const a1 = animate(b1, 360);
    const a2 = animate(b2, 480);
    const a3 = animate(b3, 300);

    a1.start();
    a2.start();
    a3.start();

    return () => {
      a1.stop();
      a2.stop();
      a3.stop();
    };
  }, [active, b1, b2, b3]);

  return (
    <View style={styles.wrap}>
      {[b1, b2, b3].map((val, i) => (
        <Animated.View
          key={i}
          style={[
            styles.bar,
            {
              transform: [{ scaleY: val }],
            },
          ]}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "flex-end",
    height: 14,
    gap: 2,
  },
  bar: {
    width: 3,
    height: 14,
    borderRadius: 2,
    backgroundColor: COLORS.accent,
  },
});

export default EqualizerBars;