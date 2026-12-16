import Icon from './Icon.jsx';

export default function Stars({ rating = 0 }) {
  const full = Math.round(rating);
  return (
    <span className="stars" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((i) => (
        <Icon key={i} name="star" size={14} fill={i <= full ? 'currentColor' : 'none'} />
      ))}
    </span>
  );
}
