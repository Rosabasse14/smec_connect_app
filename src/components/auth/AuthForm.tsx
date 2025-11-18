import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';

export function AuthForm() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('entrepreneur');
  const [organization, setOrganization] = useState('');
  const [region, setRegion] = useState('');
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');
  const [docs, setDocs] = useState<Record<string, File | null>>({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { signIn, signUp } = useAuth();
  const { t } = useLanguage();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isSignUp) {
        if (step < 3) {
          setStep(step + 1);
          return;
        }
        const docArray = Object.entries(docs)
          .filter(([, file]) => !!file)
          .map(([doc_type, file]) => ({ doc_type, file: file as File }));
        await signUp(
          email,
          password,
          fullName,
          role,
          {
            organization: organization || undefined,
            region: region || undefined,
            phone: phone || undefined,
            bio: bio || undefined,
          },
          docArray
        );
      } else {
        await signIn(email, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-yellow-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">{t('app.title')}</h1>
          <p className="text-gray-600 text-sm">{t('welcome.subtitle')}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignUp && (
            <>
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-600">Step {step} of 3</div>
                <div className="flex-1 ml-4 h-2 bg-gray-200 rounded">
                  <div className="h-2 bg-green-600 rounded" style={{ width: `${(step/3)*100}%` }}></div>
                </div>
              </div>
              <div className={step === 1 ? '' : 'hidden'}>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('auth.fullname')}
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required={step === 1}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>

              <div className={step === 1 ? '' : 'hidden'}>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('auth.role')}
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                >
                  <option value="entrepreneur">Entrepreneur</option>
                  <option value="student">Student</option>
                  <option value="mentor">Mentor</option>
                  <option value="sponsor">Sponsor</option>
                  <option value="delegate">Regional Delegate</option>
                  <option value="staff">Ministry Staff</option>
                  <option value="media">Media Partner</option>
                
                </select>
              </div>

              <div className={`${step === 3 ? 'space-y-2' : 'hidden'}`}>
                <p className="text-sm text-gray-600">Provide verification document links (public URLs)</p>
                {(
                  role === 'student' ? ['student_id','enrollment_letter'] :
                  role === 'entrepreneur' ? ['national_id','business_registration'] :
                  role === 'mentor' ? ['certification'] :
                  role === 'sponsor' ? ['company_registration'] :
                  role === 'delegate' ? ['appointment_letter','national_id'] :
                  role === 'staff' ? ['staff_id'] :
                  role === 'media' ? ['press_id'] : []
                ).map((docType) => (
                  <div key={docType}>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{docType.replace('_',' ').toUpperCase()}</label>
                    <input
                      type="file"
                      onChange={(e) => setDocs({ ...docs, [docType]: e.target.files?.[0] || null })}
                      required={step === 3}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>
                ))}
              </div>

              <div className={`${step === 2 ? '' : 'hidden'}`}>
                <label className="block text-sm font-medium text-gray-700 mb-1">Organization</label>
                <input
                  type="text"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  required={step === 2 && ['entrepreneur', 'mentor', 'sponsor', 'staff', 'media'].includes(role)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>

              <div className={`${step === 2 ? '' : 'hidden'}`}>
                <label className="block text-sm font-medium text-gray-700 mb-1">Region</label>
                <input
                  type="text"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  required={step === 2 && ['delegate', 'entrepreneur', 'staff'].includes(role)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>

              <div className={`${step === 2 ? '' : 'hidden'}`}>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required={step === 2 && ['entrepreneur', 'delegate', 'staff', 'mentor', 'sponsor'].includes(role)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>

              <div className={`${step === 2 ? '' : 'hidden'}`}>
                <label className="block text-sm font-medium text-gray-700 mb-1">Bio</label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>
            </>
          )}

          <div className={`${isSignUp && step !== 1 ? 'hidden' : ''}`}>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('auth.email')}
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required={!isSignUp || step === 1}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
          </div>

          <div className={`${isSignUp && step !== 1 ? 'hidden' : ''}`}>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('auth.password')}
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required={!isSignUp || step === 1}
              minLength={6}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
          </div>

          {error && (
            <div className="bg-red-50 text-red-700 p-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div className="flex items-center justify-between">
            {isSignUp && step > 1 ? (
              <button type="button" onClick={() => setStep(step - 1)} className="px-4 py-3 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50">Back</button>
            ) : (
              <span></span>
            )}
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-3 rounded-lg bg-green-600 hover:bg-green-700 text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? '...' : isSignUp ? (step < 3 ? 'Next' : t('auth.signup')) : t('auth.signin')}
            </button>
          </div>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={() => { setIsSignUp(!isSignUp); setStep(1); }}
            className="text-green-600 hover:text-green-700 text-sm font-medium"
          >
            {isSignUp ? t('auth.alreadyhaveaccount') : t('auth.donthaveaccount')}
          </button>
        </div>
      </div>
    </div>
  );
}