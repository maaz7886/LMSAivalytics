'use client';

import React, { useState } from 'react';
import { User } from '@/types';
import { useAuth } from '@/context/AuthContext';
import { X, User as UserIcon, Briefcase, Phone, MapPin } from 'lucide-react';

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  onSaveSuccess: (msg: string) => void;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  isOpen,
  onClose,
  user,
  onSaveSuccess,
}) => {
  const { updateUser } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [headline, setHeadline] = useState(user?.headline || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [location, setLocation] = useState(user?.location || '');
  const [bio, setBio] = useState(user?.bio || '');

  React.useEffect(() => {
    if (user && isOpen) {
      setName(user.name || '');
      setHeadline(user.headline || '');
      setPhone(user.phone || '');
      setLocation(user.location || '');
      setBio(user.bio || '');
    }
  }, [user, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    updateUser({
      name: name.trim(),
      headline: headline.trim(),
      phone: phone.trim(),
      location: location.trim(),
      bio: bio.trim(),
    });

    onSaveSuccess('Profile information updated.');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-brand-dark/55 flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-surface rounded-[var(--radius-card)] max-w-lg w-full p-6 shadow-lg border border-rule-2 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-rule">
          <div className="flex items-center gap-2.5">
            <UserIcon className="w-5 h-5 text-brand-mint-text shrink-0" />
            <div>
              <h3 className="text-base font-semibold text-ink">Edit profile details</h3>
              <p className="text-xs text-muted">Update your student or faculty record</p>
            </div>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="p-1.5 rounded-[8px] text-muted hover:text-ink hover:bg-paper-3 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="profile-name" className="block text-xs font-medium text-ink-2 mb-1">
              Full legal name
            </label>
            <div className="relative">
              <UserIcon className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="profile-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Morgan"
                className="w-full h-9 text-xs pl-9 pr-3 rounded-[var(--radius-control)] border border-rule-2 bg-surface text-ink field-input"
              />
            </div>
          </div>

          <div>
            <label htmlFor="profile-headline" className="block text-xs font-medium text-ink-2 mb-1">
              Headline or role title
            </label>
            <div className="relative">
              <Briefcase className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="profile-headline"
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="AI-Native Project Manager"
                className="w-full h-9 text-xs pl-9 pr-3 rounded-[var(--radius-control)] border border-rule-2 bg-surface text-ink field-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="profile-phone" className="block text-xs font-medium text-ink-2 mb-1">
                Phone number
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="profile-phone"
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 (555) 000-0000"
                  className="w-full h-9 text-xs pl-9 pr-3 rounded-[var(--radius-control)] border border-rule-2 bg-surface text-ink field-input"
                />
              </div>
            </div>

            <div>
              <label htmlFor="profile-location" className="block text-xs font-medium text-ink-2 mb-1">
                Location &amp; timezone
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="profile-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="San Francisco, CA (PST)"
                  className="w-full h-9 text-xs pl-9 pr-3 rounded-[var(--radius-control)] border border-rule-2 bg-surface text-ink field-input"
                />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="profile-bio" className="block text-xs font-medium text-ink-2 mb-1">
              Bio &amp; summary
            </label>
            <textarea
              id="profile-bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Brief professional summary, academic goals, or research focus…"
              className="w-full text-xs p-3 rounded-[var(--radius-control)] border border-rule-2 bg-surface text-ink field-input"
            />
          </div>

          <div className="pt-2 flex items-center gap-3">
            <button
              type="submit"
              className="flex-1 h-9 bg-brand-mint hover:bg-brand-mint-hover text-brand-dark font-semibold rounded-[var(--radius-control)] text-xs transition-colors cursor-pointer"
            >
              Save changes
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 border border-rule-2 text-ink-2 rounded-[var(--radius-control)] text-xs hover:bg-paper-3 font-medium transition-colors cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
