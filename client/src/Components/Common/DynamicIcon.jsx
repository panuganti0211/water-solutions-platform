import {
  Award,
  ClipboardCheck,
  Droplets,
  Filter,
  FlaskConical,
  Home,
  PhoneCall,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Waves,
  Wrench,
} from "lucide-react";

const ICON_MAP = {
  Droplets,
  ShieldCheck,
  Sparkles,
  Home,
  Sun,
  Waves,
  Filter,
  ClipboardCheck,
  Wrench,
  Award,
  PhoneCall,
  SlidersHorizontal,
  FlaskConical,
};

export function DynamicIcon({ name, className = "h-5 w-5" }) {
  const Icon = (name && ICON_MAP[name]) || Droplets;
  return <Icon className={className} />;
}
