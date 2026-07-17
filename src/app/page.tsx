import { CTA } from "@/components/sections/cta";
import { Features } from "@/components/sections/features";
import { GuitarExperience } from "@/components/sections/guitar-experience";
import { Hero } from "@/components/sections/hero";

export default function Home() {
  return (
    <main id="top" className="overflow-clip bg-background">
      <Hero />
      <GuitarExperience framesFolder="/frames/guitar" frameCount={240} />
      <Features />
      <CTA />
    </main>
  );
}
