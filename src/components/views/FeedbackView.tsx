import { useEffect, useState } from 'react';
import { MessageSquare, Send, CheckCircle2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import type { Database } from '../../lib/database.types';

type Survey = Database['public']['Tables']['feedback_surveys']['Row'];

interface Question {
  id: string;
  type: 'text' | 'rating' | 'choice';
  question_en: string;
  question_fr: string;
  options?: string[];
}

export function FeedbackView() {
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [selectedSurvey, setSelectedSurvey] = useState<Survey | null>(null);
  const [responses, setResponses] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({
    title_en: '',
    title_fr: '',
    description_en: '',
    description_fr: '',
    questions: [] as any[],
    status: 'active' as 'active' | 'draft',
  });
  const { profile } = useAuth();
  const { language, t } = useLanguage();

  useEffect(() => {
    loadSurveys();
  }, []);

  const loadSurveys = async () => {
    try {
      const { data, error } = await supabase
        .from('feedback_surveys')
        .select('*')
        .eq('status', 'active')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSurveys(data || []);
    } catch (error) {
      console.error('Error loading surveys:', error);
    } finally {
      setLoading(false);
    }
  };

  const canCreateSurveys = profile && ['staff', 'delegate'].includes(profile.role);

  const addQuestion = () => {
    const id = `q-${Date.now()}`;
    setCreateForm({
      ...createForm,
      questions: [
        ...createForm.questions,
        { id, type: 'text', question_en: '', question_fr: '' },
      ],
    });
  };

  const saveSurvey = async () => {
    try {
      const { error } = await supabase
        .from('feedback_surveys')
        .insert({
          title_en: createForm.title_en,
          title_fr: createForm.title_fr,
          description_en: createForm.description_en,
          description_fr: createForm.description_fr,
          questions: createForm.questions,
          status: createForm.status,
          created_by: profile?.id || null,
        } as any);
      if (error) throw error;
      setShowCreate(false);
      setCreateForm({ title_en: '', title_fr: '', description_en: '', description_fr: '', questions: [], status: 'active' });
      await loadSurveys();
    } catch (err) {
      console.error('Error creating survey:', err);
    }
  };

  const handleSubmit = async () => {
    if (!selectedSurvey || !profile) return;

    setSubmitting(true);
    try {
      const { error } = await supabase
        .from('feedback_responses')
        .insert({
          survey_id: selectedSurvey.id,
          user_id: profile.id,
          responses: responses,
        } as any);

      if (error) throw error;

      setSelectedSurvey(null);
      setResponses({});
      alert('Feedback submitted successfully!');
    } catch (error) {
      console.error('Error submitting feedback:', error);
      alert('Error submitting feedback');
    } finally {
      setSubmitting(false);
    }
  };

  const renderQuestion = (question: Question) => {
    switch (question.type) {
      case 'rating':
        return (
          <div className="flex space-x-2">
            {[1, 2, 3, 4, 5].map((rating) => (
              <button
                key={rating}
                onClick={() => setResponses({ ...responses, [question.id]: rating.toString() })}
                className={`w-12 h-12 rounded-lg font-semibold transition-colors ${
                  responses[question.id] === rating.toString()
                    ? 'bg-green-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {rating}
              </button>
            ))}
          </div>
        );

      case 'choice':
        return (
          <div className="space-y-2">
            {question.options?.map((option) => (
              <button
                key={option}
                onClick={() => setResponses({ ...responses, [question.id]: option })}
                className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${
                  responses[question.id] === option
                    ? 'bg-green-100 border-2 border-green-600 text-green-900'
                    : 'bg-gray-50 border-2 border-gray-200 hover:border-gray-300'
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        );

      default:
        return (
          <textarea
            value={responses[question.id] || ''}
            onChange={(e) => setResponses({ ...responses, [question.id]: e.target.value })}
            rows={4}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            placeholder="Your answer..."
          />
        );
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  if (selectedSurvey) {
    const questions = (selectedSurvey.questions as any[]) || [];

    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <button
          onClick={() => setSelectedSurvey(null)}
          className="mb-6 text-green-600 hover:text-green-700 font-medium"
        >
          ← Back to surveys
        </button>

        <div className="bg-white rounded-xl shadow-lg p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            {language === 'fr' ? selectedSurvey.title_fr : selectedSurvey.title_en}
          </h2>
          <p className="text-gray-600 mb-8">
            {language === 'fr' ? selectedSurvey.description_fr : selectedSurvey.description_en}
          </p>

          <div className="space-y-6">
            {questions.map((question, index) => (
              <div key={question.id} className="border-b border-gray-200 pb-6 last:border-b-0">
                <label className="block text-lg font-semibold text-gray-900 mb-3">
                  {index + 1}. {language === 'fr' ? question.question_fr : question.question_en}
                </label>
                {renderQuestion(question)}
              </div>
            ))}
          </div>

          <button
            onClick={handleSubmit}
            disabled={submitting || Object.keys(responses).length !== questions.length}
            className="w-full mt-8 flex items-center justify-center space-x-2 bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send className="w-5 h-5" />
            <span>{submitting ? 'Submitting...' : t('feedback.submit')}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">{t('feedback.title')}</h2>
        <p className="text-gray-600">Share your experience and help us improve</p>
        {canCreateSurveys && (
          <div className="mt-4">
            <button onClick={() => setShowCreate(true)} className="px-4 py-2 rounded-lg bg-green-600 text-white hover:bg-green-700">Create Survey</button>
          </div>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {surveys.map((survey) => (
          <div
            key={survey.id}
            className="bg-white rounded-xl shadow-md hover:shadow-lg transition-shadow border border-gray-100 p-6"
          >
            <div className="flex items-start justify-between mb-4">
              <MessageSquare className="w-8 h-8 text-green-600" />
              <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-semibold">
                {t('feedback.active')}
              </span>
            </div>

            <h3 className="text-xl font-bold text-gray-900 mb-2">
              {language === 'fr' ? survey.title_fr : survey.title_en}
            </h3>

            <p className="text-gray-600 text-sm mb-4">
              {language === 'fr' ? survey.description_fr : survey.description_en}
            </p>

            {survey.closes_at && (
              <p className="text-gray-500 text-xs mb-4">
                Closes: {new Date(survey.closes_at).toLocaleDateString()}
              </p>
            )}

            <button
              onClick={() => setSelectedSurvey(survey)}
              className="w-full bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg font-semibold transition-colors"
            >
              Take Survey
            </button>
          </div>
        ))}
      </div>

      {surveys.length === 0 && (
        <div className="text-center py-12">
          <CheckCircle2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">No active surveys at the moment</p>
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-4">
          <div className="bg-white w-full max-w-2xl rounded-xl shadow-xl overflow-hidden">
            <div className="p-4 border-b">
              <h3 className="text-lg font-semibold">Create Survey</h3>
            </div>
            <div className="p-4 space-y-3">
              <input value={createForm.title_en} onChange={(e) => setCreateForm({ ...createForm, title_en: e.target.value })} placeholder="Title (English)" className="border border-gray-300 rounded-lg px-3 py-2 w-full" />
              <input value={createForm.title_fr} onChange={(e) => setCreateForm({ ...createForm, title_fr: e.target.value })} placeholder="Titre (Français)" className="border border-gray-300 rounded-lg px-3 py-2 w-full" />
              <textarea value={createForm.description_en} onChange={(e) => setCreateForm({ ...createForm, description_en: e.target.value })} placeholder="Description (English)" className="border border-gray-300 rounded-lg px-3 py-2 w-full" />
              <textarea value={createForm.description_fr} onChange={(e) => setCreateForm({ ...createForm, description_fr: e.target.value })} placeholder="Description (Français)" className="border border-gray-300 rounded-lg px-3 py-2 w-full" />
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold">Questions</span>
                  <button onClick={addQuestion} className="px-3 py-1.5 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50">Add Question</button>
                </div>
                <div className="space-y-2">
                  {createForm.questions.map((q, idx) => (
                    <div key={q.id} className="border border-gray-200 rounded-lg p-3">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-2">
                        <input value={q.question_en} onChange={(e) => {
                          const arr = [...createForm.questions]; arr[idx] = { ...q, question_en: e.target.value }; setCreateForm({ ...createForm, questions: arr });
                        }} placeholder="Question (English)" className="border border-gray-300 rounded-lg px-3 py-2" />
                        <input value={q.question_fr} onChange={(e) => {
                          const arr = [...createForm.questions]; arr[idx] = { ...q, question_fr: e.target.value }; setCreateForm({ ...createForm, questions: arr });
                        }} placeholder="Question (Français)" className="border border-gray-300 rounded-lg px-3 py-2" />
                      </div>
                      <select value={q.type} onChange={(e) => {
                        const arr = [...createForm.questions]; arr[idx] = { ...q, type: e.target.value } as any; setCreateForm({ ...createForm, questions: arr });
                      }} className="border border-gray-300 rounded-lg px-3 py-2">
                        <option value="text">Text</option>
                        <option value="rating">Rating</option>
                        <option value="choice">Choice</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button onClick={() => setShowCreate(false)} className="px-4 py-2 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50">Cancel</button>
                <button onClick={saveSurvey} className="px-4 py-2 rounded-lg bg-green-600 text-white hover:bg-green-700">Save Survey</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}