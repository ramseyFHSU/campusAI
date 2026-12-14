import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle2, Clock3, Eye, Globe2, Rocket, Shield, Sparkles, Target, Users } from 'lucide-react';
import usePageTitle from '../hooks/usePageTitle';
import PageHero from '../components/common/PageHero';

const purpose = [
  'Discover and curate the best AI tools for education.',
  'Empower students and educators with knowledge and resources.',
  'Foster a community of forward-thinkers driving innovation.',
  'Promote responsible AI use in academic and campus life.',
];

const matter = [
  [BookOpen, 'Enhances Learning', 'AI personalizes learning experiences and adapts to individual needs.'],
  [Clock3, 'Saves Time', 'Automate repetitive tasks so students and educators can focus on what matters.'],
  [Rocket, 'Drives Innovation', 'AI empowers creative problem-solving and real-world application.'],
  [Users, 'Prepares for Future', 'Build in-demand skills and confidence for an AI-powered world.'],
];

const values = [
  [Shield, 'Trust', 'We prioritize privacy, transparency, and ethical AI practices to build lasting trust.'],
  [Globe2, 'Accessibility', 'We strive to make AI tools and knowledge accessible to everyone, everywhere.'],
  [Sparkles, 'Innovation', 'We embrace curiosity and creativity to drive meaningful progress in education.'],
  [Users, 'Community', 'We believe in the power of collaboration and shared success.'],
];

// `done` marks milestones that have already happened.
const journey = [
  { year: '2026', title: 'Launch', text: 'Founded CampusAI to curate tools and experiences.', done: true },
  { year: '2027', title: 'Grow Community', text: 'Expand our community of students, educators, and institutions.' },
  { year: '2028', title: 'AI Literacy Initiative', text: 'Launch programs and resources to build AI literacy.' },
  { year: '2028+', title: 'Global Impact', text: 'Partner globally to advance responsible AI adoption.' },
];

export default function About() {
  usePageTitle('About');
  return (
    <>
      <PageHero
        badge="AI for every campus"
        title={
          <>
            About <span className="accent">CampusAI</span>
          </>
        }
        intro="CampusAI is a trusted platform that connects students, educators, and institutions with the best AI tools, real campus stories, and a community committed to shaping the future of education."
        image="/images/hero-about.webp"
        imageSize={[1400, 509]}
        priority
      >
        <Link to="/tools" className="btn-primary">
          Explore AI tools
        </Link>
        <Link to="/signup" className="btn-outline">
          Join the community
        </Link>
      </PageHero>

      <section className="page-wrap" aria-labelledby="purpose-heading">
        <div className="soft-card grid gap-8 p-6 lg:grid-cols-[.9fr_1.1fr]">
          <div className="flex flex-col justify-center">
            <h2 id="purpose-heading" className="section-title">
              Our Purpose
            </h2>
            <div className="mt-2 h-1 w-8 rounded bg-gold" aria-hidden="true" />
            <p className="mt-5 leading-7 text-slate-700">We believe AI can unlock human potential and transform how we learn, teach, and solve problems. CampusAI exists to:</p>
            <ul className="mt-4 space-y-3 text-slate-800">
              {purpose.map((item) => (
                <li key={item} className="flex items-start gap-3 leading-7">
                  <CheckCircle2 className="mt-1 shrink-0 text-amber-700" size={18} aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <ul className="grid gap-4 sm:grid-cols-2">
            {matter.map(([Icon, title, description]) => (
              <li key={title} className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="soft-icon h-12 w-12 !rounded-2xl">
                  <Icon size={22} aria-hidden="true" />
                </div>
                <div>
                  <h3 className="card-title">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-700">{description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="page-wrap grid gap-8 py-8 lg:grid-cols-[.9fr_1.1fr]">
        <section className="soft-card grid gap-8 p-6 md:grid-cols-2" aria-label="Mission and vision">
          <div className="border-slate-200 md:border-r md:pr-6">
            <div className="soft-icon h-14 w-14">
              <Target size={24} aria-hidden="true" />
            </div>
            <h2 className="card-title mt-4 text-xl">Our Mission</h2>
            <p className="mt-3 leading-7 text-slate-700">
              To empower campuses worldwide by curating, educating, and connecting communities through AI tools that inspire learning, teaching, and innovation.
            </p>
          </div>
          <div>
            <div className="soft-icon h-14 w-14">
              <Eye size={24} aria-hidden="true" />
            </div>
            <h2 className="card-title mt-4 text-xl">Our Vision</h2>
            <p className="mt-3 leading-7 text-slate-700">
              A world where every student and educator has access to the right AI tools, knowledge, and community to create a better, more inclusive future.
            </p>
          </div>
        </section>

        <section className="soft-card p-6 lg:p-8" aria-labelledby="journey-heading">
          <h2 id="journey-heading" className="section-title text-center">
            Our Journey &amp; Future Vision
          </h2>
          <ol className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {journey.map(({ year, title, text, done }) => (
              <li key={year} className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm">
                <div
                  className={`mx-auto grid h-11 w-11 place-items-center rounded-full border-4 border-gold ${done ? 'bg-gold text-ink' : 'bg-white'}`}
                  aria-hidden="true"
                >
                  {done ? <CheckCircle2 size={20} strokeWidth={3} /> : <span className="h-3 w-3 rounded-full bg-gold" />}
                </div>
                <p className="mt-4 text-lg font-extrabold">
                  {year}
                  <span className="sr-only">{done ? ' (completed)' : ' (planned)'}</span>
                </p>
                <h3 className="mt-1 font-bold text-slate-800">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-700">{text}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section className="page-wrap pb-4" aria-labelledby="values-heading">
        <div className="soft-card p-6">
          <h2 id="values-heading" className="section-title text-center">
            Our Core Values
          </h2>
          <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {values.map(([Icon, title, description]) => (
              <li key={title} className="card h-full p-5 text-center">
                <div className="soft-icon mx-auto h-14 w-14">
                  <Icon size={24} aria-hidden="true" />
                </div>
                <h3 className="card-title mt-4 text-xl">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-700">{description}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
