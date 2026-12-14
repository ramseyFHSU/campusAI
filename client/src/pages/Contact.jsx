import { useState } from 'react';
import { Clock3, Mail, MapPin, Send } from 'lucide-react';
import api from '../api/axios';
import usePageTitle from '../hooks/usePageTitle';
import { CONTACT_EMAIL } from '../constants';
import { apiError } from '../utils/errors';
import Alert from '../components/common/Alert';
import PageHero from '../components/common/PageHero';

const EMPTY = { name: '', email: '', subject: '', message: '', website: '' };

const Required = () => (
  <span className="required-mark" aria-hidden="true">
    *
  </span>
);

export default function Contact() {
  usePageTitle('Contact');
  const [form, setForm] = useState(EMPTY);
  const [status, setStatus] = useState({ type: '', message: '' });
  const [sending, setSending] = useState(false);

  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    setStatus({ type: '', message: '' });
    setSending(true);
    try {
      await api.post('/contact', form);
      setForm(EMPTY);
      setStatus({ type: 'success', message: 'Thank you. Your message has been sent and the team will reply by email.' });
    } catch (error) {
      // The message stays in the form so nothing typed is lost.
      setStatus({ type: 'error', message: apiError(error, 'Your message could not be sent. Please try again.') });
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <PageHero
        badge="We're here to help"
        title="Contact Us"
        intro="Have a question, a suggestion or a partnership idea? Send us a message."
        image="/images/hero-contact.webp"
        imageSize={[1400, 788]}
        priority
      />

      <section className="page-wrap grid gap-8 pb-8 lg:grid-cols-[1.55fr_.9fr]">
        <form onSubmit={submit} className="soft-card p-6 md:p-7" aria-labelledby="contact-form-heading">
          <h2 id="contact-form-heading" className="section-title">
            Send us a message
          </h2>
          <p className="mt-2 text-slate-600">
            Fields marked <span className="font-bold text-red-700">*</span> are required.
          </p>

          {status.message && (
            <Alert type={status.type} className="mt-5" title={status.type === 'success' ? 'Message sent' : 'Message not sent'}>
              {status.message}
            </Alert>
          )}

          <div className="mt-6 grid gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="contact-name" className="label">
                Name <Required />
              </label>
              <input id="contact-name" className="input" required minLength={2} maxLength={80} autoComplete="name" value={form.name} onChange={set('name')} />
            </div>
            <div>
              <label htmlFor="contact-email" className="label">
                Email <Required />
              </label>
              <input id="contact-email" className="input" required type="email" maxLength={254} autoComplete="email" placeholder="you@university.edu" value={form.email} onChange={set('email')} />
            </div>
          </div>
          <div className="mt-5">
            <label htmlFor="contact-subject" className="label">
              Subject
            </label>
            <input id="contact-subject" className="input" maxLength={150} value={form.subject} onChange={set('subject')} />
          </div>
          <div className="mt-5">
            <label htmlFor="contact-message" className="label">
              Message <Required />
            </label>
            <textarea id="contact-message" className="input min-h-[150px]" required minLength={10} maxLength={5000} value={form.message} onChange={set('message')} aria-describedby="contact-message-hint" />
            <span id="contact-message-hint" className="field-hint">
              At least 10 characters. Your details are used only to reply to you.
            </span>
          </div>

          {/* Spam trap: hidden from people and assistive technology, filled in by bots. */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="contact-website">Leave this field empty</label>
            <input id="contact-website" tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} />
          </div>

          <button type="submit" className="btn-primary mt-6 w-full sm:w-auto sm:min-w-[220px]" disabled={sending}>
            <Send size={18} aria-hidden="true" />
            {sending ? 'Sending…' : 'Send message'}
          </button>
        </form>

        <aside className="soft-card h-fit p-6 md:p-7" aria-labelledby="contact-details-heading">
          <h2 id="contact-details-heading" className="section-title">
            Get in touch
          </h2>
          <ul className="mt-6 space-y-6">
            <li className="flex items-start gap-4">
              <div className="soft-icon h-12 w-12">
                <Mail size={20} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h3 className="font-bold">Email</h3>
                <a href={`mailto:${CONTACT_EMAIL}`} className="link break-all">
                  {CONTACT_EMAIL}
                </a>
              </div>
            </li>
            <li className="flex items-start gap-4">
              <div className="soft-icon h-12 w-12">
                <MapPin size={20} aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-bold">Visit</h3>
                <address className="not-italic leading-6 text-slate-700">
                  Fort Hays State University
                  <br />
                  600 Park St, Hays, KS 67601
                </address>
              </div>
            </li>
            <li className="flex items-start gap-4">
              <div className="soft-icon h-12 w-12">
                <Clock3 size={20} aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-bold">Response time</h3>
                <p className="leading-6 text-slate-700">We aim to reply within two business days, Monday to Friday.</p>
              </div>
            </li>
          </ul>
        </aside>
      </section>
    </>
  );
}
