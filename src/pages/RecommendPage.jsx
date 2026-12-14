import React from 'react';
import { motion } from 'framer-motion';
import Navbar from '@/components/landing/Navbar';
import TestimonialForm from '@/components/landing/TestimonialForm';
import Footer from '@/components/landing/Footer';

export default function RecommendPage() {
  return (
    <div className="min-h-screen font-heebo bg-background" dir="rtl">
      <Navbar />

      {/* Hero */}
      <div className="bg-gradient-to-br from-primary via-primary/90 to-secondary/80 text-white pt-28 pb-16 px-4 text-center">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <span className="inline-block bg-white/20 text-white text-xs font-semibold px-4 py-1.5 rounded-full mb-4 tracking-wide uppercase">
            ⭐ שתפו את הניסיון שלכם
          </span>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black mb-4 leading-tight">
            לימדתם עם ערכות ECOShoham?<br className="hidden sm:block" /> ספרו לנו!
          </h1>
          <p className="text-white/80 text-base sm:text-lg max-w-xl mx-auto">
            ההמלצה שלכם מסייעת למורים נוספים ברחבי הארץ לגלות את הערכות ולשפר את ההוראה
          </p>
        </motion.div>
      </div>

      {/* Form card */}
      <div className="max-w-2xl mx-auto px-4 -mt-8 pb-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="bg-white rounded-3xl shadow-xl border border-border/40 p-6 sm:p-10"
        >
          <TestimonialForm />
        </motion.div>
      </div>

      <Footer />
    </div>
  );
}
