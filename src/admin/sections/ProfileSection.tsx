import { useEffect, useState } from 'react';
import { Lock, Save } from 'lucide-react';
import { GITHUB_PROFILE_URL } from '../../data/projects';
import {
  isSafeHttpUrl,
  savePrivateProfileAdmin,
  savePublicProfileAdmin,
} from '../../firebase/services';
import { PrivateProfileDoc, PublicProfileDoc, SocialLinkItem } from '../../firebase/types';

interface ProfileSectionProps {
  publicProfile: PublicProfileDoc | null;
  privateProfile: PrivateProfileDoc | null;
  onSaved: () => Promise<void>;
}

export function ProfileSection({ publicProfile, privateProfile, onSaved }: ProfileSectionProps) {
  const [name, setName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [bio, setBio] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [techText, setTechText] = useState('');
  const [githubProfileUrl, setGithubProfileUrl] = useState(GITHUB_PROFILE_URL);
  const [resumeUrl, setResumeUrl] = useState('');
  const [socialLinks, setSocialLinks] = useState<SocialLinkItem[]>([]);

  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [internalNotes, setInternalNotes] = useState('');

  const [savingPub, setSavingPub] = useState(false);
  const [savingPriv, setSavingPriv] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (publicProfile) {
      setName(publicProfile.name || '');
      setAvatarUrl(publicProfile.avatarUrl || '');
      setBio(publicProfile.bio || '');
      setSkillsText((publicProfile.skills ?? []).join(', '));
      setTechText((publicProfile.technologies ?? []).join(', '));
      setGithubProfileUrl(publicProfile.githubProfileUrl || GITHUB_PROFILE_URL);
      setResumeUrl(publicProfile.resumeUrl || '');
      setSocialLinks(publicProfile.socialLinks ?? []);
    }
    if (privateProfile) {
      setContactEmail(privateProfile.contactEmail || '');
      setContactPhone(privateProfile.contactPhone || '');
      setInternalNotes(privateProfile.internalNotes || '');
    }
  }, [publicProfile, privateProfile]);

  const handleSavePublic = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    for (const [label, url] of [
      ['Avatar URL', avatarUrl],
      ['GitHub URL', githubProfileUrl],
      ['Resume URL', resumeUrl],
    ] as const) {
      if (url.trim() && !isSafeHttpUrl(url.trim())) {
        setMsg({ kind: 'err', text: `${label} must start with http:// or https://.` });
        return;
      }
    }

    setSavingPub(true);
    try {
      await savePublicProfileAdmin({
        name: name.trim(),
        avatarUrl: avatarUrl.trim(),
        bio: bio.trim(),
        skills: skillsText.split(',').map((s) => s.trim()).filter(Boolean),
        technologies: techText.split(',').map((s) => s.trim()).filter(Boolean),
        githubProfileUrl: githubProfileUrl.trim() || GITHUB_PROFILE_URL,
        resumeUrl: resumeUrl.trim(),
        socialLinks: socialLinks.filter((s) => s.label.trim() && isSafeHttpUrl(s.url.trim())),
      });
      setMsg({ kind: 'ok', text: 'Saved public About Me profile.' });
      await onSaved();
    } catch (err) {
      setMsg({ kind: 'err', text: err instanceof Error ? err.message : 'Save failed.' });
    } finally {
      setSavingPub(false);
    }
  };

  const handleSavePrivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setSavingPriv(true);
    try {
      await savePrivateProfileAdmin({
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim(),
        internalNotes: internalNotes.trim(),
      });
      setMsg({ kind: 'ok', text: 'Saved private admin-only profile fields.' });
      await onSaved();
    } catch (err) {
      setMsg({ kind: 'err', text: err instanceof Error ? err.message : 'Save failed.' });
    } finally {
      setSavingPriv(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6 text-xs">
      {msg && (
        <div
          className={`rounded-lg border px-4 py-2.5 ${
            msg.kind === 'ok'
              ? 'border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200'
              : 'border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300'
          }`}
        >
          {msg.text}
        </div>
      )}

      {/* Public About Me */}
      <form
        onSubmit={(e) => void handleSavePublic(e)}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
      >
        <div>
          <h2 className="text-sm font-semibold">Public About Me Profile</h2>
          <p className="mt-0.5 text-slate-500 dark:text-slate-400">
            Stored in <code className="font-mono">config/profile</code> and displayed inside the public About Me desktop app.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="font-medium">Display Name</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-medium">Avatar URL</span>
            <input
              type="url"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 font-mono"
            />
          </label>
        </div>

        <label className="block space-y-1">
          <span className="font-medium">Public Bio</span>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="font-medium">Skills (comma-separated)</span>
            <input
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-medium">Technologies (comma-separated)</span>
            <input
              type="text"
              value={techText}
              onChange={(e) => setTechText(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="font-medium">GitHub Profile URL</span>
            <input
              type="url"
              value={githubProfileUrl}
              onChange={(e) => setGithubProfileUrl(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 font-mono"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-medium">Resume URL (optional)</span>
            <input
              type="url"
              value={resumeUrl}
              onChange={(e) => setResumeUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 font-mono"
            />
          </label>
        </div>

        <div className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-3">
          <div className="flex items-center justify-between">
            <span className="font-semibold">Social Links</span>
            <button
              type="button"
              disabled={socialLinks.length >= 12}
              onClick={() => setSocialLinks((prev) => [...prev, { label: '', url: '' }])}
              className="text-blue-600 dark:text-blue-400 hover:underline disabled:opacity-40"
            >
              + Add link
            </button>
          </div>
          {socialLinks.map((link, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Label"
                value={link.label}
                onChange={(e) =>
                  setSocialLinks((prev) =>
                    prev.map((x, idx) => (idx === i ? { ...x, label: e.target.value } : x)),
                  )
                }
                className="w-36 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1"
              />
              <input
                type="url"
                placeholder="https://..."
                value={link.url}
                onChange={(e) =>
                  setSocialLinks((prev) =>
                    prev.map((x, idx) => (idx === i ? { ...x, url: e.target.value } : x)),
                  )
                }
                className="flex-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 font-mono"
              />
              <button
                type="button"
                onClick={() => setSocialLinks((prev) => prev.filter((_, idx) => idx !== i))}
                className="text-red-600 hover:underline"
              >
                Remove
              </button>
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingPub}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{savingPub ? 'Saving...' : 'Save Public Profile'}</span>
          </button>
        </div>
      </form>

      {/* Private Admin Fields (PII Isolated) */}
      <form
        onSubmit={(e) => void handleSavePrivate(e)}
        className="rounded-xl border border-amber-200 dark:border-amber-900 bg-white dark:bg-slate-900 p-5 space-y-4"
      >
        <div className="flex items-start gap-2.5">
          <Lock className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-sm font-semibold">Private Admin-Only Profile Fields</h2>
            <p className="mt-0.5 text-slate-500 dark:text-slate-400">
              Isolated inside <code className="font-mono">config_private/profile</code>. Never exposed to public visitors or the public desktop.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="font-medium">Private Contact Email</span>
            <input
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-medium">Private Phone</span>
            <input
              type="text"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
            />
          </label>
        </div>

        <label className="block space-y-1">
          <span className="font-medium">Internal Notes</span>
          <textarea
            rows={3}
            value={internalNotes}
            onChange={(e) => setInternalNotes(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
          />
        </label>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingPriv}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-4 py-2 font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{savingPriv ? 'Saving...' : 'Save Private Fields'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
