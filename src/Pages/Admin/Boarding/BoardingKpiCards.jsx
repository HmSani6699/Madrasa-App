const BoardingKpiCards = ({ cards }) => (
  <div className="grid grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-4 font-bangla">
    {cards.map((card, idx) => {
      const Icon = card.icon;
      return (
        <div
          key={idx}
          className="bg-surface border border-border p-3.5 sm:p-5 rounded-[8px] shadow-sm hover:shadow-md transition-all flex items-start sm:items-center justify-between gap-2 relative overflow-hidden"
        >
          <div className="absolute -top-[15%] -left-[18%] h-[140px] w-[140px] sm:h-[160px] sm:w-[160px] bg-[#1C7D5A]/10 rounded-full pointer-events-none" />
          <div className="relative z-10 min-w-0">
            <h3 className="text-lg sm:text-2xl font-bold text-fg-main tracking-tight tabular-nums truncate">
              {card.value}
            </h3>
            <p className="text-[11px] sm:text-xs font-semibold text-fg-muted mt-0.5 sm:mt-1 leading-snug truncate">
              {card.title}
            </p>

          </div>
          {Icon && (
            <div className={`p-2 sm:p-3 rounded-xl ${card.bg} ${card.color} shrink-0 relative z-10`}>
              <Icon className="w-4 h-4 sm:w-6 sm:h-6" />
            </div>
          )}
        </div>
      );
    })}
  </div>
);

export default BoardingKpiCards;
