'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { SupportTicket, TicketStatus, TicketCategory, TicketPriority, StudentFeedbackRating } from '@/types';
import { useAuth } from '@/context/AuthContext';
import { useSupportTickets } from '@/context/SupportTicketContext';
import {
  Ticket,
  Plus,
  Search,
  Clock,
  MessageCircle,
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  HelpCircle,
  Shield,
  ThumbsUp,
  ThumbsDown,
  User,
  Send,
  Sparkles,
  RefreshCw,
  AlertTriangle,
  XCircle,
  Check,
} from 'lucide-react';

export default function SupportPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const {
    tickets,
    myTickets,
    isLoading,
    openTicketsCount,
    underReviewCount,
    completedCount,
    myOpenTicketsCount,
    myUnderReviewCount,
    myCompletedCount,
    myTotalTicketsCount,
    createTicket,
    respondToTicket,
    submitStudentFeedback,
    refreshTickets,
  } = useSupportTickets();

  // Search & Filtering
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | TicketStatus>('All');

  // Modals & Selection
  const [showNewModal, setShowNewModal] = useState(false);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);

  // Automatically open ticket modal when routed via search bar (?action=new)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('action') === 'new' || params.get('new') === 'true') {
        setShowNewModal(true);
      }
    }
  }, []);

  // New ticket form state
  const [newSubject, setNewSubject] = useState('');
  const [newCourse, setNewCourse] = useState('AI-Native Project Management');
  const [newCategory, setNewCategory] = useState<TicketCategory>('Academic');
  const [newPriority, setNewPriority] = useState<TicketPriority>('Medium');
  const [newDescription, setNewDescription] = useState('');
  const [isSubmittingNew, setIsSubmittingNew] = useState(false);

  // Admin response form state
  const [adminStatusInput, setAdminStatusInput] = useState<TicketStatus>('Under Review');
  const [adminRemarksInput, setAdminRemarksInput] = useState('');
  const [isSubmittingAdmin, setIsSubmittingAdmin] = useState(false);

  // Student feedback form state
  const [feedbackRatingInput, setFeedbackRatingInput] = useState<StudentFeedbackRating | null>(null);
  const [feedbackNoteInput, setFeedbackNoteInput] = useState('');
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);

  // Success Feedback Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Base tickets: Students strictly see ONLY their own tickets. Admins see all tickets across cohorts.
  const baseTickets = useMemo(() => {
    if (isAdmin) return tickets;
    return myTickets;
  }, [isAdmin, tickets, myTickets]);

  const displayTotal = isAdmin ? tickets.length : myTotalTicketsCount;
  const displayOpen = isAdmin ? openTicketsCount : myOpenTicketsCount;
  const displayUnderReview = isAdmin ? underReviewCount : myUnderReviewCount;
  const displayCompleted = isAdmin ? completedCount : myCompletedCount;

  // Find currently selected ticket from base tickets array
  const selectedTicket = useMemo(() => {
    if (!selectedTicketId) return null;
    return baseTickets.find((t) => t.id === selectedTicketId || t.ticketCode === selectedTicketId) || null;
  }, [baseTickets, selectedTicketId]);

  // When a ticket is opened, prefill response input fields
  const handleOpenTicket = (ticket: SupportTicket) => {
    setSelectedTicketId(ticket.id);
    setAdminStatusInput(ticket.status === 'Open' ? 'Under Review' : ticket.status);
    setAdminRemarksInput(ticket.adminRemarks || '');
    setFeedbackRatingInput(ticket.studentFeedback || null);
    setFeedbackNoteInput(ticket.studentFeedbackNote || '');
  };

  // Student: Create Ticket
  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubject.trim() || !newDescription.trim()) return;

    try {
      setIsSubmittingNew(true);
      const created = await createTicket({
        subject: newSubject.trim(),
        description: newDescription.trim(),
        course: newCourse,
        category: newCategory,
        priority: newPriority,
        studentName: user?.name || 'Student',
        studentEmail: user?.email || '',
      });

      setShowNewModal(false);
      setNewSubject('');
      setNewDescription('');
      showToast(`Support Ticket ${created.ticketCode || created.ticketId} created successfully!`);
    } catch (err) {
      console.error('Error creating ticket:', err);
    } finally {
      setIsSubmittingNew(false);
    }
  };

  // Admin: Respond to Ticket
  const handleAdminResponseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !adminRemarksInput.trim()) return;

    try {
      setIsSubmittingAdmin(true);
      await respondToTicket({
        ticketId: selectedTicket.id,
        status: adminStatusInput,
        remarks: adminRemarksInput.trim(),
        responderName: user?.name || 'Academic Support Faculty',
      });
      showToast(`Status updated to "${adminStatusInput}" and remarks sent to student!`);
    } catch (err) {
      console.error('Error responding to ticket:', err);
    } finally {
      setIsSubmittingAdmin(false);
    }
  };

  // Student: Submit Satisfaction Feedback
  const handleStudentFeedbackSubmit = async (rating: StudentFeedbackRating) => {
    if (!selectedTicket) return;

    try {
      setIsSubmittingFeedback(true);
      setFeedbackRatingInput(rating);
      await submitStudentFeedback({
        ticketId: selectedTicket.id,
        feedback: rating,
        feedbackNote: feedbackNoteInput.trim() || undefined,
      });
      showToast(`Feedback "${rating}" recorded. Thank you!`);
    } catch (err) {
      console.error('Error submitting satisfaction feedback:', err);
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  // Filtered Tickets
  const filteredTickets = useMemo(() => {
    return baseTickets.filter((tkt) => {
      // Keyword search
      const query = search.toLowerCase();
      const matchesSearch =
        !query ||
        tkt.subject.toLowerCase().includes(query) ||
        tkt.ticketId.toLowerCase().includes(query) ||
        (tkt.ticketCode && tkt.ticketCode.toLowerCase().includes(query)) ||
        tkt.course.toLowerCase().includes(query) ||
        (tkt.studentName && tkt.studentName.toLowerCase().includes(query)) ||
        tkt.description.toLowerCase().includes(query);

      // Status filter
      const matchesStatus =
        statusFilter === 'All'
          ? true
          : statusFilter === 'Completed'
          ? tkt.status === 'Completed' || tkt.status === 'Resolved'
          : statusFilter === 'Under Review'
          ? tkt.status === 'Under Review' || tkt.status === 'In Progress'
          : tkt.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [baseTickets, search, statusFilter]);

  return (
    <AppShell>
      <div className="space-y-6 max-w-7xl mx-auto pb-12">
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 bg-brand-dark text-brand-dark-ink px-4 py-3 rounded-[var(--radius-control)] shadow-lg border border-brand-mint/30 flex items-center gap-3">
            <CheckCircle2 className="w-4 h-4 text-brand-mint shrink-0" />
            <span className="text-xs font-medium">{toastMessage}</span>
          </div>
        )}

        <div className="pb-4 border-b border-rule flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  isAdmin
                    ? 'bg-brand-dark text-brand-mint'
                    : 'bg-brand-mint-light text-brand-mint-text'
                }`}
              >
                {isAdmin ? <Shield className="w-3.5 h-3.5" /> : <Ticket className="w-3.5 h-3.5" />}
                {isAdmin ? 'Faculty helpdesk' : 'Learner support'}
              </span>
              <span className="text-xs text-muted">Live sync</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
              {isAdmin ? 'Faculty Resolution Center' : 'Support & Help Desk'}
            </h1>
            <p className="text-xs sm:text-sm text-muted max-w-2xl leading-relaxed">
              {isAdmin
                ? 'Review learner queries, update investigation status, provide faculty guidance, and track satisfaction ratings.'
                : 'Submit academic queries, resolve access issues, or report technical problems with faculty tracking.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => refreshTickets()}
              title="Refresh tickets"
              aria-label="Refresh tickets"
              className="h-9 px-3 rounded-[var(--radius-control)] border border-rule-2 hover:bg-paper-3 text-ink-2 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'motion-safe:animate-spin text-brand-mint-text' : ''}`} />
            </button>

            <button
              type="button"
              id="create-new-ticket-btn"
              onClick={() => setShowNewModal(true)}
              className="inline-flex items-center gap-2 h-9 px-4 rounded-[var(--radius-control)] text-xs font-semibold bg-brand-dark text-brand-dark-ink hover:bg-brand-dark-soft transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4 text-brand-mint" />
              <span>Create ticket</span>
            </button>
          </div>
        </div>

        {/* Unified 4-Column KPI Strip */}
        <div className="bg-surface rounded-[var(--radius-card)] border border-rule grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-rule overflow-hidden">
          <div className="p-4 sm:p-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-ink-2">
                {isAdmin ? 'Total tickets' : 'My total tickets'}
              </p>
              <p className="text-2xl font-semibold text-ink mt-1 font-mono num">{displayTotal}</p>
            </div>
            <Ticket className="w-4 h-4 text-muted shrink-0" />
          </div>

          <div className="p-4 sm:p-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-warning">
                {isAdmin ? 'Open tickets' : 'My open tickets'}
              </p>
              <p className="text-2xl font-semibold text-ink mt-1 font-mono num">{displayOpen}</p>
            </div>
            <AlertCircle className="w-4 h-4 text-warning shrink-0" />
          </div>

          <div className="p-4 sm:p-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-info">Under review</p>
              <p className="text-2xl font-semibold text-ink mt-1 font-mono num">{displayUnderReview}</p>
            </div>
            <Clock className="w-4 h-4 text-info shrink-0" />
          </div>

          <div className="p-4 sm:p-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-brand-mint-text">
                {isAdmin ? 'Completed' : 'Resolved'}
              </p>
              <p className="text-2xl font-semibold text-ink mt-1 font-mono num">{displayCompleted}</p>
            </div>
            <CheckCircle2 className="w-4 h-4 text-brand-mint-text shrink-0" />
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-surface rounded-[var(--radius-card)] p-4 border border-rule flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              id="ticket-search-input"
              placeholder={isAdmin ? 'Search by ID, student, keyword, or course…' : 'Search your tickets…'}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-9 bg-paper text-xs sm:text-sm text-ink placeholder:text-muted rounded-[var(--radius-control)] pl-9 pr-4 border border-rule-2 field-input"
              aria-label="Search support tickets"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(['All', 'Open', 'Under Review', 'Completed', 'Rejected'] as const).map((status) => (
              <button
                type="button"
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`h-8 px-3 rounded-[var(--radius-control)] text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  statusFilter === status
                    ? 'bg-brand-dark text-brand-dark-ink font-semibold'
                    : 'bg-paper-3 text-ink-2 hover:text-ink'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {/* Tickets Roster List */}
        <div className="space-y-3" id="tickets-list-container">
          {filteredTickets.length === 0 ? (
            <div className="bg-surface rounded-[var(--radius-card)] p-12 text-center border border-rule">
              <HelpCircle className="w-10 h-10 text-muted mx-auto mb-3 opacity-60" />
              <p className="text-base font-semibold text-ink">
                {baseTickets.length === 0 ? 'No tickets submitted yet' : 'No tickets found'}
              </p>
              <p className="text-xs text-muted mt-1 max-w-sm mx-auto">
                {baseTickets.length === 0
                  ? 'You have not submitted any support tickets yet.'
                  : 'No tickets match your filter criteria.'}
              </p>
              {baseTickets.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setStatusFilter('All');
                  }}
                  className="mt-4 text-xs font-semibold text-brand-mint-text hover:underline cursor-pointer"
                >
                  Reset all filters
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowNewModal(true)}
                  className="mt-4 inline-flex items-center gap-1.5 h-9 px-4 rounded-[var(--radius-control)] text-xs font-semibold bg-brand-dark text-brand-dark-ink hover:bg-brand-dark-soft transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-brand-mint" />
                  <span>Create your first ticket</span>
                </button>
              )}
            </div>
          ) : (
            filteredTickets.map((ticket) => {
              const isOpen = ticket.status === 'Open';
              const isUnderReview = ticket.status === 'Under Review' || ticket.status === 'In Progress';
              const isCompleted = ticket.status === 'Completed' || ticket.status === 'Resolved';

              return (
                <div
                  key={ticket.id}
                  id={`ticket-card-${ticket.ticketCode || ticket.ticketId}`}
                  onClick={() => handleOpenTicket(ticket)}
                  className="bg-surface rounded-[var(--radius-card)] p-5 border border-rule card-hover cursor-pointer flex flex-col md:flex-row items-start md:items-center justify-between gap-4 group"
                >
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-mono font-semibold text-ink bg-paper-3 px-2.5 py-0.5 rounded-[6px]">
                        {ticket.ticketCode || ticket.ticketId}
                      </span>

                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                          isOpen
                            ? 'bg-warning-soft text-warning'
                            : isUnderReview
                            ? 'bg-info-soft text-info'
                            : isCompleted
                            ? 'bg-brand-mint-light text-brand-mint-text'
                            : 'bg-error-soft text-error'
                        }`}
                      >
                        {ticket.status}
                      </span>

                      <span
                        className={`text-[11px] font-medium px-2 py-0.5 rounded-[6px] ${
                          ticket.priority === 'High'
                            ? 'bg-error-soft text-error'
                            : ticket.priority === 'Medium'
                            ? 'bg-warning-soft text-warning'
                            : 'bg-paper-3 text-ink-2'
                        }`}
                      >
                        {ticket.priority} priority
                      </span>

                      <span className="text-xs text-muted">
                        {ticket.course} ({ticket.category})
                      </span>
                    </div>

                    <div>
                      <h3 className="text-sm font-semibold text-ink group-hover:text-brand-mint-text transition-colors">
                        {ticket.subject}
                      </h3>
                      <p className="text-xs text-muted line-clamp-1 mt-0.5">
                        {ticket.description}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-muted pt-1 flex-wrap">
                      <span className="flex items-center gap-1.5 text-ink-2 font-medium">
                        <User className="w-3.5 h-3.5 text-muted" />
                        {ticket.studentName || 'Learner'}
                      </span>

                      {ticket.adminRemarks && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-mint-text bg-brand-mint-light px-2 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3 h-3" />
                          Faculty responded
                        </span>
                      )}

                      {ticket.studentFeedback && (
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full ${
                            ticket.studentFeedback === 'Satisfied'
                              ? 'text-brand-mint-text bg-brand-mint-light'
                              : 'text-warning bg-warning-soft'
                          }`}
                        >
                          {ticket.studentFeedback === 'Satisfied' ? (
                            <ThumbsUp className="w-3 h-3" />
                          ) : (
                            <ThumbsDown className="w-3 h-3" />
                          )}
                          Student: {ticket.studentFeedback}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs text-muted shrink-0 self-end md:self-center">
                    <span className="flex items-center gap-1 font-mono num">
                      <Clock className="w-3.5 h-3.5" />
                      {ticket.createdAt}
                    </span>
                    <span className="flex items-center gap-1 num">
                      <MessageCircle className="w-3.5 h-3.5" />
                      {ticket.repliesCount}
                    </span>
                    <ChevronRight className="w-4 h-4 text-muted" />
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Modal: Create Ticket */}
        {showNewModal && (
          <div
            className="fixed inset-0 z-50 bg-brand-dark/55 flex items-center justify-center p-4"
            onClick={() => setShowNewModal(false)}
          >
            <div
              className="bg-surface rounded-[var(--radius-card)] max-w-xl w-full p-6 sm:p-7 shadow-lg border border-rule-2 max-h-[90dvh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-4 border-b border-rule">
                <div className="flex items-center gap-2.5">
                  <Ticket className="w-5 h-5 text-brand-mint-text shrink-0" />
                  <div>
                    <h3 className="text-lg font-semibold text-ink">Submit support ticket</h3>
                    <p className="text-xs text-muted">
                      Your query will be routed directly to the faculty desk.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="text-muted hover:text-ink p-1.5 rounded-[8px] hover:bg-paper-3 transition-colors cursor-pointer"
                  aria-label="Close modal"
                >
                  <XCircle className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateTicket} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="new-ticket-subject-input" className="block text-xs font-medium text-ink-2 mb-1">
                    Subject
                  </label>
                  <input
                    type="text"
                    required
                    id="new-ticket-subject-input"
                    placeholder="Permission error 403 when opening Module 2 quiz"
                    value={newSubject}
                    onChange={(e) => setNewSubject(e.target.value)}
                    className="w-full h-10 text-sm px-3 rounded-[var(--radius-control)] border border-rule-2 bg-surface text-ink placeholder:text-muted field-input"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="new-ticket-course" className="block text-xs font-medium text-ink-2 mb-1">Course</label>
                    <select
                      id="new-ticket-course"
                      value={newCourse}
                      onChange={(e) => setNewCourse(e.target.value)}
                      className="w-full h-9 text-xs px-2.5 rounded-[var(--radius-control)] border border-rule-2 bg-surface text-ink field-input"
                    >
                      <option>AI-Native Project Management</option>
                      <option>Module 1: AI Foundations</option>
                      <option>Module 2: AI Agents &amp; Orchestration</option>
                      <option>Module 3: AI-Native Project Management</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="new-ticket-cat" className="block text-xs font-medium text-ink-2 mb-1">Category</label>
                    <select
                      id="new-ticket-cat"
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value as TicketCategory)}
                      className="w-full h-9 text-xs px-2.5 rounded-[var(--radius-control)] border border-rule-2 bg-surface text-ink field-input"
                    >
                      <option value="Academic">Academic</option>
                      <option value="Technical">Technical</option>
                      <option value="Evaluation">Evaluation</option>
                      <option value="General">General</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="new-ticket-prio" className="block text-xs font-medium text-ink-2 mb-1">Priority</label>
                    <select
                      id="new-ticket-prio"
                      value={newPriority}
                      onChange={(e) => setNewPriority(e.target.value as TicketPriority)}
                      className="w-full h-9 text-xs px-2.5 rounded-[var(--radius-control)] border border-rule-2 bg-surface text-ink field-input"
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High (Urgent)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="new-ticket-description-input" className="block text-xs font-medium text-ink-2 mb-1">
                    Description &amp; details
                  </label>
                  <textarea
                    required
                    id="new-ticket-description-input"
                    rows={4}
                    placeholder="Provide full details, error codes, or specific lecture timestamp…"
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    className="w-full text-sm p-3 rounded-[var(--radius-control)] border border-rule-2 bg-surface text-ink placeholder:text-muted field-input"
                  />
                </div>

                <div className="pt-2 flex gap-3">
                  <button
                    type="submit"
                    disabled={isSubmittingNew}
                    id="submit-new-ticket-btn"
                    className="flex-1 h-10 bg-brand-mint hover:bg-brand-mint-hover text-brand-dark font-semibold rounded-[var(--radius-control)] text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    {isSubmittingNew ? <RefreshCw className="w-4 h-4 motion-safe:animate-spin" /> : <Send className="w-4 h-4" />}
                    <span>Submit ticket</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNewModal(false)}
                    className="h-10 px-4 border border-rule-2 text-ink-2 rounded-[var(--radius-control)] text-xs hover:bg-paper-3 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Interactive Ticket Resolution & Feedback Console */}
        {selectedTicket && (
          <div
            className="fixed inset-0 z-50 bg-brand-dark/55 flex items-center justify-center p-4"
            onClick={() => setSelectedTicketId(null)}
          >
            <div
              className="bg-surface rounded-[var(--radius-card)] max-w-2xl w-full p-6 sm:p-7 shadow-lg border border-rule-2 max-h-[92dvh] overflow-y-auto space-y-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-4 border-b border-rule gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-mono font-semibold bg-paper-3 text-ink px-2.5 py-0.5 rounded-[6px]">
                    {selectedTicket.ticketCode || selectedTicket.ticketId}
                  </span>
                  <span
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                      selectedTicket.status === 'Open'
                        ? 'bg-warning-soft text-warning'
                        : selectedTicket.status === 'Under Review' || selectedTicket.status === 'In Progress'
                        ? 'bg-info-soft text-info'
                        : selectedTicket.status === 'Completed' || selectedTicket.status === 'Resolved'
                        ? 'bg-brand-mint-light text-brand-mint-text'
                        : 'bg-error-soft text-error'
                    }`}
                  >
                    {selectedTicket.status}
                  </span>
                  <span className="text-xs text-muted font-medium">
                    {selectedTicket.category} ({selectedTicket.priority} priority)
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedTicketId(null)}
                  className="text-muted hover:text-ink p-1.5 rounded-[8px] hover:bg-paper-3 transition-colors cursor-pointer"
                  aria-label="Close ticket modal"
                >
                  <XCircle className="w-4 h-4" />
                </button>
              </div>

              {/* Student Submission Block */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-muted flex-wrap gap-2">
                  <div className="flex items-center gap-2 font-medium text-ink-2">
                    <div className="w-6 h-6 rounded-full bg-paper-3 flex items-center justify-center text-[11px] font-semibold text-ink">
                      {(selectedTicket.studentName || 'Alex Morgan').charAt(0)}
                    </div>
                    <span>
                      {selectedTicket.studentName || 'Learner'} ({selectedTicket.studentEmail || selectedTicket.userId})
                    </span>
                  </div>
                  <span className="font-mono flex items-center gap-1 num">
                    <Clock className="w-3.5 h-3.5" />
                    Filed {selectedTicket.createdAt}
                  </span>
                </div>

                <div className="bg-paper rounded-[var(--radius-control)] p-4 border border-rule space-y-2">
                  <h4 className="text-sm font-semibold text-ink">{selectedTicket.subject}</h4>
                  <p className="text-xs text-ink-2 leading-relaxed whitespace-pre-wrap">
                    {selectedTicket.description}
                  </p>
                  <p className="text-xs text-muted pt-1">
                    Course: {selectedTicket.course}
                  </p>
                </div>
              </div>

              {/* Faculty & Admin Response Section */}
              <div className="border-t border-rule pt-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-brand-mint-text" />
                    <h4 className="text-sm font-semibold text-ink">
                      Faculty remarks &amp; audit
                    </h4>
                  </div>
                  {selectedTicket.adminRespondedAt && (
                    <span className="text-xs font-mono text-muted num">
                      Updated {selectedTicket.adminRespondedAt}
                    </span>
                  )}
                </div>

                {selectedTicket.adminRemarks && (
                  <div className="p-4 bg-brand-mint-light/70 rounded-[var(--radius-control)] border border-brand-mint/30 text-xs space-y-1.5">
                    <div className="flex items-center justify-between text-brand-mint-text font-semibold">
                      <span>{selectedTicket.adminRespondedBy || 'Academic Coordinator'}</span>
                      <span className="text-[11px] bg-surface px-2 py-0.5 rounded-full border border-brand-mint/30">
                        {selectedTicket.status}
                      </span>
                    </div>
                    <p className="text-ink-2 leading-relaxed whitespace-pre-wrap">
                      {selectedTicket.adminRemarks}
                    </p>
                  </div>
                )}

                {isAdmin ? (
                  <form
                    onSubmit={handleAdminResponseSubmit}
                    className="bg-paper rounded-[var(--radius-control)] p-4 border border-rule space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-ink">
                        {selectedTicket.adminRemarks ? 'Update faculty remarks & status' : 'Respond to ticket'}
                      </span>
                      <span className="text-xs text-muted">Faculty view</span>
                    </div>

                    <div>
                      <span className="block text-xs font-medium text-ink-2 mb-1.5">
                        Resolution status
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {(['Open', 'Under Review', 'Completed', 'Rejected'] as TicketStatus[]).map((status) => (
                          <button
                            type="button"
                            key={status}
                            onClick={() => setAdminStatusInput(status)}
                            className={`h-9 px-3 text-xs font-semibold rounded-[var(--radius-control)] border transition-colors text-center cursor-pointer whitespace-nowrap ${
                              adminStatusInput === status
                                ? status === 'Completed'
                                  ? 'bg-brand-mint-text text-surface border-brand-mint-text'
                                  : status === 'Under Review'
                                  ? 'bg-info text-surface border-info'
                                  : status === 'Rejected'
                                  ? 'bg-error text-surface border-error'
                                  : 'bg-warning text-surface border-warning'
                                : 'bg-surface text-ink-2 border-rule-2 hover:bg-paper-3'
                            }`}
                          >
                            {status}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label htmlFor="admin-remarks-textarea" className="block text-xs font-medium text-ink-2 mb-1">
                        Official faculty remarks
                      </label>
                      <textarea
                        required
                        id="admin-remarks-textarea"
                        rows={3}
                        value={adminRemarksInput}
                        onChange={(e) => setAdminRemarksInput(e.target.value)}
                        placeholder="Detail the resolution steps taken…"
                        className="w-full text-xs p-3 rounded-[var(--radius-control)] border border-rule-2 bg-surface text-ink field-input"
                      />
                    </div>

                    <div className="flex justify-end pt-1">
                      <button
                        type="submit"
                        disabled={isSubmittingAdmin}
                        id="submit-admin-response-btn"
                        className="h-9 px-4 bg-brand-dark hover:bg-brand-dark-soft text-brand-dark-ink rounded-[var(--radius-control)] text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap"
                      >
                        {isSubmittingAdmin ? (
                          <RefreshCw className="w-3.5 h-3.5 motion-safe:animate-spin" />
                        ) : (
                          <Check className="w-3.5 h-3.5 text-brand-mint" />
                        )}
                        <span>Save remarks</span>
                      </button>
                    </div>
                  </form>
                ) : (
                  !selectedTicket.adminRemarks && (
                    <div className="p-4 bg-paper rounded-[var(--radius-control)] border border-rule text-center text-xs text-muted">
                      <Clock className="w-4 h-4 mx-auto mb-1 opacity-60" />
                      Awaiting response from faculty coordinator.
                    </div>
                  )
                )}
              </div>

              {/* Student Satisfaction Review */}
              <div className="border-t border-rule pt-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-brand-mint-text" />
                    <h4 className="text-sm font-semibold text-ink">
                      Student satisfaction feedback
                    </h4>
                  </div>
                  {selectedTicket.studentFeedbackAt && (
                    <span className="text-xs font-mono text-muted num">
                      Rated {selectedTicket.studentFeedbackAt}
                    </span>
                  )}
                </div>

                {selectedTicket.studentFeedback ? (
                  <div
                    className={`p-4 rounded-[var(--radius-control)] border text-xs space-y-1.5 ${
                      selectedTicket.studentFeedback === 'Satisfied'
                        ? 'bg-brand-mint-light border-brand-mint/30'
                        : 'bg-warning-soft border-warning/30'
                    }`}
                  >
                    <div className="flex items-center justify-between font-semibold">
                      <span className="flex items-center gap-1.5 text-ink">
                        {selectedTicket.studentFeedback === 'Satisfied' ? (
                          <ThumbsUp className="w-4 h-4 text-brand-mint-text" />
                        ) : (
                          <ThumbsDown className="w-4 h-4 text-warning" />
                        )}
                        Response: {selectedTicket.studentFeedback}
                      </span>
                      <span className="text-xs text-muted">
                        {selectedTicket.studentName || 'Student'}
                      </span>
                    </div>

                    {selectedTicket.studentFeedbackNote && (
                      <p className="text-ink-2 leading-relaxed italic">
                        &ldquo;{selectedTicket.studentFeedbackNote}&rdquo;
                      </p>
                    )}
                  </div>
                ) : !isAdmin ? (
                  <div className="bg-paper rounded-[var(--radius-control)] p-4 border border-rule space-y-3">
                    <div>
                      <p className="text-xs font-semibold text-ink">
                        Are you satisfied with the faculty response?
                      </p>
                      <p className="text-xs text-muted mt-0.5">
                        Confirming helps us ensure your issue is resolved.
                      </p>
                    </div>

                    <div className="flex items-center gap-3 flex-wrap">
                      <button
                        type="button"
                        id="btn-mark-satisfied"
                        onClick={() => handleStudentFeedbackSubmit('Satisfied')}
                        disabled={isSubmittingFeedback}
                        className="flex-1 h-9 px-4 rounded-[var(--radius-control)] text-xs font-semibold bg-brand-mint hover:bg-brand-mint-hover text-brand-dark flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span>Satisfied</span>
                      </button>

                      <button
                        type="button"
                        id="btn-mark-not-satisfied"
                        onClick={() => handleStudentFeedbackSubmit('Not Satisfied')}
                        disabled={isSubmittingFeedback}
                        className="flex-1 h-9 px-4 rounded-[var(--radius-control)] text-xs font-semibold bg-surface border border-rule-2 hover:bg-paper-3 text-ink flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <ThumbsDown className="w-3.5 h-3.5 text-warning" />
                        <span>Needs more help</span>
                      </button>
                    </div>

                    <input
                      type="text"
                      id="student-feedback-note-input"
                      placeholder="Optional feedback comment…"
                      value={feedbackNoteInput}
                      onChange={(e) => setFeedbackNoteInput(e.target.value)}
                      className="w-full h-9 text-xs px-3 rounded-[var(--radius-control)] border border-rule-2 bg-surface text-ink field-input"
                    />
                  </div>
                ) : (
                  <div className="p-3 bg-paper rounded-[var(--radius-control)] border border-rule text-center text-xs text-muted">
                    Student has not submitted a rating for this ticket yet.
                  </div>
                )}
              </div>

              <div className="flex justify-end pt-3 border-t border-rule">
                <button
                  type="button"
                  onClick={() => setSelectedTicketId(null)}
                  className="h-9 px-5 bg-brand-dark text-brand-dark-ink rounded-[var(--radius-control)] text-xs font-semibold hover:bg-brand-dark-soft transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
