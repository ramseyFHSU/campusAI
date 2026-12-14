import { mediaUrl } from '../../utils/media';

/** Profile picture, falling back to the person's initial. Decorative: the name is always shown beside it. */
export default function Avatar({ user, src, className = 'h-10 w-10 text-base' }) {
  const image = src ?? mediaUrl(user?.avatar);
  return (
    <span className={`grid shrink-0 place-items-center overflow-hidden rounded-full bg-amber-100 font-extrabold text-amber-900 ${className}`} aria-hidden="true">
      {image ? <img src={image} alt="" className="h-full w-full object-cover" /> : (user?.name?.trim()?.[0] || 'U').toUpperCase()}
    </span>
  );
}
