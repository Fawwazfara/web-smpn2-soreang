import { useEffect, useState } from 'react';

function normalizeTimeValue(raw = '') {
    const cleaned = String(raw).trim().replace(/\s+/g, '');
    if (!cleaned) return '';

    const digitsOnly = cleaned.replace(/[^0-9]/g, '');
    let hour = null;
    let minute = null;

    const sepMatch = cleaned.match(/^(\d{1,2})[:.,-](\d{1,2})$/);
    if (sepMatch) {
        hour = Number(sepMatch[1]);
        minute = Number(sepMatch[2]);
    } else if (/^\d{4}$/.test(digitsOnly)) {
        hour = Number(digitsOnly.slice(0, 2));
        minute = Number(digitsOnly.slice(2, 4));
    } else if (/^\d{3}$/.test(digitsOnly)) {
        hour = Number(digitsOnly.slice(0, 1));
        minute = Number(digitsOnly.slice(1, 3));
    }

    if (hour !== null && minute !== null && hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
        return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    }

    return cleaned.replace('.', ':');
}

export default function TimeInput24({
    id,
    value = '',
    onChange,
    ariaLabel = 'Waktu (24 jam)',
    placeholder = '07.00',
}) {
    const [text, setText] = useState(value || '');

    useEffect(() => {
        setText(value || '');
    }, [value]);

    const handleChange = (e) => {
        const nextRaw = e.target.value;
        setText(nextRaw);

        if (!nextRaw.trim()) {
            onChange('');
            return;
        }

        const normalized = normalizeTimeValue(nextRaw);
        onChange(normalized);
    };

    const handleBlur = () => {
        if (!text.trim()) {
            setText('');
            onChange('');
            return;
        }

        const normalized = normalizeTimeValue(text);
        setText(normalized);
        onChange(normalized);
    };

    return (
        <div className="flex items-center gap-1.5 rounded-xl border border-[#C5CEE3] bg-[#F5F8FF] px-3 py-2 focus-within:border-[#006C4A] focus-within:bg-white focus-within:ring-1 focus-within:ring-[#006C4A] transition">
            <input
                id={id}
                type="text"
                inputMode="numeric"
                aria-label={ariaLabel}
                value={text}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder={placeholder}
                maxLength={5}
                className="w-full min-w-0 border-0 bg-transparent p-0 font-mono text-xs font-bold text-[#111C2D] placeholder:font-normal placeholder:text-[#3F463F]/50 focus:ring-0"
            />
            <span className="shrink-0 text-[10px] font-bold text-[#3F463F]">WIB</span>
        </div>
    );
}
