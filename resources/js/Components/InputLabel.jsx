export default function InputLabel({
    value,
    className = '',
    children,
    ...props
}) {
    return (
        <label
            {...props}
            className={
                `block text-sm font-semibold text-[#3F463F] ` +
                className
            }
        >
            {value ? value : children}
        </label>
    );
}
