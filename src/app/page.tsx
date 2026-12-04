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
