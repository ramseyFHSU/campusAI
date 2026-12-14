import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Grid2X2, Lightbulb, MessageSquarePlus, ShieldCheck, Users } from 'lucide-react';
import api from '../api/axios';
import useApi from '../hooks/useApi';
import usePageTitle from '../hooks/usePageTitle';
import { useAuth } from '../context/AuthContext';
import ToolCard from '../components/tools/ToolCard';
import StoryCard from '../components/stories/StoryCard';
import PageHero from '../components/common/PageHero';
import Alert from '../components/common/Alert';
import Loader from '../components/common/Loader';

const highlights = [
  [ShieldCheck, 'Reviewed before listing', 'Every tool is checked by an admin before it appears in the directory.'],
  [Users, 'Written by the campus', 'Students, faculty and staff share what worked for them.'],
  [Lightbulb, 'Built for real coursework', 'Find tools for studying, teaching, research and campus operations.'],
];

function Stat({ Icon, value, label }) {
  return (
    <div className="flex items-center gap-4">
      <div className="gold-icon h-14 w-14">
        <Icon size={24} aria-hidden="true" />
      </div>
      <div>
        <p className="text-2xl font-extrabold leading-tight">{value}</p>
        <p className="text-sm text-slate-700">{label}</p>
      </div>
    </div>
  );
}

export default function Home() {
  usePageTitle('');
  const { user } = useAuth();
  const tools = useApi(() => api.get('/tools', { params: { limit: 3 } }), []);
  const stories = useApi(() => api.get('/stories', { params: { limit: 1 } }), []);

  const toolItems = tools.data?.items || [];
  const storyItems = stories.data?.items || [];

  return (
    <>
      <PageHero
        badge="AI for every campus"
        title={
          <>
            Discover AI Tools for Learning, Teaching, and <span className="accent">Innovation</span>
          </>
        }
        intro="CampusAI Hub brings together reviewed AI tools and real campus stories, so you can see what helps before you try it."
        image="/images/hero-home.webp"
        imageSize={[1400, 793]}
        priority
      >
        <Link to="/tools" className="btn-primary">
          Explore tools <ArrowRight size={18} aria-hidden="true" />
        </Link>
        {user ? (
          <Link to="/contribute" className="btn-outline">
            <MessageSquarePlus size={18} aria-hidden="true" /> Contribute
          </Link>
        ) : (
          <Link to="/signup" className="btn-outline">
            <Users size={18} aria-hidden="true" /> Join the community
          </Link>
        )}
      </PageHero>

      <section className="page-wrap" aria-labelledby="why-heading">
        <div className="soft-card grid gap-6 p-6 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
          <div className="flex gap-5">
            <div className="gold-icon h-14 w-14">
              <BookOpen size={24} aria-hidden="true" />
            </div>
            <div>
              <h2 id="why-heading" className="card-title text-xl">
                Responsible AI, chosen by your campus
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-700">Find, evaluate and share AI tools that support teaching, learning and research.</p>
            </div>
          </div>
          {highlights.map(([Icon, title, text]) => (
            <div key={title} className="border-slate-200 lg:border-l lg:pl-6">
              <Icon className="text-amber-700" size={24} aria-hidden="true" />
              <h3 className="mt-2 font-bold">{title}</h3>
              <p className="mt-1 text-sm leading-6 text-slate-700">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="page-wrap grid gap-10 py-10 xl:grid-cols-[2fr_1fr]">
        <section aria-labelledby="featured-tools">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <h2 id="featured-tools" className="section-title">
              Featured AI tools
            </h2>
            <Link to="/tools" className="link inline-flex items-center gap-1">
              View all tools <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          {tools.loading ? (
            <Loader label="Loading tools" />
          ) : tools.error ? (
            <Alert type="error">{tools.error}</Alert>
          ) : toolItems.length ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {toolItems.map((tool) => (
                <ToolCard key={tool._id} tool={tool} />
              ))}
            </div>
          ) : (
            <p className="card p-6 text-slate-700">No tools have been approved yet. Check back soon.</p>
          )}
        </section>

        <section aria-labelledby="featured-story">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <h2 id="featured-story" className="section-title">
              Latest story
            </h2>
            <Link to="/stories" className="link inline-flex items-center gap-1">
              View all stories <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          {stories.loading ? (
            <Loader label="Loading stories" />
          ) : stories.error ? (
            <Alert type="error">{stories.error}</Alert>
          ) : storyItems.length ? (
            <div>
              <StoryCard story={storyItems[0]} />
            </div>
          ) : (
            <p className="card p-6 text-slate-700">No stories have been shared yet. Yours could be the first.</p>
          )}
        </section>
      </div>

      <section className="page-wrap pb-4" aria-label="CampusAI Hub in numbers">
        <div className="soft-card grid gap-6 p-6 sm:grid-cols-2 lg:grid-cols-4">
          <Stat Icon={Grid2X2} value={tools.data ? tools.data.total : '–'} label="Reviewed AI tools" />
          <Stat Icon={BookOpen} value={stories.data ? stories.data.total : '–'} label="Campus stories shared" />
          <Stat Icon={ShieldCheck} value="Reviewed" label="Every listed tool is admin-approved" />
          <Stat Icon={Users} value="Open" label="To students, faculty and staff" />
        </div>
      </section>
    </>
  );
}
