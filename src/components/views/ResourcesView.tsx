import { useEffect, useState } from 'react';
import { Download, FileText, Video, FileImage, BookOpen, Trash2, EyeOff, Eye, Pencil } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAuth } from '../../contexts/AuthContext';
import type { Database } from '../../lib/database.types';

type Resource = Database['public']['Tables']['resources']['Row'];

export function ResourcesView() {
  const [resources, setResources] = useState<Resource[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    title_en: '',
    title_fr: '',
    description_en: '',
    description_fr: '',
    type: 'document',
    category: 'business_plan',
    file: null as File | null,
  });
  const { language, t } = useLanguage();
  const { profile } = useAuth();
  const [editing, setEditing] = useState<Resource | null>(null);
  const [editForm, setEditForm] = useState({
    title_en: '',
    title_fr: '',
    description_en: '',
    description_fr: '',
    type: 'document',
    category: 'business_plan',
    file_url: '',
    file: null as File | null,
  });

  const categories = [
    { id: 'all', label: 'All Resources' },
    { id: 'business_plan', label: 'Business Planning' },
    { id: 'funding', label: 'Funding' },
    { id: 'marketing', label: 'Marketing' },
    { id: 'legal', label: 'Legal' },
    { id: 'technology', label: 'Technology' },
  ];

  useEffect(() => {
    loadResources();
  }, [selectedCategory]);

  const loadResources = async () => {
    try {
      let query = supabase
        .from('resources')
        .select('*')
        .order('created_at', { ascending: false });

      if (selectedCategory !== 'all') {
        query = query.eq('category', selectedCategory);
      }

      const { data, error } = await query;

      if (error) throw error;
      const me = profile?.id;
      const list = (data || []).filter((r: any) => {
        const available = r.available !== false;
        if (available) return true;
        if (!me) return false;
        return r.uploaded_by === me;
      });
      setResources(list as Resource[]);
    } catch (error) {
      console.error('Error loading resources:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (resourceId: string) => {
    try {
      await supabase.rpc('increment_download_count', { resource_id: resourceId } as any);
      loadResources();
    } catch (error) {
      console.error('Error incrementing download count:', error);
    }
  };

  const getResourceIcon = (type: string) => {
    switch (type) {
      case 'video':
        return Video;
      case 'presentation':
        return FileImage;
      case 'guide':
        return BookOpen;
      default:
        return FileText;
    }
  };

  const getTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      presentation: 'bg-blue-100 text-blue-700',
      video: 'bg-red-100 text-red-700',
      document: 'bg-green-100 text-green-700',
      guide: 'bg-purple-100 text-purple-700',
      template: 'bg-yellow-100 text-yellow-700',
    };
    return colors[type] || 'bg-gray-100 text-gray-700';
  };

  const canManage = profile && profile.role !== 'student';

  const createResource = async () => {
    if (!profile?.id) return;
    try {
      setCreating(true);
      if (!form.file) throw new Error('No file selected');
      const path = `resources/${profile.id}/${Date.now()}_${(form.file as any).name}`;
      const { error: upErr } = await supabase.storage.from('resources').upload(path, form.file, { upsert: true });
      if (upErr) throw upErr;
      const pub = supabase.storage.from('resources').getPublicUrl(path);
      const { error } = await supabase.from('resources').insert([
        {
          title_en: form.title_en.trim(),
          title_fr: form.title_fr.trim() || form.title_en.trim(),
          description_en: form.description_en.trim(),
          description_fr: form.description_fr.trim() || form.description_en.trim(),
          type: form.type,
          category: form.category,
          file_url: pub.data.publicUrl,
          file_path: path,
          uploaded_by: profile.id,
          available: true,
        } as any,
      ]);
      if (error) throw error;
      setForm({
        title_en: '',
        title_fr: '',
        description_en: '',
        description_fr: '',
        type: 'document',
        category: 'business_plan',
        file: null,
      });
      await loadResources();
    } catch (err) {
      console.error('Error creating resource:', err);
    } finally {
      setCreating(false);
    }
  };

  const toggleAvailability = async (resource: Resource) => {
    try {
      const current = (resource as any).available !== false;
      const { error } = await (supabase.from('resources') as any)
        .update({ available: !current })
        .eq('id', resource.id)
        .eq('uploaded_by', profile?.id || '');
      if (error) throw error;
      await loadResources();
    } catch (err) {
      console.error('Error toggling availability:', err);
    }
  };

  const deleteResource = async (resource: Resource) => {
    try {
      const { error } = await supabase
        .from('resources')
        .delete()
        .eq('id', resource.id)
        .eq('uploaded_by', profile?.id || '');
      if (error) throw error;
      await loadResources();
    } catch (err) {
      console.error('Error deleting resource:', err);
    }
  };

  const startEdit = (resource: Resource) => {
    setEditing(resource);
    setEditForm({
      title_en: resource.title_en,
      title_fr: resource.title_fr,
      description_en: resource.description_en || '',
      description_fr: resource.description_fr || '',
      type: resource.type,
      category: resource.category,
      file_url: resource.file_url,
      file: null,
    });
  };

  const saveEdit = async () => {
    if (!editing) return;
    try {
      let nextUrl = editForm.file_url;
      let nextPath: string | undefined = undefined;
      const anyEditForm = editForm as any;
      if (anyEditForm.file) {
        const path = `resources/${profile?.id}/${Date.now()}_${(anyEditForm.file as any).name}`;
        const { error: upErr } = await supabase.storage.from('resources').upload(path, anyEditForm.file, { upsert: true });
        if (upErr) throw upErr;
        const pub = supabase.storage.from('resources').getPublicUrl(path);
        nextUrl = pub.data.publicUrl;
        nextPath = path;
      }
      const { error } = await supabase
        .from('resources')
        .update({
          title_en: editForm.title_en,
          title_fr: editForm.title_fr,
          description_en: editForm.description_en,
          description_fr: editForm.description_fr,
          type: editForm.type,
          category: editForm.category,
          file_url: nextUrl,
          file_path: nextPath,
        } as any)
        .eq('id', editing.id)
        .eq('uploaded_by', profile?.id || '');
      if (error) throw error;
      setEditing(null);
      await loadResources();
    } catch (err) {
      console.error('Error updating resource:', err);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">{t('resources.title')}</h2>
        <p className="text-gray-600">Access presentations, videos, and key materials</p>
      </div>

      {canManage && (
        <div className="mb-8 bg-white border border-gray-200 rounded-xl shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Upload a resource</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              value={form.title_en}
              onChange={(e) => setForm({ ...form, title_en: e.target.value })}
              placeholder="Title (English)"
              className="border border-gray-300 rounded-lg px-3 py-2"
            />
            <input
              value={form.title_fr}
              onChange={(e) => setForm({ ...form, title_fr: e.target.value })}
              placeholder="Titre (Français)"
              className="border border-gray-300 rounded-lg px-3 py-2"
            />
            <input
              type="file"
              onChange={(e) => setForm({ ...form, file: e.target.files?.[0] || null })}
              className="border border-gray-300 rounded-lg px-3 py-2 md:col-span-2"
            />
            <textarea
              value={form.description_en}
              onChange={(e) => setForm({ ...form, description_en: e.target.value })}
              placeholder="Description (English)"
              className="border border-gray-300 rounded-lg px-3 py-2 md:col-span-2"
            />
            <textarea
              value={form.description_fr}
              onChange={(e) => setForm({ ...form, description_fr: e.target.value })}
              placeholder="Description (Français)"
              className="border border-gray-300 rounded-lg px-3 py-2 md:col-span-2"
            />
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className="border border-gray-300 rounded-lg px-3 py-2"
            >
              <option value="document">Document</option>
              <option value="presentation">Presentation</option>
              <option value="video">Video</option>
              <option value="guide">Guide</option>
              <option value="template">Template</option>
            </select>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="border border-gray-300 rounded-lg px-3 py-2"
            >
              {categories.filter((c) => c.id !== 'all').map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </div>
          <div className="mt-4 flex justify-end">
            <button
              onClick={createResource}
              disabled={creating || !form.title_en.trim() || !form.file}
              className="bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg font-semibold"
            >
              {creating ? 'Uploading...' : 'Upload'}
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2 mb-6">
        {categories.map((category) => (
          <button
            key={category.id}
            onClick={() => setSelectedCategory(category.id)}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              selectedCategory === category.id
                ? 'bg-green-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {category.label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {resources.map((resource) => {
          const Icon = getResourceIcon(resource.type);
          const mine = resource.uploaded_by === profile?.id;
          const available = (resource as any).available !== false;
          return (
            <div
              key={resource.id}
              className="bg-white rounded-xl shadow-md hover:shadow-xl transition-shadow border border-gray-100 overflow-hidden"
            >
              {resource.thumbnail_url ? (
                <img
                  src={resource.thumbnail_url}
                  alt={language === 'fr' ? resource.title_fr : resource.title_en}
                  className="w-full h-40 object-cover"
                />
              ) : (
                <div className="w-full h-40 bg-gradient-to-br from-green-100 to-yellow-100 flex items-center justify-center">
                  <Icon className="w-16 h-16 text-green-600" />
                </div>
              )}

              <div className="p-6">
                <div className="flex items-start justify-between mb-3">
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getTypeColor(resource.type)}`}>
                    {resource.type}
                  </span>
                  <span className="text-xs text-gray-500">
                    {resource.download_count} {t('resources.views')}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-gray-900 mb-2">
                  {language === 'fr' ? resource.title_fr : resource.title_en}
                </h3>

                <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                  {language === 'fr' ? resource.description_fr : resource.description_en}
                </p>

                <a
                  href={resource.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleDownload(resource.id)}
                  className="w-full flex items-center justify-center space-x-2 bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg font-semibold transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>{t('resources.download')}</span>
                </a>

                {mine && (
                  <div className="mt-3 flex items-center justify-between">
                    <button
                      onClick={() => startEdit(resource)}
                      className="inline-flex items-center space-x-2 px-3 py-2 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50"
                    >
                      <Pencil className="w-4 h-4" />
                      <span>Edit</span>
                    </button>
                    <button
                      onClick={() => toggleAvailability(resource)}
                      className="inline-flex items-center space-x-2 px-3 py-2 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50"
                    >
                      {available ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      <span>{available ? 'Make unavailable' : 'Make available'}</span>
                    </button>
                    <button
                      onClick={() => deleteResource(resource)}
                      className="inline-flex items-center space-x-2 px-3 py-2 rounded-lg border border-red-200 text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Delete</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-4">
          <div className="bg-white w-full max-w-xl rounded-xl shadow-xl overflow-hidden">
            <div className="p-4 border-b">
              <h3 className="text-lg font-semibold">Edit Resource</h3>
            </div>
            <div className="p-4 space-y-3">
              <input value={editForm.title_en} onChange={(e) => setEditForm({ ...editForm, title_en: e.target.value })} placeholder="Title (English)" className="border border-gray-300 rounded-lg px-3 py-2 w-full" />
              <input value={editForm.title_fr} onChange={(e) => setEditForm({ ...editForm, title_fr: e.target.value })} placeholder="Titre (Français)" className="border border-gray-300 rounded-lg px-3 py-2 w-full" />
              <textarea value={editForm.description_en} onChange={(e) => setEditForm({ ...editForm, description_en: e.target.value })} placeholder="Description (English)" className="border border-gray-300 rounded-lg px-3 py-2 w-full" />
              <textarea value={editForm.description_fr} onChange={(e) => setEditForm({ ...editForm, description_fr: e.target.value })} placeholder="Description (Français)" className="border border-gray-300 rounded-lg px-3 py-2 w-full" />
              <input type="file" onChange={(e) => setEditForm({ ...editForm, file: e.target.files?.[0] || null })} className="border border-gray-300 rounded-lg px-3 py-2 w-full" />
              <div className="flex justify-end gap-2 pt-2">
                <button onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50">Cancel</button>
                <button onClick={saveEdit} className="px-4 py-2 rounded-lg bg-green-600 text-white hover:bg-green-700">Save</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {resources.length === 0 && (
        <div className="text-center py-12">
          <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">No resources available</p>
        </div>
      )}
    </div>
  );
}
