import { Link } from '@inertiajs/react';

export default function NavLink({
    active = false,
    className = '',
    children,
    ...props
}) {
    return (
        <Link
            {...props}
            className={
                'inline-flex items-center border-b-2 px-1 pt-1 text-sm font-medium leading-5 transition-colors duration-150 ease-out focus:outline-none ' +
                (active
                    ? 'border-[#006C4A] text-[#111C2D] focus:border-[#143823]'
                    : 'border-transparent text-[#3F463F] hover:border-[#C5CEE3] hover:text-[#111C2D] focus:border-[#C5CEE3] focus:text-[#111C2D]') +
                className
            }
        >
            {children}
        </Link>
    );
}
