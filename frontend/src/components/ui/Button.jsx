export default function Button({ variant = 'primary', block = false, className = '', type = 'button', ...rest }) {
  const v = variant === 'primary' ? '' : `btn--${variant}`;
  return <button type={type} className={`btn ${v} ${block ? 'btn--block' : ''} ${className}`} {...rest} />;
}
