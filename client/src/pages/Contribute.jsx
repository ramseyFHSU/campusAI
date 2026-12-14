import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Lightbulb, MessageSquare, ShieldCheck } from 'lucide-react';
import api from '../api/axios';
import usePageTitle from '../hooks/usePageTitle';
import { AUDIENCES, CATEGORIES } from '../constants';
import { apiError } from '../utils/errors';
import { titleCase } from '../utils/format';
import Alert from '../components/common/Alert';
import FileField from '../components/common/FileField';

const Required = () => (
  <span className="required-mark" aria-hidden="true">
    *
  </span>
);

const EMPTY_TOOL = { name: '', category: '', description: '', purpose: '', capabilities: '', url: '', mainUsers: [], tags: '' };
const EMPTY_STORY = { title: '', content: '', relatedTool: '' };

function ToolForm({ onError }) {
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY_TOOL);
  const [logo, setLogo] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  const toggleAudience = (value) =>
    setForm((current) => ({
      ...current,
      mainUsers: current.mainUsers.includes(value) ? current.mainUsers.filter((item) => item !== value) : [...current.mainUsers, value],
    }));

  async function submit(event) {
    event.preventDefault();
    onError('');
    if (!form.mainUsers.length) {
      onError('Choose at least one group of main users.');
      return;
    }
    setSubmitting(true);
    try {
      const data = new FormData();
      Object.entries(form).forEach(([key, value]) => data.append(key, Array.isArray(value) ? JSON.stringify(value) : value.trim()));
      if (logo) data.append('logo', logo);
      await api.post('/tools', data);
      navigate('/my-contributions', { state: { flash: `“${form.name.trim()}” was submitted and is waiting for admin review.` } });
    } catch (error) {
      onError(apiError(error, 'We could not submit the tool. Please check the form and try again.'));
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <label htmlFor="tool-name" className="label">
            Tool name <Required />
          </label>
          <input id="tool-name" className="input" required minLength={2} maxLength={100} placeholder="e.g. ScholarAssist" value={form.name} onChange={set('name')} />
        </div>
        <div>
          <label htmlFor="tool-category" className="label">
            Category <Required />
          </label>
          <select id="tool-category" required className="input" value={form.category} onChange={set('category')}>
            <option value="">Select a category</option>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {titleCase(category)}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <label htmlFor="tool-url" className="label">
            Link to the tool <Required />
          </label>
          <input id="tool-url" className="input" required type="url" pattern="https?://.+" maxLength={500} placeholder="https://example.com" value={form.url} onChange={set('url')} aria-describedby="tool-url-hint" />
          <span id="tool-url-hint" className="field-hint">
            Include https:// at the start.
          </span>
        </div>
        <div>
          <label htmlFor="tool-description" className="label">
            Description <Required />
          </label>
          <textarea id="tool-description" className="input" required minLength={10} maxLength={1000} placeholder="Briefly describe what this tool does." value={form.description} onChange={set('description')} />
        </div>
        <div>
          <label htmlFor="tool-purpose" className="label">
            Purpose <Required />
          </label>
          <textarea id="tool-purpose" className="input" required minLength={10} maxLength={1000} placeholder="What problem does it solve on campus?" value={form.purpose} onChange={set('purpose')} />
        </div>
        <div>
          <label htmlFor="tool-capabilities" className="label">
            Capabilities <Required />
          </label>
          <input id="tool-capabilities" className="input" required placeholder="Summaries, Flashcards, Quizzes" value={form.capabilities} onChange={set('capabilities')} aria-describedby="tool-capabilities-hint" />
          <span id="tool-capabilities-hint" className="field-hint">
            Separate key features with commas.
          </span>
        </div>
        <div>
          <label htmlFor="tool-tags" className="label">
            Tags
          </label>
          <input id="tool-tags" className="input" placeholder="writing, research, students" value={form.tags} onChange={set('tags')} aria-describedby="tool-tags-hint" />
          <span id="tool-tags-hint" className="field-hint">
            Optional. Separate with commas.
          </span>
        </div>
      </div>

      <fieldset>
        <legend className="label">
          Main users <Required />
        </legend>
        <div className="flex flex-wrap gap-2">
          {AUDIENCES.map(({ value, label }) => {
            const checked = form.mainUsers.includes(value);
            return (
              <label
                key={value}
                className={`flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-bold transition focus-within:ring-4 focus-within:ring-amber-200 ${
                  checked ? 'border-ink bg-ink text-white' : 'border-slate-400 bg-white text-slate-800 hover:border-ink'
                }`}
              >
                <input type="checkbox" className="sr-only" checked={checked} onChange={() => toggleAudience(value)} />
                {checked && <CheckCircle2 size={16} aria-hidden="true" />}
                {label}
              </label>
            );
          })}
        </div>
        <span className="field-hint">Choose everyone who would benefit.</span>
      </fieldset>

      <FileField label="Logo (optional)" file={logo} onChange={setLogo} hint="A square JPG, PNG, GIF or WebP, up to 5 MB." />

      <Alert type="info">
        <span className="font-bold">Tools are reviewed before they go live.</span> An admin checks each submission. You can follow its status on your dashboard.
      </Alert>

      <div className="flex flex-wrap justify-end gap-3">
        <Link to="/my-contributions" className="btn-outline">
          Cancel
        </Link>
        <button type="submit" disabled={submitting} className="btn-primary">
          {submitting ? 'Submitting…' : 'Submit for review'} <ArrowRight size={18} aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}

function StoryForm({ onError }) {
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY_STORY);
  const [media, setMedia] = useState(null);
  const [tools, setTools] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  // Approved tools the story can be linked to. The field is optional, so a failure here is not an error.
  useEffect(() => {
    api
      .get('/tools', { params: { limit: 50 } })
      .then((response) => setTools(response.data.items || []))
      .catch(() => setTools([]));
  }, []);

  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    onError('');
    setSubmitting(true);
    try {
      const data = new FormData();
      data.append('title', form.title.trim());
      data.append('content', form.content.trim());
      if (form.relatedTool) data.append('relatedTool', form.relatedTool);
      if (media) data.append('media', media);
      const response = await api.post('/stories', data);
      navigate(`/stories/${response.data._id}`, { state: { flash: 'Your story is published.' } });
    } catch (error) {
      onError(apiError(error, 'We could not publish your story. Please check the form and try again.'));
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <label htmlFor="story-title" className="label">
          Story title <Required />
        </label>
        <input id="story-title" className="input" required minLength={3} maxLength={150} value={form.title} onChange={set('title')} />
      </div>
      <div>
        <label htmlFor="story-content" className="label">
          Your story <Required />
        </label>
        <textarea
          id="story-content"
          className="input min-h-[200px]"
          required
          minLength={20}
          maxLength={10000}
          placeholder="What did you use AI for, what worked, and what would you tell someone trying it?"
          value={form.content}
          onChange={set('content')}
          aria-describedby="story-content-hint"
        />
        <span id="story-content-hint" className="field-hint">
          At least 20 characters. {form.content.length.toLocaleString()} / 10,000
        </span>
      </div>
      {tools.length > 0 && (
        <div>
          <label htmlFor="story-tool" className="label">
            Related tool (optional)
          </label>
          <select id="story-tool" className="input" value={form.relatedTool} onChange={set('relatedTool')}>
            <option value="">No specific tool</option>
            {tools.map((tool) => (
              <option key={tool._id} value={tool._id}>
                {tool.name}
              </option>
            ))}
          </select>
        </div>
      )}
      <FileField label="Image or video (optional)" file={media} onChange={setMedia} allowVideo />

      <Alert type="info">
        <span className="font-bold">Stories are published straight away.</span> Admins can remove stories or comments that break community guidelines, so please keep it respectful and leave out personal details about others.
      </Alert>

      <div className="flex flex-wrap justify-end gap-3">
        <Link to="/stories" className="btn-outline">
          Cancel
        </Link>
        <button type="submit" disabled={submitting} className="btn-primary">
          {submitting ? 'Publishing…' : 'Publish story'} <ArrowRight size={18} aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}

const MODES = [
  { id: 'tool', label: 'Submit an AI tool', Icon: Lightbulb, blurb: 'Add a tool that could help the campus community.' },
  { id: 'story', label: 'Share your story', Icon: MessageSquare, blurb: 'Tell others how AI helped your learning or teaching.' },
];

const TIPS = [
  ['Be clear and specific', 'Accurate details help others know who the tool is for.'],
  ['Explain the value', 'Say how it helps students, educators or staff.'],
  ['Use relevant tags', 'Tags make your submission easier to find.'],
  ['Keep it appropriate', 'No advertising, and nothing that conflicts with academic integrity.'],
];

const STEPS = [
  ['Submit', 'You send us the tool details.'],
  ['Review', 'An admin checks quality and relevance.'],
  ['Decision', 'It is approved and listed, or returned with notes.'],
];

export default function Contribute({ initialMode = 'tool' }) {
  const [mode, setMode] = useState(initialMode);
  const [error, setError] = useState('');
  usePageTitle(mode === 'tool' ? 'Submit an AI tool' : 'Share your story');

  useEffect(() => setMode(initialMode), [initialMode]);

  const current = MODES.find((item) => item.id === mode);

  return (
    <>
      <section className="page-wrap py-8 md:py-10">
        <h1 className="page-title">
          Contribute to Campus <span className="accent">AI</span>
        </h1>
        <p className="lead mt-3 max-w-3xl">Submit AI tools and share real campus experiences. Your contribution helps others decide what is worth trying.</p>
      </section>

      <section className="page-wrap grid gap-6 pb-8 lg:grid-cols-[1fr_340px]">
        <div className="soft-card overflow-hidden">
          <div className="grid grid-cols-2 border-b border-slate-200" role="group" aria-label="What would you like to contribute?">
            {MODES.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                aria-pressed={mode === id}
                onClick={() => {
                  setMode(id);
                  setError('');
                }}
                className={`flex min-h-[56px] items-center justify-center gap-2 border-b-4 px-3 py-3 text-sm font-bold sm:text-base ${
                  mode === id ? 'border-gold bg-amber-50 text-ink' : 'border-transparent text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Icon size={18} aria-hidden="true" /> {label}
              </button>
            ))}
          </div>

          <div className="p-5 sm:p-7">
            <div className="mb-6 flex items-center gap-4">
              <div className="gold-icon h-12 w-12">
                <current.Icon size={22} aria-hidden="true" />
              </div>
              <div>
                <h2 className="section-title">{current.label}</h2>
                <p className="text-slate-600">{current.blurb}</p>
              </div>
            </div>

            {error && (
              <Alert type="error" className="mb-5">
                {error}
              </Alert>
            )}

            <p className="mb-4 text-sm text-slate-600">
              Fields marked <span className="font-bold text-red-700">*</span> are required.
            </p>

            {mode === 'tool' ? <ToolForm onError={setError} /> : <StoryForm onError={setError} />}
          </div>
        </div>

        <aside className="soft-card h-fit p-6" aria-label="Guidance">
          <h2 className="flex items-center gap-3 text-xl font-bold">
            <Lightbulb className="text-amber-700" aria-hidden="true" />
            Tips
          </h2>
          <ul className="mt-5 space-y-4">
            {TIPS.map(([title, text]) => (
              <li key={title}>
                <p className="font-bold">{title}</p>
                <p className="text-sm leading-6 text-slate-600">{text}</p>
              </li>
            ))}
          </ul>

          <div className="my-6 border-t border-slate-200" />

          <h2 className="flex items-center gap-3 text-xl font-bold">
            <ShieldCheck className="text-amber-700" aria-hidden="true" />
            How tool review works
          </h2>
          <ol className="mt-4 space-y-4">
            {STEPS.map(([title, text], index) => (
              <li className="flex gap-4" key={title}>
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gold font-extrabold text-ink" aria-hidden="true">
                  {index + 1}
                </span>
                <p>
                  <span className="font-bold">{title}</span>
                  <br />
                  <span className="text-sm text-slate-600">{text}</span>
                </p>
              </li>
            ))}
          </ol>
        </aside>
      </section>
    </>
  );
}
