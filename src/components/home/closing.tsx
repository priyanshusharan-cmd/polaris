import { Arrow, Button } from "@/components/ui";
import { photo, photos, srcSet } from "@/data/photos";

export function Closing() {
  return (
    <section aria-labelledby="home-closing" className="relative flex min-h-[100svh] items-center overflow-hidden bg-night py-24">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={photo(photos.auroraIgloo, 960)}
        srcSet={srcSet(photos.auroraIgloo)}
        sizes="100vw"
        alt="Green aurora over an igloo-shaped shelter on the ice"
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-[linear-gradient(0deg,rgba(5,13,22,0.92)_0%,rgba(5,13,22,0.6)_50%,rgba(5,13,22,0.75)_100%)]"
      />
      <div className="wrap relative">
        <h2 id="home-closing" className="display max-w-[14ch] text-[clamp(52px,9vw,148px)] leading-[0.92]">
          Ninety degrees south. <em className="text-glacier">No paywall.</em>
        </h2>
        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <Button href="/archive/" className="sm:min-w-[200px]">
            Search the archive <Arrow />
          </Button>
          <Button href="/upload/" variant="ghost" className="sm:min-w-[200px]">
            Upload a resource
          </Button>
        </div>
      </div>
    </section>
  );
}
