import type { IconName } from "@/components/ui/Icon";

/** How the backend's route preferences are named and drawn in the app. */
const TAGS: Record<string, { label: string; icon: IconName }> = {
  Nature: { label: "Greenery", icon: "leaf" },
  Shadow: { label: "Shade", icon: "tree" },
  Water: { label: "Water", icon: "water" },
  "No Pollution": { label: "Clean air", icon: "wind" },
};

export const tagInfo = (name: string): { label: string; icon: IconName } =>
  TAGS[name.trim()] ?? { label: name.trim(), icon: "tag" };
