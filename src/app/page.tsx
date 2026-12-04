import { ContentText } from "@/components/content-text";
import { PhotoSlot } from "@/components/photo-slot";
import { content } from "@/content";

export default function Home() {
  const home = content.homePage();

  return (
    <main>
      <section
        aria-labelledby="headline"
        className="mx-auto grid max-w-page gap-section px-gutter py-section desktop:grid-cols-2 desktop:items-center"
      >
        <PhotoSlot
          photo={home.hero}
          // Half the page width on desktop, full width on a phone. Keep in
          // step with --breakpoint-desktop and --container-page in globals.css.
          sizes="(min-width: 60rem) 36rem, 100vw"
          preload
        />
        <div className="max-w-measure">
          <h1
            id="headline"
            className="text-display font-bold desktop:text-display-wide"
          >
            <ContentText value={home.headline} />
          </h1>
          <p className="mt-stack text-lead">
            <ContentText value={home.supportingLine} />
          </p>
        </div>
      </section>
    </main>
  );
}
