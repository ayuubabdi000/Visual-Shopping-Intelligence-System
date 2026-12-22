import { HealthProvider } from "@/components/HealthProvider";
import { StoreProvider } from "@/components/StoreProvider";
import VisualSearch from "@/components/VisualSearch";

export default function Home() {
  return (
    <HealthProvider>
      <StoreProvider>
        <VisualSearch />
      </StoreProvider>
    </HealthProvider>
  );
}
