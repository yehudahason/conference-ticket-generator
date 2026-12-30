export default function Brand({ className = "" }: { className?: string }) {
  return (
    <span className={`brand ${className}`}>
      <img src={`${import.meta.env.BASE_URL}images/logo-full.svg`} alt="Coding Conf" width="209" height="30" />
      <span className="brand-text">Coding Conf</span>
    </span>
  );
}
