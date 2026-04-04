import React from 'react';
import { motion } from 'framer-motion';
import { pageVariants } from '../../animations/variants';
import { useLanguage } from '../../hooks/useLanguage';

const UserDashboard = () => {
  const { t } = useLanguage();

  return (
    <motion.div
      className="dashboard-container"
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      <div className="dashboard-content">
        <h1>{t('userDashboard') || "Aam Aadmi Dashboard"}</h1>
        <p>Welcome to the citizen services portal.</p>
      </div>
    </motion.div>
  );
};

export default UserDashboard;
