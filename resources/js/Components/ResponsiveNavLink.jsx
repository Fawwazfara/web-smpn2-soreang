import { Link } from '@inertiajs/react';

export default function ResponsiveNavLink({
    active = false,
    className = '',
    children,
    ...props
}) {
    return (
        <Link
            {...props}
            className={`flex w-full items-start rounded-lg px-3.5 py-2 ${
                active
                    ? 'bg-[#002114] text-white font-semibold'
                    : 'text-[#3F463F] hover:bg-[#CFD9F0]/60 hover:text-[#111C2D] focus:bg-[#CFD9F0]/60 focus:text-[#111C2D]'
            } text-base font-medium transition-colors duration-150 ease-out focus:outline-none ${className}`}
        >
            {children}
        </Link>
    );
}
