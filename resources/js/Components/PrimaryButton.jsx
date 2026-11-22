export default function PrimaryButton({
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
                `inline-flex items-center justify-center rounded-lg border border-transparent bg-[#002114] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white transition-[transform,background-color,box-shadow] duration-150 ease-out hover:bg-[#143823] focus:bg-[#143823] focus:outline-none focus:ring-2 focus:ring-[#006C4A] focus:ring-offset-2 disabled:opacity-45 disabled:cursor-not-allowed ${
                    !isStatic ? 'motion-safe:enabled:active:scale-[0.96]' : ''
                } ` + className
            }
            disabled={disabled}
        >
            {children}
        </button>
    );
}
