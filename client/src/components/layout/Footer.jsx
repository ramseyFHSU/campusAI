import { Link } from 'react-router-dom';
import { Globe2, Mail, MapPin } from 'lucide-react';
import { BrandLogo } from '../brand/Brand';
import { CONTACT_EMAIL } from '../../constants';

const groups = [
  {
    title: 'Explore',
    links: [
      ['Home', '/'],
      ['About', '/about'],
      ['AI Tools', '/tools'],
      ['Stories', '/stories'],
      ['Contact', '/contact'],
    ],
  },
  {
    title: 'Get involved',
    links: [
      ['Create an account', '/signup'],
      ['Submit a tool', '/contribute'],
      ['Share your story', '/stories/new'],
      ['Ask a question', '/contact'],
    ],
  },
];

export default function Footer() {
  return (
    <footer className="mt-10 border-t border-slate-200 bg-white">
      <div className="page-wrap grid gap-10 py-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1.4fr]">
        <div>
          <Link to="/" aria-label="Campus AI home" className="inline-block rounded-lg">
            <BrandLogo />
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-6 text-slate-600">
            A university AI toolkit: reviewed tools, real campus stories, and a community learning to use AI responsibly.
          </p>
        </div>

        {groups.map((group) => (
          <nav key={group.title} aria-label={group.title}>
            <h2 className="font-bold">{group.title}</h2>
            <ul className="mt-4 space-y-1 text-sm text-slate-700">
              {group.links.map(([label, to]) => (
                <li key={label}>
                  <Link to={to} className="inline-block py-1.5 hover:text-amber-800 hover:underline">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}

        <div>
          <h2 className="font-bold">Contact</h2>
          <ul className="mt-4 space-y-3 text-sm text-slate-700">
            <li>
              <a className="flex gap-3 py-1 hover:text-amber-800 hover:underline" href={`mailto:${CONTACT_EMAIL}`}>
                <Mail size={18} className="shrink-0" aria-hidden="true" />
                {CONTACT_EMAIL}
              </a>
            </li>
            <li>
              <a className="flex gap-3 py-1 hover:text-amber-800 hover:underline" href="https://www.fhsu.edu" target="_blank" rel="noopener noreferrer">
                <Globe2 size={18} className="shrink-0" aria-hidden="true" />
                <span>
                  fhsu.edu <span className="sr-only">(opens in a new tab)</span>
                </span>
              </a>
            </li>
            <li className="flex gap-3">
              <MapPin size={18} className="shrink-0" aria-hidden="true" />
              <address className="not-italic">
                Fort Hays State University
                <br />
                600 Park St, Hays, KS 67601
              </address>
            </li>
          </ul>
        </div>
      </div>
      <div className="bg-ink py-3 text-center text-sm text-white">© {new Date().getFullYear()} FHSU CampusAI. All rights reserved.</div>
    </footer>
  );
}
