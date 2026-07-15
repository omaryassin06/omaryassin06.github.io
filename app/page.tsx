import { PortalHub } from "@/components/portal-hub";
import { DotField } from "@/components/dot-field";
import { ThemeToggle } from "@/components/theme-toggle";

export default function Home() {
  return (
    <main>
      <DotField />
      <ThemeToggle />
      <PortalHub />
    </main>
  );
}
