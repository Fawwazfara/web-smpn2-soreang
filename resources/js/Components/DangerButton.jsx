export default function DangerButton({
    className = '',
    disabled,
    static: isStatic = false,
    children,
    ...props
}) {
    return (
        <button
            {...props}
            className={
                `inline-flex items-center justify-center rounded-lg border border-transparent bg-[#C41E1E] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white transition-[transform,background-color,box-shadow] duration-150 ease-out hover:bg-[#A61717] focus:outline-none focus:ring-2 focus:ring-[#C41E1E] focus:ring-offset-2 disabled:opacity-45 disabled:cursor-not-allowed ${
                    !isStatic ? 'motion-safe:enabled:active:scale-[0.96]' : ''
                } ` + className
            }
            disabled={disabled}
        >
            {children}
        </button>
    );
}
