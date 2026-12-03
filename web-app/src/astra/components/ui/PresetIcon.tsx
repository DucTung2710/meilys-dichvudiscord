import {
  Code2,
  Gamepad2,
  Headphones,
  Moon,
  Sparkles,
  Terminal,
} from "lucide-react";
import type { RpcPreset } from "@/astra/lib/presets";

const ICON_MAP = {
  code: Code2,
  moon: Moon,
  headphones: Headphones,
  gamepad: Gamepad2,
  sparkles: Sparkles,
  terminal: Terminal,
} as const;

export function PresetIcon({
  iconKey,
  className = "h-7 w-7",
}: {
  iconKey: RpcPreset["iconKey"];
  className?: string;
}) {
  const Icon = ICON_MAP[iconKey];
  return <Icon className={className} aria-hidden="true" />;
}
