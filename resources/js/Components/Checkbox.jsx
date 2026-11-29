export default function Checkbox({ className = '', ...props }) {
    return (
        <input
            {...props}
            type="checkbox"
            className={
                'rounded border-[#C5CEE3] text-[#006C4A] shadow-2xs transition-colors duration-150 focus:ring-[#006C4A] ' +
                className
            }
        />
    );
}
