export default function SkillBadge({ skill }) {
  const colorMap = {
    'Silai': 'bg-pink-100 text-pink-800 border-pink-200',
    'Silai (Stitching)': 'bg-pink-100 text-pink-800 border-pink-200',
    'Khana banana (Cooking)': 'bg-orange-100 text-orange-800 border-orange-200',
    'Safai (Cleaning)': 'bg-blue-100 text-blue-800 border-blue-200',
    'Packing': 'bg-purple-100 text-purple-800 border-purple-200',
    'Kheti (Farming)': 'bg-green-100 text-green-800 border-green-200',
    'Shiksha (Teaching)': 'bg-teal-100 text-teal-800 border-teal-200',
    'Nursing Help': 'bg-red-100 text-red-800 border-red-200',
    'Data Entry': 'bg-gray-100 text-gray-800 border-gray-200',
    'Beauty Work': 'bg-pink-200 text-pink-900 border-pink-300',
    'Factory Work': 'bg-amber-100 text-amber-800 border-amber-200',
  };

  const badgeClass = colorMap[skill] || 'bg-indigo-100 text-indigo-800 border-indigo-200';

  return (
    <span className={`px-2 py-1 text-xs font-medium rounded border ${badgeClass}`}>
      {skill}
    </span>
  );
}
