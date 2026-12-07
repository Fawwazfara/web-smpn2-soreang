const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

export default function TimeInput24({
    id,
    value = '',
    onChange,
    ariaLabel = 'Waktu (24 jam)',
}) {
    const parts = typeof value === 'string' && value.includes(':') ? value.split(':') : ['', ''];
    const hour = HOURS.includes(parts[0]) ? parts[0] : '';
    const minute = MINUTES.includes(parts[1]) ? parts[1] : '';

    const handleHourChange = (nextHour) => {
        if (!nextHour) {
            onChange('');
            return;
        }
        onChange(`${nextHour}:${minute || '00'}`);
    };

    const handleMinuteChange = (nextMinute) => {
        if (!nextMinute) {
            onChange(hour ? `${hour}:00` : '');
            return;
        }
        onChange(`${hour || '07'}:${nextMinute}`);
    };

    return (
        <div className="flex items-center gap-1.5 rounded-xl border border-[#C5CEE3] bg-[#F5F8FF] px-2.5 py-1.5 focus-within:border-[#006C4A] focus-within:bg-white focus-within:ring-1 focus-within:ring-[#006C4A] transition">
            <select
                id={id}
                aria-label={`${ariaLabel} - Jam`}
                value={hour}
                onChange={(e) => handleHourChange(e.target.value)}
                className="w-full min-w-0 border-0 bg-transparent p-0 pr-5 font-mono text-xs font-bold text-[#111C2D] focus:ring-0"
            >
                <option value="">--</option>
                {HOURS.map((h) => (
                    <option key={h} value={h}>
                        {h}
                    </option>
                ))}
            </select>
            <span className="font-mono text-xs font-extrabold text-[#3F463F]">:</span>
            <select
                aria-label={`${ariaLabel} - Menit`}
                value={minute}
                onChange={(e) => handleMinuteChange(e.target.value)}
                className="w-full min-w-0 border-0 bg-transparent p-0 pr-5 font-mono text-xs font-bold text-[#111C2D] focus:ring-0"
            >
                <option value="">--</option>
                {MINUTES.map((m) => (
                    <option key={m} value={m}>
                        {m}
                    </option>
                ))}
            </select>
            <span className="shrink-0 text-[10px] font-bold text-[#3F463F]">WIB</span>
        </div>
    );
}
