import {
    Dialog,
    DialogPanel,
    Transition,
    TransitionChild,
} from '@headlessui/react';

export default function Modal({
    children,
    show = false,
    maxWidth = '2xl',
    closeable = true,
    onClose = () => {},
}) {
    const close = () => {
        if (closeable) {
            onClose();
        }
    };

    const maxWidthClass = {
        sm: 'sm:max-w-sm',
        md: 'sm:max-w-md',
        lg: 'sm:max-w-lg',
        xl: 'sm:max-w-xl',
        '2xl': 'sm:max-w-2xl',
    }[maxWidth];

    return (
        <Transition show={show} leave="duration-150">
            <Dialog
                as="div"
                id="modal"
                className="fixed inset-0 z-50 overflow-y-auto overscroll-contain"
                onClose={close}
            >
                <TransitionChild
                    enter="ease-out duration-200"
                    enterFrom="opacity-0"
                    enterTo="opacity-100"
                    leave="ease-in duration-150"
                    leaveFrom="opacity-100"
                    leaveTo="opacity-0"
                >
                    <div className="fixed inset-0 bg-[#111C2D]/50 backdrop-blur-[2px] transition-opacity" />
                </TransitionChild>

                <div className="flex min-h-full items-center justify-center p-4 sm:p-6">
                    <TransitionChild
                        as="div"
                        className={`w-full ${maxWidthClass}`}
                        enter="ease-out duration-200"
                        enterFrom="opacity-0 motion-safe:translate-y-3 motion-safe:scale-95"
                        enterTo="opacity-100 translate-y-0 scale-100"
                        leave="ease-in duration-150"
                        leaveFrom="opacity-100 translate-y-0 scale-100"
                        leaveTo="opacity-0 motion-safe:-translate-y-2 motion-safe:scale-95"
                    >
                        <DialogPanel className="relative z-10 w-full overflow-hidden rounded-[24px] border border-[#C5CEE3] bg-[#F5F8FF] shadow-border transition-[transform,opacity]">
                            {children}
                        </DialogPanel>
                    </TransitionChild>
                </div>
            </Dialog>
        </Transition>
    );
}
