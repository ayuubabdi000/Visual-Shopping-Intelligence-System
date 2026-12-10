import { HealthProvider } from "@/components/HealthProvider";
import VisualSearch from "@/components/VisualSearch";

export default function Home() {
  return (
    <HealthProvider>
      <VisualSearch />
    </HealthProvider>
  );
}
