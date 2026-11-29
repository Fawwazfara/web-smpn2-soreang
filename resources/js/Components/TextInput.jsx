import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

export default forwardRef(function TextInput(
    { type = 'text', className = '', isFocused = false, ...props },
    ref,
) {
    const localRef = useRef(null);

    useImperativeHandle(ref, () => ({
        focus: () => localRef.current?.focus(),
    }));

    useEffect(() => {
        if (isFocused) {
            localRef.current?.focus();
        }
    }, [isFocused]);

    return (
        <input
            {...props}
            type={type}
            className={
                'rounded-lg border-[#C5CEE3] bg-[#F5F8FF] text-[#111C2D] placeholder:text-[#3F463F]/60 shadow-2xs transition-[border-color,background-color,box-shadow] duration-150 ease-out focus:border-[#006C4A] focus:bg-white focus:ring-[#006C4A] ' +
                className
            }
            ref={localRef}
        />
    );
});
