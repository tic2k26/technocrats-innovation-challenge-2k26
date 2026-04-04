import { useState } from 'react';
import SkillBadge from './SkillBadge';

export default function ApplicantCard({ applicant, onStatusChange, onViewResume }) {
  const [showFullPhone, setShowFullPhone] = useState(false);

  const getInitials = (name) => {
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  const getScoreColor = (score) => {
    if (score > 70) return 'bg-green-100 text-green-800 border-green-200';
    if (score >= 40) return 'bg-amber-100 text-amber-800 border-amber-200';
    return 'bg-red-100 text-red-800 border-red-200';
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Applied': return 'border-gray-300 text-gray-700';
      case 'Shortlisted': return 'border-blue-400 text-blue-700 bg-blue-50';
      case 'Interview Scheduled': return 'border-purple-400 text-purple-700 bg-purple-50';
      case 'Hired': return 'border-green-400 text-green-700 bg-green-50';
      case 'Rejected': return 'border-red-400 text-red-700 bg-red-50';
      default: return 'border-gray-300';
    }
  };

  const maskedPhone = applicant.phone ? applicant.phone.substring(0, 4) + 'XXXXXX' : 'N/A';
  const whatsappUrl = `https://wa.me/91${applicant.phone}?text=Namaste, aapka application Rozgar Sathi par dekha. Interview ke liye sampark kar rahe hain.`;

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-5 flex flex-col sm:flex-row gap-6 items-start">
      {/* Left Avatar & Name */}
      <div className="flex gap-4 sm:w-1/3">
        <div className={`w-14 h-14 rounded-full flex items-center justify-center text-white font-bold text-xl flex-shrink-0 ${applicant.avatarColor || 'bg-slate-600'}`}>
          {getInitials(applicant.name)}
        </div>
        <div>
          <h3 className="text-lg font-bold text-gray-900">{applicant.name}</h3>
          <p className="text-gray-600 font-medium cursor-pointer" onClick={() => setShowFullPhone(!showFullPhone)}>
            📞 {showFullPhone ? applicant.phone : maskedPhone}
          </p>
          <div className="text-xs text-gray-500 mt-1">Applied: {applicant.appliedDate}</div>
          <div className="mt-1">
             <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
               Via {applicant.appliedVia || 'Unknown'}
             </span>
          </div>
        </div>
      </div>

      {/* Center Skills & Score */}
      <div className="flex-1">
        <div className="flex gap-2 items-center mb-2">
           <span className="text-sm font-bold text-gray-700">Match Score:</span>
           <span className={`text-xs font-bold px-2 py-1 rounded border ${getScoreColor(applicant.matchScore)}`}>
             {applicant.matchScore}%
           </span>
        </div>
        <div className="flex flex-wrap gap-1 mt-2">
          {applicant.skills.map((skill, idx) => (
            <SkillBadge key={idx} skill={skill} />
          ))}
        </div>
      </div>

      {/* Right Actions & Status */}
      <div className="sm:w-1/4 flex flex-col gap-3 min-w-[200px]">
        <select 
          value={applicant.status} 
          onChange={(e) => onStatusChange(applicant.id, e.target.value)}
          className={`w-full px-3 py-2 border rounded font-semibold text-sm focus:outline-none ${getStatusColor(applicant.status)}`}
        >
          <option value="Applied">Applied</option>
          <option value="Shortlisted">Shortlisted</option>
          <option value="Interview Scheduled">Interview Scheduled</option>
          <option value="Hired">Hired</option>
          <option value="Rejected">Rejected</option>
        </select>

        <div className="flex gap-2">
           <a href={`tel:${applicant.phone}`} className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold py-2 px-2 rounded text-center border border-gray-300">
             Call Karein
           </a>
           <a href={whatsappUrl} target="_blank" rel="noreferrer" className="flex-1 bg-green-100 hover:bg-green-200 text-green-800 text-xs font-bold py-2 px-2 rounded text-center border border-green-300">
             WhatsApp
           </a>
        </div>
        <button onClick={() => onViewResume(applicant.userId)} className="w-full bg-red-50 hover:bg-red-100 text-red-900 border border-red-200 text-xs font-bold py-2 rounded">
          Resume Dekho
        </button>
      </div>
    </div>
  );
}
