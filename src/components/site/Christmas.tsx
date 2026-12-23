// Christmas decorations. Removal steps are at the top of src/christmas.css.
import { Link } from "@tanstack/react-router";

import photo from "@/assets/sipora-christmas.webp.asset.json";
import { Button } from "@/components/ui/button";

const BULBS = Array.from({ length: 42 }, (_, index) => index);

export function ChristmasLights() {
  return (
    <div className="xmas-lights" aria-hidden="true">
      {BULBS.map((bulb) => (
        <span key={bulb} />
      ))}
    </div>
  );
}

export function ChristmasSnow() {
  return <div className="xmas-snow" aria-hidden="true" />;
}

export function ChristmasHero() {
  return (
    <section className="px-3 pt-8">
      <div className="mx-auto max-w-6xl">
        <img
          src={photo.url}
          alt="SIPORA Christmas: a nutcracker pulls a red scarf on a bottle"
          width={1200}
          height={896}
          fetchPriority="high"
          className="h-auto w-full rounded-3xl shadow-soft"
        />
        <div className="mt-5 flex justify-center">
          <Button asChild size="lg">
            <Link to="/discover">Shop now</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
