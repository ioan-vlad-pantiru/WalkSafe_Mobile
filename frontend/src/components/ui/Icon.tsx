import React from "react";
import { Platform, StyleProp, ViewStyle } from "react-native";
import { SymbolView, SymbolViewProps, SymbolWeight } from "expo-symbols";
import { Ionicons } from "@expo/vector-icons";

type Pair = [ios: SymbolViewProps["name"], other: keyof typeof Ionicons.glyphMap];

const ICONS = {
  map: ["map.fill", "map"],
  explore: ["signpost.right.fill", "compass"],
  profile: ["person.crop.circle.fill", "person-circle"],
  search: ["magnifyingglass", "search"],
  close: ["xmark", "close"],
  clear: ["xmark.circle.fill", "close-circle"],
  back: ["chevron.left", "chevron-back"],
  forward: ["chevron.right", "chevron-forward"],
  location: ["location", "locate-outline"],
  locationActive: ["location.fill", "locate"],
  pin: ["mappin.circle.fill", "location"],
  store: ["storefront.fill", "storefront"],
  recent: ["clock.arrow.circlepath", "time"],
  help: ["person.wave.2.fill", "hand-left"],
  phone: ["phone.fill", "call"],
  share: ["square.and.arrow.up", "share-outline"],
  walk: ["figure.walk", "walk"],
  star: ["star.fill", "star"],
  starEmpty: ["star", "star-outline"],
  leaf: ["leaf.fill", "leaf"],
  tree: ["tree.fill", "partly-sunny"],
  water: ["drop.fill", "water"],
  wind: ["wind", "cloud"],
  tag: ["tag.fill", "pricetag"],
  lock: ["lock.fill", "lock-closed"],
  globe: ["globe", "globe-outline"],
  offline: ["wifi.slash", "cloud-offline"],
  warning: ["exclamationmark.triangle.fill", "warning"],
  camera: ["camera.fill", "camera"],
  edit: ["pencil", "create"],
  check: ["checkmark", "checkmark"],
  overview: ["point.topleft.down.curvedto.point.bottomright.up", "scan"],
  reroute: ["arrow.triangle.2.circlepath", "refresh"],
  flag: ["flag.checkered", "flag"],
  thumbsUp: ["hand.thumbsup.fill", "thumbs-up"],
  straight: ["arrow.up", "arrow-up"],
  left: ["arrow.turn.up.left", "arrow-back"],
  right: ["arrow.turn.up.right", "arrow-forward"],
  slightLeft: ["arrow.up.left", "arrow-back"],
  slightRight: ["arrow.up.right", "arrow-forward"],
  uturn: ["arrow.uturn.down", "return-down-back"],
  roundabout: ["arrow.triangle.2.circlepath", "sync"],
} satisfies Record<string, Pair>;

export type IconName = keyof typeof ICONS;

type IconProps = {
  name: IconName;
  size?: number;
  color: string;
  weight?: SymbolWeight;
  style?: StyleProp<ViewStyle>;
};

const Icon: React.FC<IconProps> = ({ name, size = 20, color, weight = "semibold", style }) => {
  const [ios, other] = ICONS[name] as Pair;
  if (Platform.OS !== "ios") {
    return <Ionicons name={other} size={size} color={color} style={style as any} />;
  }
  return (
    <SymbolView
      name={ios}
      tintColor={color}
      weight={weight}
      resizeMode="scaleAspectFit"
      style={[{ width: size, height: size }, style]}
    />
  );
};

export default Icon;
