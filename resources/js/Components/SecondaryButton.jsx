export default function SecondaryButton({
    type = 'button',
    className = '',
    disabled,
    static: isStatic = false,
    children,
    ...props
}) {
    return (
        <button
            {...props}
            type={type}
            className={
                `inline-flex items-center justify-center rounded-lg border border-[#C5CEE3] bg-[#E8EEFF] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#111C2D] shadow-border transition-[transform,background-color,border-color] duration-150 ease-out hover:bg-[#F5F8FF] focus:outline-none focus:ring-2 focus:ring-[#006C4A] focus:ring-offset-2 disabled:opacity-45 disabled:cursor-not-allowed ${
                    !isStatic ? 'motion-safe:enabled:active:scale-[0.96]' : ''
                } ` + className
            }
            disabled={disabled}
        >
            {children}
        </button>
    );
}
