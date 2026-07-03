import { Nav } from "@/components/nav";
import { Hero } from "@/components/hero";
import { WorkGrid } from "@/components/work-grid";
import { About } from "@/components/about";
import { HobbiesPan } from "@/components/hobbies-pan";
import { FooterContact } from "@/components/footer-contact";

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <WorkGrid />
        <About />
        <HobbiesPan />
      </main>
      <FooterContact />
    </>
  );
}
