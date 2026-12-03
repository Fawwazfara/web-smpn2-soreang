export default function ApplicationLogo({ className = 'w-10 h-10 object-contain', ...props }) {
    return (
        <img
            src="/images/logo-smpn2-soreang.png"
            alt="Logo SMPN 2 Soreang"
            className={className}
            {...props}
        />
    );
}
