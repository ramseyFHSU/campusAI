import { Badge } from '../brand/Brand';

/** The banner at the top of each public page: label, heading, intro and illustration. */
export default function PageHero({ badge, title, intro, image, imageSize = [1400, 788], children, priority = false }) {
  return (
    <section className="page-wrap grid items-center gap-8 py-8 md:py-10 lg:grid-cols-[1fr_.9fr]">
      <div>
        {badge && <Badge>{badge}</Badge>}
        <h1 className="display-title mt-5">{title}</h1>
        {intro && <p className="lead mt-5 max-w-2xl">{intro}</p>}
        {children && <div className="mt-7 flex flex-wrap gap-4">{children}</div>}
      </div>
      {image && (
        <div className="flex justify-center lg:justify-end">
          <img
            src={image}
            alt=""
            width={imageSize[0]}
            height={imageSize[1]}
            fetchpriority={priority ? 'high' : undefined}
            decoding="async"
            className="h-auto w-full max-w-2xl object-contain"
          />
        </div>
      )}
    </section>
  );
}
