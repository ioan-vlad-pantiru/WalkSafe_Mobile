import React, { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Linking, Share, StyleSheet, Text, View } from "react-native";
import * as Location from "expo-location";
import { signFont, type, useTheme } from "@/constants/theme";
import Button from "./ui/Button";
import PageSheet from "./ui/PageSheet";
import Sign from "./ui/Sign";

type HelpSheetProps = { visible: boolean; onClose: () => void; destinationName?: string };

type Spot = { latitude: number; longitude: number; address: string | null };

/** Where am I, call for help, tell someone. Nothing here implies monitoring. */
const HelpSheet: React.FC<HelpSheetProps> = ({ visible, onClose, destinationName }) => {
  const theme = useTheme();
  const [spot, setSpot] = useState<Spot | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    setSpot(null);
    setFailed(false);
    (async () => {
      try {
        const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
        if (!active) return;
        const here = { latitude: coords.latitude, longitude: coords.longitude };
        setSpot({ ...here, address: null });
        const [place] = await Location.reverseGeocodeAsync(here);
        const address = [place?.name ?? place?.street, place?.city].filter(Boolean).join(", ");
        if (active && address) setSpot({ ...here, address });
      } catch {
        if (active) setFailed(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [visible]);

  const call = () =>
    Linking.openURL("tel:112").catch(() => Alert.alert("Can't start a call", "Dial 112 from the Phone app."));

  const share = () => {
    if (!spot) return;
    const point = `${spot.latitude.toFixed(6)},${spot.longitude.toFixed(6)}`;
    const heading = destinationName ? ` I'm walking to ${destinationName}.` : "";
    Share.share({ message: `This is where I am now.${heading} https://maps.apple.com/?ll=${point}&q=${point}` }).catch(() => {});
  };

  return (
    <PageSheet visible={visible} title="Help" onClose={onClose}>
      <Sign>
        <Text style={[type.subhead, { color: theme.signTextMuted }]}>You are here</Text>
        {spot ? (
          <>
            <Text selectable style={[styles.address, { color: theme.signText }]}>
              {spot.address ?? "Finding the street name…"}
            </Text>
            <Text selectable style={[type.subhead, styles.numbers, { color: theme.signTextMuted }]}>
              {spot.latitude.toFixed(5)}, {spot.longitude.toFixed(5)}
            </Text>
          </>
        ) : failed ? (
          <Text style={[type.body, styles.gap, { color: theme.signText }]}>
            Your location isn't available. Check that WalkSafe can use it in Settings.
          </Text>
        ) : (
          <ActivityIndicator color={theme.signText} style={styles.gap} />
        )}
      </Sign>

      <View style={styles.actions}>
        <Button title="Call 112" icon="phone" kind="danger" onPress={call} />
        <Button title="Share where I am now" icon="share" kind="quiet" onPress={share} disabled={!spot} />
      </View>
      <Text style={[type.footnote, { color: theme.inkMuted }]}>
        112 is the emergency number across the EU. Sharing sends your position once. WalkSafe doesn't track your walk
        or alert anyone for you.
      </Text>
    </PageSheet>
  );
};

const styles = StyleSheet.create({
  address: { fontFamily: signFont.bold, fontSize: 24, lineHeight: 30, marginTop: 6 },
  numbers: { fontVariant: ["tabular-nums"], marginTop: 2 },
  gap: { marginTop: 8, alignSelf: "flex-start" },
  actions: { gap: 10, marginTop: 20, marginBottom: 16 },
});

export default HelpSheet;
