export default function Card({ as: Tag = 'div', className = '', ...rest }) {
  return <Tag className={`card ${className}`} {...rest} />;
}
