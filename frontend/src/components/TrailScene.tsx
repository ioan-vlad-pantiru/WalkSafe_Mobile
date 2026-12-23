import React, { useEffect, useRef } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from "react-native";
import Svg, { Path, Rect } from "react-native-svg";
import { useTheme } from "@/constants/theme";

const AnimatedPath = Animated.createAnimatedComponent(Path);
const TRAIL = "M 286 70 C 326 112 250 126 268 152 C 288 180 356 172 334 206 C 310 244 118 214 96 254 C 84 276 110 300 128 330";
const FAR_RIDGE = "C48 92 92 118 140 98 C196 74 232 104 276 90 C322 76 356 98 390 84";
const TRAIL_LENGTH = 560;

/** Three ridges and one marked trail that leads down to the form. */
const TrailScene: React.FC<{ height: number }> = ({ height }) => {
  const theme = useTheme();
  const offset = useRef(new Animated.Value(TRAIL_LENGTH)).current;

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (!active) return;
      if (reduce) offset.setValue(0);
      else
        Animated.timing(offset, {
          toValue: 0,
          duration: 1500,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: false,
        }).start();
    });
    return () => {
      active = false;
      offset.stopAnimation();
    };
  }, [offset]);

  return (
    <View style={[styles.scene, { height, backgroundColor: theme.sign }]} accessible={false} importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height="100%" viewBox="0 0 390 320" preserveAspectRatio="xMidYMax slice">
        <Path d={`M0 116 ${FAR_RIDGE} V320 H0 Z`} fill="#1A5A3D" />
        <Path d="M0 178 C62 146 110 176 168 154 C226 132 262 164 316 146 C350 134 372 146 390 142 V320 H0 Z" fill="#23704C" />
        <Path d="M0 250 C70 214 128 246 196 224 C258 204 320 236 390 210 V320 H0 Z" fill="#2E855B" />
        <Path d={TRAIL} stroke={theme.signDeep} strokeOpacity={0.35} strokeWidth={13} strokeLinecap="round" fill="none" />
        <AnimatedPath
          d={TRAIL}
          stroke={theme.trail}
          strokeWidth={7}
          strokeLinecap="round"
          strokeDasharray={[TRAIL_LENGTH, TRAIL_LENGTH]}
          strokeDashoffset={offset}
          fill="none"
        />
        {/* The sky covers the trail's far end, so it disappears over the ridge. */}
        <Path d={`M0 116 ${FAR_RIDGE} V-200 H0 Z`} fill={theme.sign} />
        {/* A painted trail mark on its post. */}
        <Rect x={222} y={262} width={5} height={42} rx={2} fill={theme.signDeep} />
        <Rect x={211} y={244} width={27} height={27} rx={4} fill={theme.signText} />
        <Rect x={220} y={244} width={9} height={27} fill={theme.trail} />
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({ scene: { overflow: "hidden" } });

export default TrailScene;
