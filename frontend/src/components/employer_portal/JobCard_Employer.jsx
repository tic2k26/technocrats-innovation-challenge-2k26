import { useNavigate } from 'react-router-dom';

const STATUS_STYLE = {
  active:  { bg: '#f0fdf4', text: '#15803d', dot: '#16a34a', label: 'Active' },
  filled:  { bg: '#f9fafb', text: '#6b7280', dot: '#9ca3af', label: 'Filled' },
  expired: { bg: '#fef2f2', text: '#b91c1c', dot: '#ef4444', label: 'Expired' },
};

const TYPE_COLOR = {
  'Daily Wage': { bg: '#eff6ff', text: '#1d4ed8' },
  'Part-time':  { bg: '#fefce8', text: '#a16207' },
  'Full-time':  { bg: '#f0fdf4', text: '#15803d' },
  'Contract':   { bg: '#fdf4ff', text: '#7e22ce' },
};

export default function JobCard_Employer({ job, showActions = true, onMarkFilled, onDelete }) {
  const navigate = useNavigate();
  if (!job) return null;

  const st = STATUS_STYLE[job.status] || STATUS_STYLE.active;
  const tc = TYPE_COLOR[job.jobType] || { bg: '#f3f4f6', text: '#374151' };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow">
      {/* Top color accent strip */}
      <div className="h-1" style={{ background: job.status === 'active' ? 'linear-gradient(90deg, #15803d, #4ade80)' : job.status === 'filled' ? '#d1d5db' : '#ef4444' }}></div>

      <div className="p-5">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <h3 className="text-lg font-black text-gray-900">{job.jobTitle || 'Job Title'}</h3>
              {/* Status pill */}
              <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold" style={{ background: st.bg, color: st.text }}>
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: st.dot }}></span>
                {st.label}
              </span>
            </div>
            <p className="text-gray-500 text-sm">{job.companyName}</p>
          </div>

          {/* Salary callout */}
          <div className="text-right flex-shrink-0">
            <div className="text-xl font-black" style={{ color: '#991b1b' }}>₹{job.salaryAmount}</div>
            <div className="text-xs text-gray-400">{job.salaryType}</div>
          </div>
        </div>

        {/* Tags row */}
        <div className="flex flex-wrap gap-2 mb-4">
          <span className="px-2.5 py-1 rounded-lg text-xs font-semibold" style={{ background: tc.bg, color: tc.text }}>{job.jobType}</span>
          {job.location && <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-gray-50 text-gray-600">📍 {job.location}</span>}
          <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-purple-50 text-purple-700">{job.numberOfOpenings} Openings</span>
          {job.workingHours && <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-50 text-blue-700">🕐 {job.workingHours}</span>}
        </div>

        {/* Skills */}
        {job.requiredSkills?.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4">
            {job.requiredSkills.map(s => (
              <span key={s} className="px-2 py-0.5 text-xs rounded-md bg-red-50 text-red-800 border border-red-100">{s}</span>
            ))}
          </div>
        )}

        {job.description && <p className="text-sm text-gray-500 mb-4 line-clamp-2">{job.description}</p>}

        {/* Actions */}
        {showActions ? (
          <div className="flex flex-col sm:flex-row gap-2 items-center pt-3 border-t border-gray-50">
            <button onClick={() => navigate(`/employer/jobs/${job.id}/applicants`)}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-all hover:shadow-sm"
              style={{ background: 'linear-gradient(135deg, #7f1d1d, #991b1b)', color: 'white' }}>
              👥 {job.applicantsCount || 0} Applicants
            </button>
            <div className="flex gap-2 flex-1 justify-end">
              <button className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium border border-gray-200 text-gray-600 hover:bg-gray-50">
                ✎ Edit
              </button>
              {job.status !== 'filled' && (
                <button onClick={() => onMarkFilled?.(job.id)} className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium border border-green-200 text-green-700 hover:bg-green-50">
                  ✔ Mark Filled
                </button>
              )}
              <button onClick={() => onDelete?.(job.id)} className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium border border-red-200 text-red-700 hover:bg-red-50">
                🗑 Delete
              </button>
            </div>
          </div>
        ) : (
          <div className="pt-3 border-t border-gray-50">
            <button disabled className="w-full py-2.5 rounded-xl text-white font-bold text-sm opacity-70 cursor-not-allowed"
                    style={{ background: 'linear-gradient(135deg, #7f1d1d, #991b1b)' }}>
              Apply Karein (Preview)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
