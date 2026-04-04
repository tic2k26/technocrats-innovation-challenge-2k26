import React from 'react';
import { SKILLS_CONFIG } from '../../data/mockData';
import { useUser } from '../../context/UserContext';

const SkillBadge = ({ skillId }) => {
  const { user } = useUser();
  const lang = user?.language || 'hi';
  const skill = SKILLS_CONFIG.find(s => s.id === skillId.toLowerCase());
  
  if (!skill) return null;

  return (
    <span 
      style={{
        backgroundColor: skill.color + '20', // transparent version
        color: skill.color,
        border: `1px solid ${skill.color}`,
        padding: '4px 10px',
        borderRadius: '12px',
        fontSize: '12px',
        fontWeight: 'bold',
        display: 'inline-block'
      }}
    >
      {skill[lang]}
    </span>
  );
};

export default React.memo(SkillBadge);
