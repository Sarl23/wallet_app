export type CardPreviewProps = {
  businessName: string;
  name: string;
  rewardDescription: string;
  stampsRequired: number;
  stamps?: number;
  holderName?: string;
  backgroundColor: string;
  foregroundColor: string;
  labelColor: string;
};

export function CardPreview({
  businessName,
  name,
  rewardDescription,
  stampsRequired,
  stamps = 0,
  holderName,
  backgroundColor,
  foregroundColor,
  labelColor,
}: CardPreviewProps) {
  const total = Math.min(Math.max(stampsRequired || 0, 0), 50);

  return (
    <div
      className="flex w-full max-w-sm flex-col gap-4 rounded-2xl p-5 shadow-lg"
      style={{ backgroundColor, color: foregroundColor }}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-lg font-semibold">{businessName || "Business name"}</p>
        <div className="text-right">
          <p
            className="text-[10px] font-semibold tracking-wider uppercase"
            style={{ color: labelColor }}
          >
            Stamps
          </p>
          <p className="text-lg font-semibold">
            {stamps} / {total}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5" aria-hidden>
        {Array.from({ length: total }, (_, index) => (
          <span
            key={index}
            className="h-5 w-5 rounded-full border"
            style={{
              borderColor: foregroundColor,
              backgroundColor: index < stamps ? foregroundColor : "transparent",
            }}
          />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <p
            className="text-[10px] font-semibold tracking-wider uppercase"
            style={{ color: labelColor }}
          >
            Program
          </p>
          <p>{name || "Card name"}</p>
        </div>
        <div>
          <p
            className="text-[10px] font-semibold tracking-wider uppercase"
            style={{ color: labelColor }}
          >
            Reward
          </p>
          <p>{rewardDescription || "Reward description"}</p>
        </div>
        {holderName && (
          <div className="col-span-2">
            <p
              className="text-[10px] font-semibold tracking-wider uppercase"
              style={{ color: labelColor }}
            >
              Member
            </p>
            <p>{holderName}</p>
          </div>
        )}
      </div>
    </div>
  );
}
