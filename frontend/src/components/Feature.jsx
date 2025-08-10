// Feature.jsx (모바일 전용 카드 개선)
import { motion } from "framer-motion";

export default function Feature({ title, desc, icon = "💬", badge = "NEW" }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      whileTap={{ scale: 0.98 }}
      className="relative p-5 rounded-2xl bg-white/70 backdrop-blur border
                 border-[1px] shadow-[0_6px_20px_rgba(79,70,229,0.08)]
                 overflow-hidden"
      style={{
        // gradient ring trick
        boxShadow:
          "inset 0 0 0 1px rgba(165,147,224,0.35), 0 8px 24px rgba(0,0,0,0.06)",
      }}
    >
      {/* gradient bar */}
      <div className="absolute -top-10 -right-14 w-40 h-40 rounded-full blur-2xl opacity-20"
           style={{ background: "linear-gradient(135deg,#A593E0 0%, #7C65CF 60%, #B8A7EF 100%)" }} />
      
      {/* 아이콘 + 배지 */}
      <div className="flex items-center gap-2 mb-3">
        <div className="w-10 h-10 rounded-2xl bg-white/80 flex items-center justify-center text-2xl shadow-sm">
          {icon}
        </div>
        {badge && (
          <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#F1EEFF] text-[#6E59D9] font-semibold">
            {badge}
          </span>
        )}
      </div>

      <h3 className="text-[18px] font-extrabold tracking-tight text-gray-900">
        {title}
      </h3>
      <p className="text-[14px] text-gray-600 mt-1 leading-relaxed">
        {desc}
      </p>

      {/* CTA hint */}
      <div className="mt-4 text-[12px] font-semibold text-[#6E59D9] flex items-center gap-1">
        더 알아보기
        <svg width="14" height="14" viewBox="0 0 24 24" className="-mr-1">
          <path fill="currentColor" d="M13 5l7 7l-7 7v-4H4v-6h9V5z"/>
        </svg>
      </div>
    </motion.div>
  );
}
